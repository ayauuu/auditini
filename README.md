# Mizan — Zero-Code-Egress Neuro-Symbolic RegTech Platform

**Mizan** is a pre-audit compliance and data-sovereignty verification platform built for Tunisian fintechs preparing for **ANCS 3.1** (aligned with ISO/IEC 27002:2022), **Circulaire BCT 2026-10**, and **Loi Organique 2004-63 (INPDP)** reviews.

## Why Zero-Code-Egress?

Traditional compliance tools and full-repo LLM prompts expose source code, internal architecture, and test/sample PII to external services while scaling token cost linearly with repository size. Mizan separates local deterministic inspection from legal and remediation synthesis:

1. **Local Deterministic Scanner (`scanner.py`)**: Runs offline on the developer or compliance workstation in under two seconds using static and AST inspection across 10 flagship controls. It computes a SHA-256 evidence hash over scanned files and writes a compact `audit_result.json` summary (`0 bytes` of raw source code leave the machine).
2. **AI Legal & Remediation Engine (`ai_auditor.py`)**: Consumes only anonymized metadata paired with `rules_context.txt` to map violations to Tunisian legal provisions, generate remediation patches, and export a PDF pre-audit report (`Mizan_PreAudit_<ProjectName>.pdf`), with a full offline fallback mode when `GEMINI_API_KEY` is not set.

## Regulatory Scope

- **Loi Organique n° 2004-63 (Art. 52 — INPDP)**: Cross-border transfer or hosting of Tunisian personal data (`cin`, `rib`, `telephone`, `nom_complet`) on non-authorized foreign endpoints.
- **Circulaire BCT n° 2026-10**: Remote e-KYC verification (2FA/OTP + biometric liveness), wallet ceiling enforcement (`1,500 / 5,000 / 20,000 DT`) and overdraft prevention, and API/partner isolation instead of direct database exposure.
- **Référentiel d'Audit ANCS 3.1 (ISO/IEC 27002:2022)**: Secrets management (`8.24`), tamper-proof UTC transaction audit trails (`8.15`), cloud sovereignty (`5.23`), and 4-domain maturity scoring (`0.0` to `5.0`).

## Project Structure

```text
mizan-platform/
├── DinarPay/          # Vulnerable demo fintech repo (5 files, 7 violations, 2 US leaks)
│   ├── config.env
│   ├── database.js
│   ├── kyc_verify.py
│   ├── wallet.py
│   └── partner_sync.py
├── rules_context.txt  # Tunisian INPDP, BCT 2026-10, and ANCS 3.1 reference text
├── scanner.py         # Local deterministic AST/static scanner -> audit_result.json
└── README.md
