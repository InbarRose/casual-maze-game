# Master Component Scoring Register & Official Agentic Scorecard Audit (`v3.0.0`)

This document records the live, empirically measured **Official Agentic Scorecard** evaluation for `casual-maze-game` (`v1.44.0`, `BL-203`, `ADR-0068`) under [COMPONENT_AUDIT_RUBRIC.md v3.0.0](COMPONENT_AUDIT_RUBRIC.md) and [`agentic-scorecard.config.json`](../agentic-scorecard.config.json).

* **Engine**: Official Python `agentic_scorecard` CLI (`--static-only --no-ops-live`, `enterprise-strict`, `next-step` horizon)
* **Run ID**: `run-9043d723c939` (zero application code modified — Habit I read-only evaluation)
* **Local Artifacts**: `.repo-scoring/reports/` (git-ignored per Habit II)
* **Upstream Gap Feedback**: [`docs/AGENTIC_SCORECARD_GAP_REPORT.md`](AGENTIC_SCORECARD_GAP_REPORT.md) (`ASC-GAP-01`–`ASC-GAP-16`)

---

## 1. Multi-Tier Headline Scores (Baseline vs. Post-Config)

| Tier Profile | Criteria | No-Config Baseline | Post-Config (`v1.44.0`) | Δ | Tier | Gate Verdict |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`lite`** | `9` | `5.77 / 10.00` (3 failed) | **`6.80 / 10.00`** (0 failed) | **`+1.03`** | **C** | `HOLD (Requires Remediation Plan)` |
| **`standard`** | `46` | `5.72 / 10.00` (5 failed) | **`6.03 / 10.00`** (1 failed) | **`+0.31`** | **C** | `BLOCKED BY GATEKEEPER (1 failed)` |
| **`comprehensive`** | `103` | `5.67 / 10.00` (5 failed) | **`5.86 / 10.00`** (1 failed) | **`+0.19`** | **C** | `BLOCKED BY GATEKEEPER (1 failed)` |

* **Structural Lint (`--lint-structure`)**: **PASS** (`0` line violations, `0` size violations, `0` AST issues, `0` JSON errors, `0` Markdown lint violations, `0` repo-org violations across `306` JS & `226` JSON files; `13` compiled level bundles excluded by config; max source file `js/pages/maze-page.js` at `1,393` lines).
* **Only Remaining Failing Gatekeeper**: `rel.obs.actionable-diagnostics` (`5.27 < 6.44`).
* **Authored File Coverage**: `99.88%` (`855 / 856` authored files, `693` scanned in `dual-cross`, `187,744` lines, `0` dropped, `1,982.74 ms`).

---

## 2. Comprehensive Discipline Scores (`run-9043d723c939`)

| Discipline ID | Title | Baseline | Post-Config Score | Future Target | +Δ |
| :--- | :--- | :---: | :---: | :---: | :---: |
| `engineering-design` | Engineering Design & Architecture | `5.61` | **`6.09 / 10`** | `6.15` | `+0.06` |
| `quality` | Quality, Testing & Verification | `6.30` | **`6.30 / 10`** | `6.30` | `+0.00` |
| `reliability` | Reliability, Observability & Operational Safety | `4.78` | **`5.29 / 10`** | `5.37` | `+0.08` |
| `user-experience` | UX, Visualization & Developer Ergonomics | `5.02` | **`5.02 / 10`** | `5.02` | `+0.00` |
| `product` | Product Vision, Agent Habits & Governance | `6.20` | **`6.44 / 10`** | `6.44` | `+0.00` |
| `financial` | Financial, Token & Computational Efficiency | `5.17` | **`5.92 / 10`** | `6.02` | `+0.10` |
| `customer-success` | Customer Success, Onboarding & Ecosystem | `5.47` | **`5.67 / 10`** | `5.67` | `+0.00` |
| `ai-agent-development` | AI & Agentic Development Governance | `6.16` | **`6.16 / 10`** | `6.16` | `+0.00` |
| `agent-habits` | Agentic Systems Habits (`agent-habits.github.io`) | `5.41` | **`5.70 / 10`** | `5.70` | `+0.00` |
| `gameplay-mechanics` | Gameplay Mechanics, Balance & Spatial Design | `5.96` | **`5.96 / 10`** | `6.24` | `+0.28` |
| `narrative-writing` | Narrative Design, Writing & Editorial Craft | `5.88` | **`5.88 / 10`** | `5.88` | `+0.00` |
| `artistic-audiovisual` | Artistic Direction, Visuals & Sound Design | `5.76` | **`5.76 / 10`** | `6.19` | `+0.43` |
| `music-audio-engineering` | Music Production, DSP & Interactive Audio | `5.79` | **`5.79 / 10`** | `5.79` | `+0.00` |

---

## 3. Independent Component Scores (`--score-components`)

* **Components Scored**: **`32`** (`33` declared in `agentic-scorecard.config.json`; `js/stories` omitted automatically because its compiled files match `excludePaths`).
* **Average Component Score**: **`8.29 / 10.00`** (up from `8.21` baseline).
* **Uncategorized / Auto-Tagged**: **`0 / 0`** (down from `2` uncategorized and `26` auto-tagged).
* **Structural Anomalies**: **`2`** (down from `24`) — both are false-positive `MATURITY_MISMATCH` warnings on zero-code directories (`.github` and `assets`, tracked upstream as `ASC-GAP-16`).

| Component ID | Path | Maturity | Code Files | Matching Tests | Score (/10) | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `.github` | `.github` | `production` | `0` | `2` | **`5.20`** | `NEEDS_ATTENTION` *(see `ASC-GAP-16`)* |
| `assets` | `assets` | `production` | `0` | `13` | **`5.20`** | `NEEDS_ATTENTION` *(see `ASC-GAP-16`)* |
| `css` | `css` | `production` | `13` | `120` | **`8.54`** | `HEALTHY` |
| `css-editor` | `css/editor` | `production` | `2` | `34` | **`8.54`** | `HEALTHY` |
| `css-game` | `css/game` | `production` | `4` | `120` | **`8.54`** | `HEALTHY` |
| `css-main` | `css/main` | `production` | `3` | `33` | **`8.54`** | `HEALTHY` |
| `docs` | `docs` | `production` | `0` | `4` | **`7.80`** | `HEALTHY` |
| `js` | `js` | `production` | `114` | `114` | **`8.54`** | `HEALTHY` |
| `js-core` | `js/core` | `production` | `17` | `91` | **`8.54`** | `HEALTHY` |
| `js-core-constants` | `js/core/constants` | `production` | `4` | `57` | **`8.54`** | `HEALTHY` |
| `js-core-storage` | `js/core/storage` | `production` | `5` | `29` | **`8.54`** | `HEALTHY` |
| `js-editor` | `js/editor` | `production` | `22` | `35` | **`8.54`** | `HEALTHY` |
| `js-editor-canvas` | `js/editor/canvas` | `production` | `3` | `47` | **`8.54`** | `HEALTHY` |
| `js-editor-inspector` | `js/editor/inspector` | `production` | `3` | `5` | **`8.54`** | `HEALTHY` |
| `js-editor-ui` | `js/editor/ui` | `production` | `3` | `3` | **`8.54`** | `HEALTHY` |
| `js-editor-validator` | `js/editor/validator` | `production` | `2` | `18` | **`8.54`** | `HEALTHY` |
| `js-engine` | `js/engine` | `production` | `29` | `82` | **`8.54`** | `HEALTHY` |
| `js-engine-loop` | `js/engine/loop` | `production` | `6` | `29` | **`8.54`** | `HEALTHY` |
| `js-engine-minimap` | `js/engine/minimap` | `production` | `1` | `26` | **`8.54`** | `HEALTHY` |
| `js-engine-render` | `js/engine/render` | `production` | `7` | `24` | **`8.54`** | `HEALTHY` |
| `js-engine-replay` | `js/engine/replay` | `production` | `1` | `16` | **`8.54`** | `HEALTHY` |
| `js-entities` | `js/entities` | `production` | `15` | `94` | **`8.54`** | `HEALTHY` |
| `js-levels` | `js/levels` | `production` | `3` | `43` | **`8.54`** | `HEALTHY` |
| `js-pages` | `js/pages` | `production` | `7` | `4` | **`8.54`** | `HEALTHY` |
| `js-ui` | `js/ui` | `production` | `21` | `20` | **`8.54`** | `HEALTHY` |
| `js-ui-audio` | `js/ui/audio` | `production` | `2` | `12` | **`8.54`** | `HEALTHY` |
| `js-ui-profile` | `js/ui/profile` | `production` | `1` | `14` | **`8.54`** | `HEALTHY` |
| `js-ui-settings` | `js/ui/settings` | `production` | `2` | `12` | **`8.54`** | `HEALTHY` |
| `levels` | `levels` | `production` | `0` | `43` | **`7.80`** | `HEALTHY` |
| `scripts` | `scripts` | `production` | `6` | `3` | **`8.54`** | `HEALTHY` |
| `test` | `test` | `production` | `1` | `120` | **`8.54`** | `HEALTHY` |
| `tests` | `tests` | `production` | `185` | `120` | **`8.54`** | `HEALTHY` |

---

## 4. Legacy `CMP-01`–`CMP-19` Functional Subsystem Mapping (Waves 7 & 8 Complete)

All previously open Wave 7 and Wave 8 tickets are **completed** as of `v1.43.0` (`#153`–`#156`):

| Legacy ID | Subsystem | Agentic Scorecard Component(s) | Completed Features (`v1.41.0`–`v1.43.0`) | Remaining Deferred |
| :---: | :--- | :--- | :--- | :--- |
| **CMP-01** | App Shell & Navigation | `js-pages`, `css-main` | Dynamic 40/10/53 Hub counts (`BL-193`), zero-CDN fonts (`BL-201`) | — |
| **CMP-02** | 2.5D Canvas & Visual FX | `js-engine-render` | Blueprint tooltip (`BL-197`), weather particles (`BL-172`) | — |
| **CMP-03** | Core Gameplay Loop | `js-engine-loop` | `game-loop.js` split (`BL-60`), `GamePresenter`, ADR-007 guard | — |
| **CMP-04** | Controls & Multi-Input | `js-engine`, `js-ui` | Blueprint hover/click inspect (`BL-197`) | — |
| **CMP-05** | Minimap & Radar | `js-engine-minimap` | Modular `minimap-renderer.js` (`BL-141`) | — |
| **CMP-06** | HUD & Action Feedback | `js-pages`, `css-game` | Modular `maze-hud-and-feed.js` (`DISC-03`) | — |
| **CMP-07** | Pause, Victory & Dialogue | `js-pages`, `js-ui` | Multi-branch `DialogueTreeSession` (`BL-173`) | — |
| **CMP-08** | Map Editor Canvas & Tools | `js-editor`, `js-editor-canvas`, `js-editor-ui` | Multi-room authoring (`BL-49`), `.cmg.json` bundles (`BL-144`), portal assistant (`BL-199`) | — |
| **CMP-09** | Editor History & Prefabs | `js-editor`, `js-editor-ui` | `.cmg.json` FNV-1a bundle codec (`BL-144`) | — |
| **CMP-10** | Editor Diagnostics & Layer HUD | `js-editor-validator`, `js-editor-inspector` | Shared `architecture-assistant.js` (`BL-199`) | — |
| **CMP-11** | Vector SVG Asset Pipeline | `assets`, `scripts` | 160 SHA-256 verified SVGs | `BL-202` (`v2.0.0`) |
| **CMP-12** | Web Audio & Ambience | `js-ui-audio` | Procedural biome convolution reverb (`BL-171`) | — |
| **CMP-13** | Storage & Persistence | `js-core-storage` | Modular storage facade (`BL-134`), bundle codec (`BL-144`) | — |
| **CMP-14** | Profile, Medals & Secrets | `js-ui-profile`, `js-levels` | Concealed relics (`L4, L12, L24`) + 2 unlockable 3D bonus vaults (`BL-198`) | — |
| **CMP-15** | Settings System | `js-ui-settings` | `#setting-weather-particles` toggle (`BL-172`) | — |
| **CMP-16** | Help & Architect Handbook | `docs`, `js-ui` | Blueprint legend/tooltip (`BL-197`) | — |
| **CMP-17** | Diagnostic Lab & QA | `js-engine-replay`, `tests`, `.github` | 5 parallel CI jobs + Agentic Scorecard workflow (`v1.44.0`) | — |
| **CMP-18** | Feedback & Bug Reporting | `js-ui` | Static GitHub issue routing | — |
| **CMP-19** | Accessibility & Inclusivity | `js-ui`, `css` | Colorblind shapes, high-contrast, `prefers-reduced-motion` weather suppression | — |

---

## 5. Top Realistic Next-Step Improvements (from Official Report)

1. **`BL-204` (`P0`, `rel.obs.actionable-diagnostics`)**: Standardize structured error codes and remediation hints across validator, bundle codec, and storage error paths (only remaining failing gatekeeper: `5.27 → 6.44+`).
2. **`BL-205` (`P1`, `eng.solid.srp.file-cohesion`)**: Further split `js/pages/maze-page.js` (`1,393` lines → `<= 1,000` lines) along cohesive controllers.
3. **`BL-206` (`P2`, `sec` / `customer-success`)**: Add concise root `SECURITY.md` and `CONTRIBUTING.md` governance documents.
4. **`BL-207` (`P2`, `qual.drift.docs-and-link-integrity`)**: Add automated Markdown relative link checker and scheduled external URL check.
