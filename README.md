# AudiTini — Zero-Code-Egress Neuro-Symbolic RegTech Platform

**AudiTini** is a pre-audit compliance and data-sovereignty platform built for Tunisian fintechs preparing for **ANCS 3.1** (aligned with ISO/IEC 27002:2022), **Circulaire BCT 2026-10**, and **Loi Organique 2004-63 (INPDP)** reviews.

In Tunisia, an official annual ANCS cybersecurity audit or ISO 27001 readiness cycle costs **20,000 to 50,000 DT**, and avoidable compliance gaps can delay BCT licensing by **3 to 6 months**. AudiTini detects violations locally before the official auditor arrives.

---

## Core Architecture: Zero-Code-Egress Neuro-Symbolic AI

AudiTini never uploads a company's full codebase to an external LLM—preserving source-code confidentiality, eliminating raw PII exposure, and keeping AI inference cost flat at **~$0.002 per scan** regardless of repository size.

1. **Local Deterministic Scanner (`scanner.py`) — Symbolic Layer**
   - Executes **100% locally** in under 2 seconds with **zero network calls**.
   - Performs static and Python AST analysis across 10 flagship controls mapped to 4 ANCS 3.1 maturity domains.
   - Computes a deterministic **SHA-256 evidence hash** over scanned files and writes `audit_result.json`.

2. **Anonymization & AI Legal Engine (`ai_auditor.py`) — Neuro Layer** *(Next Stage)*
   - Strips all source code snippets, masks internal file paths (`FILE_01`, `FILE_02`), and scrubs literals/PII to produce an **anonymized ~2–3 KB metadata payload** (`0 bytes` of source code egress).
   - Pairs that anonymized payload with Tunisian legal texts (`rules_context.txt`) via `google-genai` (`gemini-2.5-flash`), with a full **offline French fallback mode** for air-gapped banking environments.
   - Exports an **ANCS Modèle 2.1 PDF Pre-Audit Report** (`AudiTini_PreAudit_<ProjectName>.pdf`).

3. **Executive Pre-Audit Dashboard (`auditini-dashboard/`)** *(Planned)*
   - Interactive **Tunisia Data Sovereignty Map** plotting cross-border PII exfiltration arcs.
   - **ANCS 3.1 Maturity Radar Chart (0–5)** with live 4-question governance simulation.
   - **Zero-Code-Egress Proof Inspector** displaying the exact ~2 KB anonymized JSON payload sent to the AI layer.

---

## Regulatory Coverage

| Regulation / Standard | Controls Covered | Key Technical Checks |
| :--- | :--- | :--- |
| **Loi Organique 2004-63 (Art. 52 — INPDP)** | `LEAK-01`, `LEAK-02` | Blocks unauthorized cross-border transfer/storage of Tunisian PII (`CIN`, `RIB`, `telephone`, `nom_complet`) on US/foreign endpoints (`api.openai.com`, `firebaseio.com`). |
| **Circulaire BCT 2026-10** | `BCT-01`, `BCT-02`, `BCT-03` | Enforces 2FA/OTP + biometric liveness for remote e-KYC, wallet caps (`1,500 / 5,000 / 20,000 DT`) + overdraft guards, and OAuth2 API isolation instead of raw `DB_URI` exposure. |
| **Référentiel ANCS 3.1 (ISO/IEC 27002:2022)** | `ANCS-01` to `ANCS-05` | Detects hardcoded secrets (`8.24`), missing tamper-proof UTC transaction audit logs (`8.15`), and non-sovereign cloud hosting (`5.23`). |

---

## Repository Structure

```text
auditini-platform/
├── DinarPay/              # Vulnerable demo fintech repo (5 files, 7 violations, 2 US leaks)
│   ├── config.env         # Hardcoded JWT_SECRET & DB_PASSWORD (ANCS-01)
│   ├── database.js        # Tunisian PII sent to US Firebase (LEAK-02)
│   ├── kyc_verify.py      # CIN/name sent to OpenAI US + e-KYC without 2FA/liveness (LEAK-01, BCT-01)
│   ├── wallet.py          # Missing BCT tier caps/overdraft guard & UTC audit log (BCT-02, ANCS-02)
│   └── partner_sync.py    # Raw DB_URI exposed to external aggregator (BCT-03)
├── rules_context.txt      # Tunisian regulatory reference corpus (INPDP, BCT 2026-10, ANCS 3.1)
├── scanner.py             # Local deterministic AST/static scanner -> audit_result.json
└── README.md
