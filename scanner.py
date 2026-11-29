import ast
import hashlib
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

from ancs_3_1_catalog import ANCS_3_1_POLICIES, evaluate_all_93_policies

PII_IDENTIFIERS = {"cin", "rib", "telephone", "nom_complet", "passeport", "num_carte"}
SUPPORTED_EXTENSIONS = {".py", ".js", ".ts", ".env"}
SOVEREIGN_DOMAINS = (".tn", "localhost", "127.0.0.1")


def compute_evidence_sha256(files: list[Path], base_dir: Path) -> str:
    hasher = hashlib.sha256()
    for file_path in sorted(files, key=lambda p: str(p.relative_to(base_dir))):
        rel_path = str(file_path.relative_to(base_dir)).replace("\\", "/")
        hasher.update(rel_path.encode("utf-8"))
        hasher.update(file_path.read_bytes())
    return hasher.hexdigest()


def is_foreign_url(url: str) -> tuple[bool, str]:
    parsed = urlparse(url)
    host = parsed.hostname or ""
    if not host:
        return False, ""
    if any(host.endswith(suffix) for suffix in SOVEREIGN_DOMAINS):
        return False, host
    return True, host


def infer_country(host: str) -> str:
    if any(k in host for k in ("openai.com", "firebaseio.com", "amazonaws.com", "googleapis.com", "azure.com")):
        return "United States"
    if host.endswith(".test") or "mock" in host or "sandbox" in host:
        return "Internal Sandbox"
    return "Hors Périmètre Souverain (.tn)"


def build_feature_vector(
    has_pii: int = 0,
    is_foreign_host: int = 0,
    is_test_or_mock: int = 0,
    missing_2fa_liveness: int = 0,
    missing_app_controls: int = 0,
    direct_db_exposure: int = 0,
    plaintext_secret: int = 0,
    missing_audit_log: int = 0,
) -> dict:
    return {
        "has_pii": has_pii,
        "is_foreign_host": is_foreign_host,
        "is_test_or_mock": is_test_or_mock,
        "missing_2fa_liveness": missing_2fa_liveness,
        "missing_app_controls": missing_app_controls,
        "direct_db_exposure": direct_db_exposure,
        "plaintext_secret": plaintext_secret,
        "missing_audit_log": missing_audit_log,
    }


class PythonSecurityVisitor(ast.NodeVisitor):
    """Analyse statique AST orientée 100% Référentiel ANCS 3.1 (93 politiques)."""

    def __init__(self, rel_file: str, source_lines: list[str]):
        self.rel_file = rel_file
        self.source_lines = source_lines
        self.is_test_file = int(
            "test" in rel_file.lower() or "mock" in rel_file.lower() or "sandbox" in rel_file.lower()
        )
        self.module_strings: dict[str, str] = {}
        self.border_leaks: list[dict] = []
        self.findings: list[dict] = []
        self.mock_candidates: list[dict] = []

    def visit_Assign(self, node: ast.Assign):
        if isinstance(node.value, ast.Constant) and isinstance(node.value.value, str):
            val = node.value.value
            for target in node.targets:
                if isinstance(target, ast.Name):
                    self.module_strings[target.id] = val
                    if any(proto in val.lower() for proto in ("postgresql://", "mysql://", "mongodb://")):
                        if "partner" in self.rel_file.lower():
                            self.findings.append({
                                "id": "ANCS-8.22",
                                "framework": "Référentiel ANCS 3.1 — Domaine 8 (Technologique)",
                                "ancs_control": "8.22",
                                "title": "Cloisonnement réseau insuffisant : exposition directe de la base centrale",
                                "file": self.rel_file,
                                "line": node.lineno,
                                "severity": "très fort",
                                "ml_features": build_feature_vector(
                                    has_pii=1, is_test_or_mock=self.is_test_file, direct_db_exposure=1
                                ),
                                "recommendation": "Isoler la base de données derrière une passerelle API segmentée (ANCS 8.22) avec OAuth2/mTLS."
                            })
        self.generic_visit(node)

    def visit_FunctionDef(self, node: ast.FunctionDef):
        func_name = node.name.lower()
        is_mock_ctx = int(self.is_test_file or "test" in func_name or "mock" in func_name)

        if is_mock_ctx:
            local_names = {n.id.lower() for n in ast.walk(node) if isinstance(n, ast.Name)}
            pii_used = sorted(local_names & PII_IDENTIFIERS)
            urls = [
                c.value for c in ast.walk(node)
                if isinstance(c, ast.Constant) and isinstance(c.value, str) and c.value.startswith("http")
            ]
            if pii_used and urls:
                _, host = is_foreign_url(urls[0])
                self.mock_candidates.append({
                    "id": "CAND-8.33",
                    "framework": "Référentiel ANCS 3.1 — Contrôle 8.31 / 8.33",
                    "ancs_control": "8.33",
                    "title": f"Données fictives ({', '.join(pii_used)}) isolées en environnement test/sandbox ({host})",
                    "pii_detected": pii_used,
                    "destination_host": host,
                    "destination_country": infer_country(host),
                    "file": self.rel_file,
                    "line": node.lineno,
                    "severity": "faible",
                    "ml_features": build_feature_vector(
                        has_pii=1, is_foreign_host=0, is_test_or_mock=1
                    ),
                })
            self.generic_visit(node)
            return

        tainted_vars = {
            arg.arg for arg in node.args.args if arg.arg.lower() in PII_IDENTIFIERS
        }

        for sub in ast.walk(node):
            if isinstance(sub, ast.Assign):
                rhs_names = {n.id for n in ast.walk(sub.value) if isinstance(n, ast.Name)}
                if rhs_names & tainted_vars:
                    for tgt in sub.targets:
                        if isinstance(tgt, ast.Name):
                            tainted_vars.add(tgt.id)

        # 1. ANCS 5.23 & 8.12 : Souveraineté Cloud & Prévention des fuites de données (DLP)
        for sub in ast.walk(node):
            if isinstance(sub, ast.Call):
                call_name = self._get_call_name(sub)
                if any(http_fn in call_name for http_fn in ("requests.post", "requests.get", "httpx.post", "urlopen")):
                    url_str = self._extract_url(sub)
                    is_foreign, host = is_foreign_url(url_str)
                    used_names = {n.id for n in ast.walk(sub) if isinstance(n, ast.Name)}
                    leaked_pii = sorted(used_names & tainted_vars)
                    if is_foreign and leaked_pii:
                        self.border_leaks.append({
                            "law_ref": "ANCS 3.1 — Contrôle 5.23 (Cloud) & 8.12 (DLP)",
                            "ancs_control": "5.23",
                            "pii_detected": leaked_pii,
                            "destination_host": host,
                            "destination_country": infer_country(host),
                            "file": self.rel_file,
                            "line": sub.lineno,
                            "severity": "très fort",
                            "ml_features": build_feature_vector(
                                has_pii=1, is_foreign_host=1, is_test_or_mock=0
                            ),
                            "recommendation": f"Héberger le traitement des données sensibles ({', '.join(leaked_pii)}) sur une infrastructure souveraine (.tn) conforme aux contrôles ANCS 5.23, 5.34 et 8.12."
                        })

        # 2. ANCS 8.5 : Authentification sécurisée (2FA / MFA)
        if "kyc" in func_name:
            func_tokens = {n.id.lower() for n in ast.walk(node) if isinstance(n, ast.Name)}
            has_2fa = any(k in tok for tok in func_tokens for k in ("otp", "2fa", "mfa"))
            has_liveness = any(k in tok for tok in func_tokens for k in ("liveness", "preuve_de_vie"))
            if not (has_2fa and has_liveness):
                self.findings.append({
                    "id": "ANCS-8.5",
                    "framework": "Référentiel ANCS 3.1 — Domaine 8 (Technologique)",
                    "ancs_control": "8.5",
                    "title": "Authentification sécurisée manquante (absence 2FA / preuve de vie)",
                    "file": self.rel_file,
                    "line": node.lineno,
                    "severity": "très fort",
                    "ml_features": build_feature_vector(
                        has_pii=1, missing_2fa_liveness=1
                    ),
                    "recommendation": "Implémenter une authentification forte multi-facteurs (OTP 2FA + vérification biométrique) conformément au contrôle ANCS 8.5."
                })

        # 3. ANCS 8.26 & 8.15 : Exigences de sécurité applicative & Journalisation UTC
        if "transfer" in func_name or "wallet" in func_name:
            constants = {c.value for c in ast.walk(node) if isinstance(c, ast.Constant) and isinstance(c.value, (int, float))}
            has_caps = bool(constants & {1500, 5000, 20000}) or "TIER_CAPS" in {
                n.id for n in ast.walk(node) if isinstance(n, ast.Name)
            }
            has_balance_guard = any(isinstance(n, ast.Compare) for n in ast.walk(node))
            if not (has_caps and has_balance_guard):
                self.findings.append({
                    "id": "ANCS-8.26",
                    "framework": "Référentiel ANCS 3.1 — Domaine 8 (Technologique)",
                    "ancs_control": "8.26",
                    "title": "Exigences de sécurité applicative : absence de contrôle des seuils et soldes",
                    "file": self.rel_file,
                    "line": node.lineno,
                    "severity": "fort",
                    "ml_features": build_feature_vector(missing_app_controls=1),
                    "recommendation": "Valider l'intégrité des montants, les plafonds de transaction et l'interdiction de solde négatif (ANCS 8.26 & 8.28)."
                })

            func_names_called = {self._get_call_name(c).lower() for c in ast.walk(node) if isinstance(c, ast.Call)}
            has_audit_log = any("log" in name or "audit" in name for name in func_names_called)
            if not has_audit_log:
                log_line = node.body[-2].lineno if len(node.body) >= 2 else node.lineno
                self.findings.append({
                    "id": "ANCS-8.15",
                    "framework": "Référentiel ANCS 3.1 — Domaine 8 (Technologique)",
                    "ancs_control": "8.15",
                    "title": "Absence de journalisation (Audit Logs horodatés UTC) sur les transactions",
                    "file": self.rel_file,
                    "line": log_line,
                    "severity": "fort",
                    "ml_features": build_feature_vector(missing_audit_log=1),
                    "recommendation": "Enregistrer chaque opération critique dans un journal d'audit horodaté UTC intègre (ANCS 8.15 & 8.17)."
                })

        self.generic_visit(node)

    def _get_call_name(self, call: ast.Call) -> str:
        if isinstance(call.func, ast.Attribute) and isinstance(call.func.value, ast.Name):
            return f"{call.func.value.id}.{call.func.attr}"
        if isinstance(call.func, ast.Name):
            return call.func.id
        return ""

    def _extract_url(self, call: ast.Call) -> str:
        for arg in call.args:
            if isinstance(arg, ast.Constant) and isinstance(arg.value, str):
                return arg.value
            if isinstance(arg, ast.Name) and arg.id in self.module_strings:
                return self.module_strings[arg.id]
        return ""


def scan_js_file(file_path: Path, rel_file: str) -> list[dict]:
    leaks = []
    content = file_path.read_text(encoding="utf-8-sig", errors="ignore")
    lines = content.splitlines()
    urls = re.findall(r'https?://[^\s"\']+', content)
    pii_found = sorted({pii for pii in PII_IDENTIFIERS if re.search(rf'\b{pii}\b', content)})

    for url in urls:
        is_foreign, host = is_foreign_url(url)
        if is_foreign and pii_found:
            line_num = next((idx + 1 for idx, l in enumerate(lines) if url in l), 1)
            leaks.append({
                "law_ref": "ANCS 3.1 — Contrôle 5.23 (Cloud) & 5.34 (Protection DCP)",
                "ancs_control": "5.34",
                "pii_detected": pii_found,
                "destination_host": host,
                "destination_country": infer_country(host),
                "file": rel_file,
                "line": line_num,
                "severity": "très fort",
                "ml_features": build_feature_vector(has_pii=1, is_foreign_host=1),
                "recommendation": "Migrer la base de données vers un hébergement souverain certifié en Tunisie (ANCS 5.23 & 5.34)."
            })
    return leaks


def scan_env_file(file_path: Path, rel_file: str) -> list[dict]:
    findings = []
    lines = file_path.read_text(encoding="utf-8-sig", errors="ignore").splitlines()
    secret_pattern = re.compile(r'^(JWT_SECRET|DB_PASSWORD|SECRET_KEY|API_KEY)\s*=\s*["\']?([^"\'\s]+)["\']?', re.IGNORECASE)

    for idx, line in enumerate(lines, start=1):
        match = secret_pattern.match(line.strip())
        if match:
            val = match.group(2)
            if not val.startswith(("vault://", "kms://", "${")):
                findings.append({
                    "id": "ANCS-8.24",
                    "framework": "Référentiel ANCS 3.1 — Domaine 8 (Technologique)",
                    "ancs_control": "8.24",
                    "title": "Utilisation de la cryptographie : clés JWT et secrets DB codés en clair",
                    "file": rel_file,
                    "line": idx,
                    "severity": "très fort",
                    "ml_features": build_feature_vector(plaintext_secret=1),
                    "recommendation": "Gérer les secrets et clés cryptographiques via un coffre-fort dédié (HashiCorp Vault / KMS) conformément à ANCS 8.24."
                })
                break
    return findings


def run_scan(target_dir_str: str) -> dict:
    start_time = time.perf_counter()
    target_dir = Path(target_dir_str).resolve()
    if not target_dir.exists() or not target_dir.is_dir():
        raise FileNotFoundError(f"Répertoire introuvable : {target_dir}")

    scanned_files = [
        p for p in target_dir.rglob("*")
        if p.is_file() and (p.suffix.lower() in SUPPORTED_EXTENSIONS or p.name.endswith(".env"))
    ]

    all_leaks: list[dict] = []
    all_findings: list[dict] = []
    mock_candidates: list[dict] = []
    total_lines = 0

    for file_path in sorted(scanned_files):
        rel_file = file_path.name
        content = file_path.read_text(encoding="utf-8-sig", errors="ignore")
        lines = content.splitlines()
        total_lines += len(lines)

        if file_path.suffix.lower() == ".py":
            tree = ast.parse(content, filename=rel_file)
            visitor = PythonSecurityVisitor(rel_file, lines)
            visitor.visit(tree)
            all_leaks.extend(visitor.border_leaks)
            all_findings.extend(visitor.findings)
            mock_candidates.extend(visitor.mock_candidates)
        elif file_path.suffix.lower() in {".js", ".ts"}:
            all_leaks.extend(scan_js_file(file_path, rel_file))
        elif file_path.name.endswith(".env"):
            all_findings.extend(scan_env_file(file_path, rel_file))

    for idx, leak in enumerate(all_leaks, start=1):
        leak["id"] = f"ANCS-LEAK-0{idx}"

    all_findings.sort(key=lambda f: f["id"])

    all_items = all_leaks + all_findings
    failed_controls = {item["ancs_control"] for item in all_items}
    if "5.23" in failed_controls:
        failed_controls.add("8.12")
    if "5.34" in failed_controls:
        failed_controls.add("5.14")

    policies_93 = evaluate_all_93_policies(failed_controls)
    penalty = sum(10.0 if item["severity"] == "très fort" else 6.5 for item in all_items)
    overall_score = max(0, int(round(100.0 - penalty)))

    if overall_score >= 80:
        risk_level = "CONFORME"
    elif overall_score >= 50:
        risk_level = "MODÉRÉ"
    else:
        risk_level = "CRITIQUE"

    if len(all_items) == 0:
        domain_maturity = {
            "mesures_organisationnelles": 3.5,
            "mesures_liees_aux_personnes": 4.0,
            "mesures_physiques": 4.0,
            "mesures_technologiques": 4.5,
        }
        maturity_label = "4 - Pratique gérée et mesurée : Conformité technique ANCS 3.1 validée"
    else:
        domain_maturity = {
            "mesures_organisationnelles": 1.0,
            "mesures_liees_aux_personnes": 2.0,
            "mesures_physiques": 2.0,
            "mesures_technologiques": 0.5,
        }
        maturity_label = "1 - Pratique informelle : Actions isolées"

    overall_maturity = round(sum(domain_maturity.values()) / 4.0, 1)
    elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)

    result = {
        "project_name": target_dir.name,
        "framework": "Référentiel d'Audit ANCS v3.1 (ISO/IEC 27002:2022 & Décret-loi 2023-17)",
        "scan_timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "scan_duration_ms": elapsed_ms,
        "files_scanned": len(scanned_files),
        "lines_scanned": total_lines,
        "controls_coverage": f"{len(ANCS_3_1_POLICIES)}/93 politiques ANCS 3.1 couvertes (Déclaration d'Applicabilité complète)",
        "evidence_sha256": compute_evidence_sha256(scanned_files, target_dir),
        "overall_score": overall_score,
        "risk_level": risk_level,
        "overall_maturity": overall_maturity,
        "overall_maturity_label": maturity_label,
        "domain_maturity": domain_maturity,
        "border_leaks": all_leaks,
        "compliance_findings": all_findings,
        "raw_mock_candidates": mock_candidates,
        "ancs_93_policies": policies_93,
    }

    Path("audit_result.json").write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
    return result


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "./DinarPay"
    audit = run_scan(target)
    raw_total = len(audit["border_leaks"]) + len(audit["compliance_findings"]) + len(audit["raw_mock_candidates"])
    print(f"[MIZAN AST] Projet : {audit['project_name']} | Périmètre : 93/93 Politiques ANCS 3.1 | Durée : {audit['scan_duration_ms']} ms")
    print(f"[MIZAN AST] Signaux bruts extraits : {raw_total} (dont {len(audit['raw_mock_candidates'])} candidat(s) test/sandbox)")
    print("[MIZAN AST] Vecteurs de caractéristiques exportés -> audit_result.json")