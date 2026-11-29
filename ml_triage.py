import json
import time
from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score

FEATURE_NAMES = [
    "has_pii",
    "is_foreign_host",
    "is_test_or_mock",
    "missing_2fa_liveness",
    "missing_app_controls",
    "direct_db_exposure",
    "plaintext_secret",
    "missing_audit_log",
]

FEATURE_LABELS_FR = {
    "has_pii": "Données sensibles (ANCS 5.34)",
    "is_foreign_host": "Cloud hors périmètre souverain (ANCS 5.23)",
    "is_test_or_mock": "Environnement test isolé (ANCS 8.31 / 8.33)",
    "missing_2fa_liveness": "Authentification faible (ANCS 8.5)",
    "missing_app_controls": "Contrôles applicatifs manquants (ANCS 8.26)",
    "direct_db_exposure": "Cloisonnement réseau absent (ANCS 8.22)",
    "plaintext_secret": "Clé/Secret en clair (ANCS 8.24)",
    "missing_audit_log": "Journalisation UTC absente (ANCS 8.15)",
}

SEVERITY_MAP = {0: "faible", 1: "fort", 2: "très fort"}


def build_training_dataset() -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    rng = np.random.default_rng(42)
    X_list, y_verdict, y_severity = [], [], []

    archetypes = [
        ([1, 1, 0, 0, 0, 0, 0, 0], 1, 2, 70),  # ANCS 5.23 / 8.12 Cloud & DLP (très fort)
        ([1, 0, 0, 1, 0, 0, 0, 0], 1, 2, 65),  # ANCS 8.5 Authentification sécurisée (très fort)
        ([0, 0, 0, 0, 1, 0, 0, 0], 1, 1, 65),  # ANCS 8.26 Sécurité applicative (fort)
        ([1, 0, 0, 0, 0, 1, 0, 0], 1, 2, 60),  # ANCS 8.22 Cloisonnement réseau (très fort)
        ([0, 0, 0, 0, 0, 0, 1, 0], 1, 2, 60),  # ANCS 8.24 Cryptographie & secrets (très fort)
        ([0, 0, 0, 0, 0, 0, 0, 1], 1, 1, 60),  # ANCS 8.15 Journalisation UTC (fort)
        ([1, 0, 1, 0, 0, 0, 0, 0], 0, 0, 35),  # Faux positif : test unitaire / mock sandbox (ANCS 8.33)
        ([1, 1, 1, 0, 0, 0, 0, 0], 0, 0, 35),  # Faux positif : endpoint mock en test (ANCS 8.31)
        ([1, 0, 0, 0, 0, 0, 0, 0], 0, 0, 30),  # Faux positif : traitement souverain conforme
    ]

    for vec, verdict, sev, count in archetypes:
        for _ in range(count):
            sample = list(vec)
            if verdict == 1 and rng.random() < 0.15:
                sample[0] = 1
            X_list.append(sample)
            y_verdict.append(verdict)
            y_severity.append(sev)

    return np.array(X_list, dtype=float), np.array(y_verdict, dtype=int), np.array(y_severity, dtype=int)


def train_or_load_models(model_path: Path = Path("mizan_rf_model.pkl")) -> dict:
    X, y_verdict, y_severity = build_training_dataset()

    triage_clf = RandomForestClassifier(n_estimators=120, max_depth=6, max_features=None, random_state=42)
    severity_clf = RandomForestClassifier(n_estimators=120, max_depth=6, max_features=None, random_state=42)

    cv_acc = float(np.mean(cross_val_score(triage_clf, X, y_verdict, cv=5)))
    triage_clf.fit(X, y_verdict)
    severity_clf.fit(X, y_severity)

    bundle = {
        "triage_clf": triage_clf,
        "severity_clf": severity_clf,
        "cv_accuracy": round(cv_acc * 100, 2),
        "feature_names": FEATURE_NAMES,
    }
    joblib.dump(bundle, model_path)
    return bundle


def explain_prediction(vec: np.ndarray, importances: np.ndarray) -> list[str]:
    active_scores = []
    for idx, val in enumerate(vec):
        if val > 0:
            fname = FEATURE_NAMES[idx]
            weight = round(float(importances[idx]) * 100, 1)
            active_scores.append((weight, f"{FEATURE_LABELS_FR[fname]} ({weight}%)"))
    active_scores.sort(reverse=True)
    if not active_scores:
        return ["Traitement souverain conforme ANCS 3.1"]
    return [label for _, label in active_scores[:2]]


def run_ml_triage(audit_path: Path = Path("audit_result.json")) -> dict:
    if not audit_path.exists():
        raise FileNotFoundError("audit_result.json introuvable. Lancez d'abord : py scanner.py ./DinarPay")

    start_time = time.perf_counter()
    audit_data = json.loads(audit_path.read_text(encoding="utf-8-sig"))
    bundle = train_or_load_models()

    triage_clf: RandomForestClassifier = bundle["triage_clf"]
    severity_clf: RandomForestClassifier = bundle["severity_clf"]
    importances = triage_clf.feature_importances_

    confirmed_leaks = []
    confirmed_findings = []
    filtered_false_positives = []

    def evaluate_item(item: dict, is_leak: bool):
        feats = item.get("ml_features", {})
        vec = np.array([[feats.get(f, 0) for f in FEATURE_NAMES]], dtype=float)
        proba = triage_clf.predict_proba(vec)[0]
        violation_prob = float(proba[1])
        is_violation = violation_prob >= 0.50

        sev_idx = int(severity_clf.predict(vec)[0])
        predicted_sev = SEVERITY_MAP[sev_idx]
        xai_drivers = explain_prediction(vec[0], importances)

        item["ml_decision"] = {
            "model": "RandomForestClassifier (scikit-learn)",
            "verdict": "CONFIRMED_VIOLATION" if is_violation else "FALSE_POSITIVE",
            "confidence_pct": round((violation_prob if is_violation else (1.0 - violation_prob)) * 100, 1),
            "predicted_severity": predicted_sev if is_violation else "aucune",
            "xai_drivers": xai_drivers,
        }

        if is_violation:
            item["severity"] = predicted_sev
            if is_leak:
                confirmed_leaks.append(item)
            else:
                confirmed_findings.append(item)
        else:
            filtered_false_positives.append(item)

    for leak in audit_data.get("border_leaks", []):
        evaluate_item(leak, is_leak=True)

    for finding in audit_data.get("compliance_findings", []):
        evaluate_item(finding, is_leak=False)

    for cand in audit_data.get("raw_mock_candidates", []):
        evaluate_item(cand, is_leak=False)

    ml_ms = round((time.perf_counter() - start_time) * 1000, 2)

    audit_data["border_leaks"] = confirmed_leaks
    audit_data["compliance_findings"] = confirmed_findings
    audit_data["filtered_false_positives"] = filtered_false_positives
    audit_data["ml_triage_summary"] = {
        "engine": "RandomForestClassifier (n_estimators=120, CPU local)",
        "cv_accuracy_pct": bundle["cv_accuracy"],
        "inference_time_ms": ml_ms,
        "confirmed_violations_count": len(confirmed_leaks) + len(confirmed_findings),
        "false_positives_filtered_count": len(filtered_false_positives),
    }

    Path("triaged_audit_result.json").write_text(
        json.dumps(audit_data, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    return audit_data


if __name__ == "__main__":
    triaged = run_ml_triage()
    summary = triaged["ml_triage_summary"]
    print(f"[MIZAN ML] Modèle RandomForest validé (CV Accuracy : {summary['cv_accuracy_pct']}%) en {summary['inference_time_ms']} ms")
    print(f"[MIZAN ML] Décisions ANCS 3.1 : {summary['confirmed_violations_count']} VIOLATIONS CONFIRMÉES | {summary['false_positives_filtered_count']} FAUX POSITIF(S) ÉCARTÉ(S)")
    for fp in triaged.get("filtered_false_positives", []):
        dec = fp["ml_decision"]
        print(f"   -> Écarté [{fp['id']}] ({fp['file']}) : {dec['verdict']} ({dec['confidence_pct']}% confiance) — {dec['xai_drivers'][0]}")
    print("[MIZAN ML] Résultat trié exporté -> triaged_audit_result.json")