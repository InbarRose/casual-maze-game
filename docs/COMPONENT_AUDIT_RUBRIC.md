# Platform Component & Repository Audit Rubric (`v3.0.0` — Official Agentic Scorecard Standard)

This document establishes the official scoring standard for **Casual Maze Game**, migrated in `v1.44.0` (`BL-203`, `ADR-0068`) to the **[Agentic Scorecard](https://agent-habits.github.io/agentic-scorecard/)** 4-level governance framework (`agent-habits/agentic-scorecard`).

* **Audit Standard**: Official Agentic Scorecard (`agentic-scorecard.config.json`)
* **Version**: `3.0.0` (supersedes legacy 6-Chair `v2.0.0`; per-level gameplay/art scoring remains paired with [`LEVEL_AUDIT_RUBRIC.md`](LEVEL_AUDIT_RUBRIC.md) `v5.0.0` — see [`AGENTIC_SCORECARD_GAP_REPORT.md`](AGENTIC_SCORECARD_GAP_REPORT.md))
* **Calibration Mode**: `enterprise-strict` (`1.00–10.00` scale; `minimumPassScore: 6.50`, `blockOnRegression: true`)
* **Planning Horizon**: `next-step` (`balanced-leverage` sprint prioritization, configurable to `conservative` / `quarterly` / `aaa-north-star`)
* **Local Workspace**: `.repo-scoring/` (git-ignored per Habit II; never committed)

---

## 1. 4-Level Evaluation Hierarchy

```text
Disciplines (L1)  →  Domains (L2)  →  Categories (L3)  →  Criteria (L4)
  14 configured        ~46 active        weighted          1.00 – 10.00
```

### Configured Disciplines (`agentic-scorecard.config.json`)
* **9 Core Disciplines**: `engineering-design`, `quality`, `reliability`, `user-experience`, `product`, `financial`, `customer-success`, `ai-agent-development`, `agent-habits`
* **5 Active Extended Disciplines**: `gameplay-mechanics`, `artistic-audiovisual`, `music-audio-engineering`, `narrative-writing`, `mobile-client-apps`

### Evaluation Depth Profiles
| Profile | Criteria | Purpose & Cadence |
| :--- | :---: | :--- |
| **`lite`** | `9` | Fast PR-diff structural, hygiene, test, and security gatekeepers |
| **`standard`** | `46` | Default PR governance audit across core disciplines |
| **`comprehensive`** | `103` | Full core + matched extended archetype audit (used for baseline & milestone rescores) |
| **`full-catalog`** | `151` | Exhaustive catalog including all 20 industry packs |

---

## 2. Official Tier Classification (`1.00 – 10.00` Scale)

| Tier | Score Range | Gate Verdict |
| :---: | :---: | :--- |
| **S** | `9.00 – 10.00` | Exemplar — Auto-Merge Eligible |
| **A** | `8.00 – 8.99` | Production Grade — Auto-Merge Eligible |
| **B** | `7.00 – 7.99` | Release Candidate — Pass with Advisory |
| **C** | `5.50 – 6.99` | MSP / Technical Debt — Hold (Remediation Plan) |
| **D** | `1.00 – 5.49` | Deficient / Broken — Blocked (Escalated to Human) |

*(Legacy `v2.0.0` anchored Score `5 = MSP` and `10 = AAA`; `enterprise-strict` in Agentic Scorecard applies a stricter quadratic curve and adds hard gatekeeper floors.)*

---

## 3. Repository Rules & Exclusions

* **Non-Generated Code Ceiling (ADR-007)**: `idealFileLines: 500`, `hardCeilingLines: 1500` (enforced by `tests/validate-static.mjs` Phase 4 and `agentic-scorecard.config.json`).
* **Compiled Bundle Allowlist (`excludePaths`)**: `js/levels/campaign-ch*.js`, `js/levels/tutorials.js`, `js/stories/storylines.js`, `js/stories/sunken-vaults.js` (generated from `levels/` packages via `scripts/update-manifests.mjs`).
* **Independent Components (`components[]`)**: 33 declared repository subsystems across `.github`, `assets`, `css/*`, `docs`, `js/*`, `levels`, `scripts`, `test`, and `tests`.
* **Upstream Gaps**: All 16 criteria/probe/tooling gaps discovered during migration from legacy `v2.0.0` + `LEVEL_AUDIT_RUBRIC.md` `v5.0.0` are documented in [`AGENTIC_SCORECARD_GAP_REPORT.md`](AGENTIC_SCORECARD_GAP_REPORT.md).

---

## 4. Legacy 6-Chair (`v2.0.0`) Crosswalk Summary

| Legacy Chair (`v2.0.0`) | Primary Official Discipline(s) | Coverage |
| :--- | :--- | :---: |
| Chair 1: Game Feel & Juice | `gameplay-mechanics`, `artistic-audiovisual`, `music-audio-engineering` | Partial (`ASC-GAP-06`, `11`) |
| Chair 2: Static Web Systems | `engineering-design`, `quality`, `reliability` | Covered (`ASC-GAP-08`, `13`) |
| Chair 3: UI/UX & Info Architecture | `user-experience`, `mobile-client-apps` | Partial (`ASC-GAP-09`, `10`) |
| Chair 4: Mechanics & Depth | `gameplay-mechanics`, `quality` | Partial (`ASC-GAP-03`, `04`, `05`) |
| Chair 5: Progression & Retention | `gameplay-mechanics`, `reliability`, `product` | Partial (`ASC-GAP-07`) |
| Chair 6: Inclusivity & DX | `user-experience`, `customer-success`, `agent-habits`, `ai-agent-development` | Covered (`ASC-GAP-12`) |

---

## 5. How to Run Locally

```bash
# Structural lint (0 violations expected)
PYTHONPATH=/path/to/agentic-scorecard/src/python \
  python -m agentic_scorecard --target . --lint-structure --check

# Full feedback dossier into git-ignored .repo-scoring/reports/
PYTHONPATH=/path/to/agentic-scorecard/src/python \
  python -m agentic_scorecard --target . --profile full-catalog \
  --disciplines engineering-design,quality,reliability,user-experience,product,financial,customer-success,ai-agent-development,agent-habits,gameplay-mechanics,artistic-audiovisual,music-audio-engineering,narrative-writing,mobile-client-apps \
  --static-only --no-ops-live --feedback-report

# Independent component audit
PYTHONPATH=/path/to/agentic-scorecard/src/python \
  python -m agentic_scorecard --target . --score-components
```
