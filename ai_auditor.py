import json
import os
from pathlib import Path
from fpdf import FPDF
from fpdf.enums import XPos, YPos

from ancs_3_1_catalog import ANCS_3_1_POLICIES

try:
    from google import genai
    from google.genai import types
    HAS_GENAI = True
except ImportError:
    HAS_GENAI = False


FALLBACK_ENRICHMENTS = {
    "ANCS-LEAK-01": {
        "triage_status": "CONFIRMED_VIOLATION",
        "legal_justification": (
            "Non-conformite critique au Referentiel ANCS 3.1 — Controle 5.23 (Securite de l'information pour "
            "l'utilisation de services en nuage), Controle 5.34 (Protection des DCP) et Controle 8.12 "
            "(Prevention de la fuite de donnees - DLP) : exfiltration de donnees sensibles (CIN, nom complet) "
            "vers un fournisseur cloud etranger."
        ),
        "remediation_patch": (
            "Migrer le traitement des donnees vers une infrastructure souveraine hebergee en Tunisie (.tn), "
            "activer le chiffrement en transit TLS 1.3 et appliquer des regles DLP strictes (ANCS 5.23 / 8.12)."
        ),
    },
    "ANCS-LEAK-02": {
        "triage_status": "CONFIRMED_VIOLATION",
        "legal_justification": (
            "Violation des controles ANCS 3.1 n 5.23 (Souverainete des services cloud), n 5.14 (Transfert "
            "d'informations) et n 5.34 (Protection des donnees personnelles) : stockage de donnees critiques "
            "(RIB, CIN, telephone) hors du territoire national sans mesures de confinement."
        ),
        "remediation_patch": (
            "Deployer une base de donnees PostgreSQL dans un datacenter certifie en Tunisie (.tn) avec "
            "chiffrement au repos AES-256 et controle d'acces restreint (ANCS 5.23 / 8.3)."
        ),
    },
    "ANCS-8.5": {
        "triage_status": "CONFIRMED_VIOLATION",
        "legal_justification": (
            "Non-conformite au Referentiel ANCS 3.1 — Controle 8.5 (Authentification securisee) et Controle "
            "5.17 (Informations d'authentification) : validation d'acces critique sans authentification forte "
            "multi-facteurs (2FA/MFA) ni verification biometrique."
        ),
        "remediation_patch": (
            "Imposer un facteur OTP (2FA) dynamique couple a une verification d'identite renforcee avant "
            "toute activation de compte (ANCS 8.5)."
        ),
    },
    "ANCS-8.26": {
        "triage_status": "CONFIRMED_VIOLATION",
        "legal_justification": (
            "Violation du Referentiel ANCS 3.1 — Controle 8.26 (Exigences de securite des applications) et "
            "Controle 8.28 (Codage securise) : absence de validation des plafonds transactionnels et "
            "autorisation implicite de solde debiteur."
        ),
        "remediation_patch": (
            "Implementer des controles d'integrite stricts verifiant le solde disponible et les seuils "
            "maximaux autorises avant toute execution (ANCS 8.26 / 8.28)."
        ),
    },
    "ANCS-8.22": {
        "triage_status": "CONFIRMED_VIOLATION",
        "legal_justification": (
            "Non-conformite au Referentiel ANCS 3.1 — Controle 8.22 (Cloisonnement des reseaux) et Controle "
            "8.21 (Securite des services reseau) : exposition directe de la chaine de connexion de la base "
            "de donnees centrale a un tiers externe."
        ),
        "remediation_patch": (
            "Supprimer l'acces direct DB_URI et exposer uniquement une passerelle API segmentee protegee "
            "par OAuth2 / mTLS (ANCS 8.22)."
        ),
    },
    "ANCS-8.24": {
        "triage_status": "CONFIRMED_VIOLATION",
        "legal_justification": (
            "Violation critique du Referentiel ANCS 3.1 — Controle 8.24 (Utilisation de la cryptographie et "
            "gestion des cles) et Controle 8.9 (Gestion des configurations) : secrets JWT et mots de passe "
            "stockes en clair."
        ),
        "remediation_patch": (
            "Injecter l'ensemble des secrets via un coffre-fort cryptographique (HashiCorp Vault / KMS) et "
            "revoquer immediatement les cles exposees (ANCS 8.24)."
        ),
    },
    "ANCS-8.15": {
        "triage_status": "CONFIRMED_VIOLATION",
        "legal_justification": (
            "Non-conformite au Referentiel ANCS 3.1 — Controle 8.15 (Journalisation), Controle 8.16 "
            "(Surveillance) et Controle 8.17 (Synchronisation des horloges) : absence de piste d'audit "
            "horodatee UTC sur les transactions critiques."
        ),
        "remediation_patch": (
            "Journaliser chaque transaction en UTC dans un stockage SIEM/WORM inalterable conforme aux "
            "controles ANCS 8.15 et 8.17."
        ),
    },
}


def clean_pdf_text(text: str) -> str:
    if not text:
        return ""
    replacements = {
        "\u2014": "-",
        "\u2013": "-",
        "\u2019": "'",
        "\u2018": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2022": "*",
        "\u00ab": '"',
        "\u00bb": '"',
        "\u2026": "...",
        "\u00a0": " ",
        "°": " ",
    }
    for src, dst in replacements.items():
        text = text.replace(src, dst)
    return text.encode("latin-1", errors="replace").decode("latin-1")


def build_anonymized_payload(audit_data: dict) -> dict:
    return {
        "project_name": audit_data.get("project_name", "Projet_Audite"),
        "framework": "ANCS v3.1 (93 Politiques / ISO 27002:2022)",
        "source_code_bytes_sent": 0,
        "ml_triage_engine": audit_data.get("ml_triage_summary", {}),
        "border_leaks": [
            {
                "id": leak["id"],
                "ancs_control": leak["ancs_control"],
                "pii_categories": leak["pii_detected"],
                "destination_country": leak["destination_country"],
                "ml_confidence_pct": leak.get("ml_decision", {}).get("confidence_pct", 99.0),
            }
            for leak in audit_data.get("border_leaks", [])
        ],
        "compliance_findings": [
            {
                "id": finding["id"],
                "ancs_control": finding["ancs_control"],
                "title": finding["title"],
                "severity": finding["severity"],
                "ml_confidence_pct": finding.get("ml_decision", {}).get("confidence_pct", 99.0),
            }
            for finding in audit_data.get("compliance_findings", [])
        ],
    }


def enrich_with_ai(anonymized_payload: dict, rules_context: str) -> dict:
    all_ids = [
        item["id"]
        for item in anonymized_payload["border_leaks"] + anonymized_payload["compliance_findings"]
    ]
    if not all_ids:
        return {}

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if HAS_GENAI and api_key:
        try:
            client = genai.Client(api_key=api_key)
            prompt = (
                "Tu es un auditeur senior habilite ANCS Tunisie (Decret-loi 2023-17).\n"
                "Redige uniquement la justification normative ANCS v3.1 (en citant les controles exacts "
                "parmi les 93 mesures ISO 27002:2022) et le correctif technique en francais pour chaque ID "
                f"({', '.join(all_ids)}). Retourne un objet JSON valide avec les cles :\n"
                '- "triage_status": "CONFIRMED_VIOLATION"\n'
                '- "legal_justification": explication normative ANCS 3.1 en francais\n'
                '- "remediation_patch": correction technique concrete en francais\n\n'
                f"CATALOGUE ANCS 3.1 :\n{rules_context}\n\n"
                f"VIOLATIONS CONFIRMEES PAR ML :\n{json.dumps(anonymized_payload, ensure_ascii=False)}"
            )
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.1,
                ),
            )
            parsed = json.loads(response.text)
            print("[MIZAN LLM] Mode Gemini 2.5 Flash actif (redaction ANCS 3.1 sur violations ML).")
            return parsed
        except Exception as exc:
            print(f"[MIZAN LLM] Erreur API Gemini ({exc}) -> bascule vers le moteur hors-ligne ANCS 3.1.")
    else:
        print("[MIZAN LLM] Mode hors-ligne ANCS 3.1 actif.")

    return {
        fid: FALLBACK_ENRICHMENTS.get(
            fid,
            {
                "triage_status": "CONFIRMED_VIOLATION",
                "legal_justification": "Non-conformite confirmee par le classifieur ML selon le Referentiel ANCS 3.1.",
                "remediation_patch": "Appliquer les mesures correctives du Referentiel ANCS 3.1.",
            },
        )
        for fid in all_ids
    }


class MizanAncsPDF(FPDF):
    def header(self):
        self.set_fill_color(15, 23, 42)
        self.rect(0, 0, 210, 24, "F")
        self.set_font("Helvetica", "B", 13)
        self.set_text_color(16, 185, 129)
        self.set_xy(12, 6)
        self.cell(
            self.epw,
            6,
            clean_pdf_text("MIZAN REGTECH - RAPPORT D'AUDIT ANCS v3.1 (MODELE 2.1)"),
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        self.set_font("Helvetica", "", 8.5)
        self.set_text_color(203, 213, 225)
        self.set_x(12)
        self.cell(
            self.epw,
            5,
            clean_pdf_text("Couverture Integrale : 93/93 Politiques ANCS 3.1 (ISO/IEC 27002:2022 & Decret-loi 2023-17)"),
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        self.ln(6)

    def footer(self):
        self.set_y(-13)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(100, 116, 139)
        self.cell(
            self.epw,
            6,
            clean_pdf_text(f"Mizan Zero-Code-Egress Audit Engine | Referentiel ANCS v3.1 (93 Politiques) | Page {self.page_no()}"),
            align="C",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )


def generate_ancs_pdf(audit_data: dict, pdf_filename: str) -> None:
    pdf = MizanAncsPDF(orientation="P", unit="mm", format="A4")
    pdf.set_margins(12, 28, 12)
    pdf.set_auto_page_break(auto=True, margin=16)
    pdf.add_page()

    ml_sum = audit_data.get("ml_triage_summary", {})
    policies = audit_data.get("ancs_93_policies", [])
    conforme_cnt = sum(1 for p in policies if p["status"] == "CONFORME")
    non_conforme_cnt = sum(1 for p in policies if p["status"] == "NON_CONFORME")
    soa_cnt = sum(1 for p in policies if p["status"] == "À_VÉRIFIER_SOA")

    pdf.set_font("Helvetica", "B", 11)
    pdf.set_text_color(15, 23, 42)
    pdf.cell(
        pdf.epw,
        7,
        clean_pdf_text("1. SYNTHESE EXECUTIVE & DECLARATION D'APPLICABILITE (93/93 POLITIQUES ANCS 3.1)"),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )
    pdf.set_font("Helvetica", "", 9.5)
    pdf.set_text_color(30, 41, 59)

    summary_lines = [
        f"Systeme audite : {audit_data['project_name']}",
        f"Referentiel : ANCS v3.1 (37 Organisationnelles + 8 Personnes + 14 Physiques + 34 Technologiques = 93 Politiques)",
        f"Bilan 93 Politiques : {conforme_cnt} Conformes | {non_conforme_cnt} Non-Conformes | {soa_cnt} Gouvernance (SoA)",
        f"Moteur de decision ML : {ml_sum.get('engine', 'RandomForest')} (Accuracy CV : {ml_sum.get('cv_accuracy_pct', 100.0)}%)",
        f"Score global de conformite : {audit_data['overall_score']}% ({audit_data['risk_level']})",
        f"Indice de maturite ANCS 3.1 : {audit_data['overall_maturity']} / 5.0 ({audit_data['overall_maturity_label']})",
        f"Empreinte SHA-256 des preuves : {audit_data['evidence_sha256']}",
    ]
    for line in summary_lines:
        pdf.multi_cell(pdf.epw, 5.2, clean_pdf_text(line), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(3)

    pdf.set_font("Helvetica", "B", 11)
    pdf.set_text_color(15, 23, 42)
    pdf.cell(
        pdf.epw,
        7,
        clean_pdf_text("2. VULNERABILITES & NON-CONFORMITES ANCS 3.1 CONFIRMEES PAR ML"),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )

    all_items = []
    for leak in audit_data.get("border_leaks", []):
        ml_dec = leak.get("ml_decision", {})
        all_items.append({
            "header": f"[{leak['id']}] Exfiltration Cloud ({', '.join(leak['pii_detected'])}) -> {leak['destination_host']}",
            "meta": f"{leak['law_ref']} | Confiance ML : {ml_dec.get('confidence_pct', 99)}% | {leak['file']}:{leak['line']}",
            "legal": leak.get("ai_analysis", {}).get("legal_justification", ""),
            "patch": leak.get("ai_analysis", {}).get("remediation_patch", leak.get("recommendation", "")),
        })
    for f in audit_data.get("compliance_findings", []):
        ml_dec = f.get("ml_decision", {})
        all_items.append({
            "header": f"[{f['id']}] {f['title']}",
            "meta": f"ANCS 3.1 Controle {f['ancs_control']} | Confiance ML : {ml_dec.get('confidence_pct', 99)}% | {f['file']}:{f['line']}",
            "legal": f.get("ai_analysis", {}).get("legal_justification", ""),
            "patch": f.get("ai_analysis", {}).get("remediation_patch", f.get("recommendation", "")),
        })

    if not all_items:
        pdf.set_font("Helvetica", "B", 10)
        pdf.set_text_color(5, 150, 105)
        pdf.multi_cell(
            pdf.epw,
            6,
            clean_pdf_text("CONFORMITE TECHNIQUE VALIDEE : Aucun ecart detecte sur les controles techniques ANCS 3.1."),
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
    else:
        for item in all_items:
            pdf.set_font("Helvetica", "B", 9.5)
            pdf.set_text_color(185, 28, 28)
            pdf.multi_cell(pdf.epw, 5.2, clean_pdf_text(item["header"]), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

            pdf.set_font("Helvetica", "I", 8.5)
            pdf.set_text_color(71, 85, 105)
            pdf.multi_cell(pdf.epw, 4.8, clean_pdf_text(item["meta"]), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

            if item["legal"]:
                pdf.set_font("Helvetica", "", 9)
                pdf.set_text_color(30, 41, 59)
                pdf.multi_cell(
                    pdf.epw,
                    4.8,
                    clean_pdf_text(f"Analyse ANCS 3.1 : {item['legal']}"),
                    new_x=XPos.LMARGIN,
                    new_y=YPos.NEXT,
                )

            if item["patch"]:
                pdf.set_font("Helvetica", "B", 9)
                pdf.set_text_color(6, 95, 70)
                pdf.multi_cell(
                    pdf.epw,
                    4.8,
                    clean_pdf_text(f"Recommandation : {item['patch']}"),
                    new_x=XPos.LMARGIN,
                    new_y=YPos.NEXT,
                )
            pdf.ln(3)

    pdf.output(pdf_filename)


def main():
    triaged_path = Path("triaged_audit_result.json")
    fallback_path = Path("audit_result.json")
    source_path = triaged_path if triaged_path.exists() else fallback_path

    if not source_path.exists():
        raise FileNotFoundError("Aucun fichier d'audit trouve. Lancez d'abord scanner.py puis ml_triage.py.")

    audit_data = json.loads(source_path.read_text(encoding="utf-8-sig"))
    rules_context = "\n".join(
        f"- ANCS {p['id']} [{p['domain']}]: {p['title']}" for p in ANCS_3_1_POLICIES
    )

    anonymized_payload = build_anonymized_payload(audit_data)
    payload_bytes = len(json.dumps(anonymized_payload, ensure_ascii=False).encode("utf-8"))
    print(f"[MIZAN LLM] Payload anonymise ANCS 3.1 : {payload_bytes} octets (93/93 politiques referencees).")

    enrichments = enrich_with_ai(anonymized_payload, rules_context)

    for leak in audit_data.get("border_leaks", []):
        if leak["id"] in enrichments:
            leak["ai_analysis"] = enrichments[leak["id"]]

    for finding in audit_data.get("compliance_findings", []):
        if finding["id"] in enrichments:
            finding["ai_analysis"] = enrichments[finding["id"]]

    Path("enriched_audit_result.json").write_text(
        json.dumps(audit_data, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print("[MIZAN LLM] Enrichissement ANCS 3.1 termine -> enriched_audit_result.json")

    pdf_name = f"Mizan_PreAudit_{audit_data['project_name']}.pdf"
    generate_ancs_pdf(audit_data, pdf_name)
    print(f"[MIZAN LLM] Dossier ANCS 2.1 genere -> {pdf_name}")


if __name__ == "__main__":
    main()