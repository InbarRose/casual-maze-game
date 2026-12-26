# Master Component Scoring Register & Subsystem Audit

This document records the honest, calibrated baseline evaluations for all **19 platform components and subsystems** in the **Casual Maze Game** under [Component Audit Rubric v2.0.0](COMPONENT_AUDIT_RUBRIC.md) (`BL-195`, `DISC-07`, `v1.40.2`).

* **Audit Standard**: 6-Chair Expert Panel Review (`v2.0.0` — Column-Anchored 1–10 AAA Benchmark Edition)
* **Calibration Philosophy**: **Score 5 = MSP**, **Score 10 = AAA Best-In-Class**. Zero credit is given for *Planned* or unbuilt backlog tickets (`BL-49`, `BL-144`, `BL-171–173`, `BL-197`, `BL-198`, `BL-199` editor assistant).
* **Portfolio Average (Post-Wave 5)**: **40.27 / 60.00 (67.1% — B Tier)** — honest commercial-indie foundation with clearly tracked Wave 7–8 polish gaps.

---

## 1. Master Component Quality League Table

| ID | Component / Subsystem | C1 (Juice) | C2 (Static) | C3 (UI/UX) | C4 (Mechanics) | C5 (Progress) | C6 (Access/DX) | Master (/60) | Tier | Key Open Gaps |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **CMP-01** | **Universal App Shell & Global Navigation** | 6.33 | 9.00 | 7.33 | 5.67 | 6.67 | 6.67 | **41.67** (69.5%) | **B** | Zero-CDN system fonts (`BL-201`) & dynamic 40/10/53 Hub counts (`BL-193`) live |
| **CMP-02** | **2.5D Canvas Rendering & Visual FX Engine** | 7.33 | 8.67 | 7.00 | 7.33 | 5.33 | 6.33 | **42.00** (70.0%) | **B+** | Weather particles (`BL-172`) & Blueprint hover tooltip (`BL-197`) open |
| **CMP-03** | **Core Gameplay Loop & State Machine** | 6.33 | 9.00 | 6.67 | 7.67 | 6.00 | 7.67 | **43.33** (72.2%) | **B+** | `game-loop.js` split (`3,064→815 LOC`, `BL-60`); ADR-007 CI guard live |
| **CMP-04** | **Controls, Input Handling & Multi-Input Parity** | 6.33 | 8.67 | 7.33 | 7.67 | 5.00 | 7.00 | **42.00** (70.0%) | **B+** | Blueprint tile inspect tooltip (`BL-197`) open |
| **CMP-05** | **Minimap & Tactical Navigation** | 6.00 | 8.67 | 6.67 | 6.67 | 5.33 | 6.33 | **39.67** (66.1%) | **B** | Split `minimap.js` (`BL-141`); richer room-link minimap polish open |
| **CMP-06** | **In-Game HUD & Contextual Action Feedback** | 6.67 | 8.67 | 7.33 | 6.67 | 5.67 | 7.00 | **42.00** (70.0%) | **B+** | `maze-page.js` split into `js/pages/maze/` (`DISC-03`) |
| **CMP-07** | **In-Game Menus & Overlays (Pause, Victory)** | 6.67 | 8.67 | 7.67 | 6.67 | 6.00 | 7.33 | **43.00** (71.7%) | **B+** | Multi-branch dialogue modal support (`BL-173`) open |
| **CMP-08** | **Map Editor Studio: Canvas & Editing Tools** | 6.00 | 8.67 | 6.67 | 6.33 | 4.67 | 6.33 | **38.67** (64.5%) | **B** | **Open**: Multi-room authoring (`BL-49`), `.cmg.json` bundles (`BL-144`), placement auto-prompt (`BL-199`) |
| **CMP-09** | **Map Editor Studio: History Stack & Prefabs** | 5.67 | 8.67 | 6.67 | 6.67 | 5.00 | 6.33 | **39.00** (65.0%) | **B** | **Open**: `.cmg.json` bundle archive import/export (`BL-144`) |
| **CMP-10** | **Map Editor Studio: Diagnostics, Auto-Fix & Layer HUD** | 5.67 | 8.67 | 7.00 | 7.00 | 5.00 | 6.67 | **40.00** (66.7%) | **B** | **Open**: Placement auto-suggestion prompt (`BL-199`); validator split (`BL-135`) done |
| **CMP-11** | **Vector SVG Asset Pipeline & Thematic Styling** | 6.67 | 9.00 | 7.00 | 6.00 | 5.33 | 6.33 | **40.33** (67.2%) | **B** | 160 SHA-256 verified SVGs; future treetop canopy layer deferred (`BL-202`) |
| **CMP-12** | **Web Audio FX & Procedural Ambience Engine** | 6.00 | 8.67 | 5.67 | 6.00 | 4.33 | 5.67 | **36.33** (60.6%) | **B** | Split `audio-ambience.js` (`BL-138`); **Open**: biome reverb/echo (`BL-171`) |
| **CMP-13** | **Storage, Save State & Persistence Engine** | 4.67 | 9.00 | 6.33 | 6.67 | 6.33 | 6.00 | **39.00** (65.0%) | **B** | Split `js/core/storage/` (`BL-134`); **Open**: `.cmg.json` level bundles (`BL-144`) |
| **CMP-14** | **Player Profile, Medals & Prestige Progression** | 6.67 | 8.67 | 7.33 | 6.33 | 7.00 | 6.67 | **42.67** (71.1%) | **B+** | **Open**: Unlockable secret bonus levels & concealed corner items (`BL-198`) |
| **CMP-15** | **Settings & Configuration System** | 5.67 | 8.67 | 7.33 | 6.67 | 5.33 | 7.33 | **41.00** (68.3%) | **B** | Split `js/ui/settings/` (`BL-136`); weather particle toggle pending (`BL-172`) |
| **CMP-16** | **Help, Onboarding & Architect Handbook** | 5.33 | 8.67 | 6.67 | 6.00 | 5.00 | 7.00 | **38.67** (64.5%) | **B** | Interactive blueprint hover legend (`BL-197`) open |
| **CMP-17** | **Diagnostic Lab, Replay Theater & QA Harness** | 6.67 | 9.00 | 7.00 | 7.67 | 5.33 | 8.33 | **44.00** (73.3%) | **B+** | 5 parallel CI jobs (Node 22.x), 163 suites / 813 tests, stale runner path fixed |
| **CMP-18** | **Community Feedback & Bug Reporting Channels** | 4.67 | 8.67 | 6.67 | 6.33 | 5.00 | 7.00 | **38.33** (63.9%) | **B** | Pure static GitHub issue routing; zero backend |
| **CMP-19** | **Accessibility & Sensory Inclusivity** | 4.67 | 9.00 | 6.33 | 5.67 | 4.67 | 7.33 | **37.67** (62.8%) | **B** | Colorblind shapes, high-contrast, reduced-motion checks; keyboard audit polish open |

---

## 2. Key Corrections vs. Rubric v1.0.0 (`DISC-07`)

* **`CMP-01` (Universal App Shell)**: Removed stale hardcoded 32-level counter claim. Reflects live dynamic counts (**40 Campaign / 10 Chapters / 53 Total Levels**, `BL-193`) and zero-CDN system font stack (`BL-201`).
* **`CMP-03` (Core Gameplay Loop)**: Reflects true `v1.38.2` decomposition of `js/engine/game-loop.js` (**3,064 → 815 LOC**) into 6 acyclic modules under `js/engine/loop/` plus `GamePresenter` (`BL-60`, `BL-192a`, `DISC-02`) and the `v1.39.3` CI `[Phase 4]` ADR-007 1,500-LOC guardrail (`DISC-03`).
* **`CMP-08` (Map Editor Studio Canvas & Editing Tools)**: Removed inaccurate credit for Planned **`BL-49`** (multi-room story authoring remains **open** for Wave 7). Reflects completed `v1.39.0` modularization of `editor-canvas.js` (**1,868 → 669 LOC**) and `editor-ui.js` (**1,504 → 311 LOC**) (`BL-58`, `BL-132`).
* **`CMP-12` (Web Audio FX)**: Notes shadowed duplicate `playMove()` cleanup and `audio-ambience.js` extraction (`BL-138`); keeps procedural reverb/echo (`BL-171`) honestly unscored until shipped.
* **`CMP-17` (Diagnostic Lab & QA Harness)**: Reflects Node 22.x 5-job parallel CI matrix (`BL-196`, `DISC-09`), `test-lab-page.js` split, fixed `tests/browser-test-runner.js` dynamic import path, and 163 suites / 813 passing tests (incl. Headless E2E).

---

## 3. Granular Component Notes & Remaining Directives

* **Wave 7 Completed (`v1.41.0`–`v1.42.0`, `ADR-0066`)**:
  * `BL-197` (`CMP-02`, `CMP-04`, `CMP-16`): Interactive Top-Down Blueprint hover/click tile tooltip — **Done**.
  * `BL-199` (`CMP-08`, `CMP-10`): Editor canvas auto-prompt & architecture suggestion assistant on spawn/exit placement — **Done**.
  * `BL-198` (`CMP-14`): Concealed invisible floor-corner bonus items + 2 unlockable secret bonus levels — **Done**.
  * `BL-144` (`CMP-08`, `CMP-09`, `CMP-13`): Universal `.cmg.json` level bundle export/import with FNV-1a checksum — **Done**.
  * `BL-49` (`CMP-08`): Multi-room Story authoring bar inside Map Editor — **Done**.
* **Wave 8 Completed (`v1.43.0`, `ADR-0067`)**:
  * `BL-171` (`CMP-12`): Procedural Web Audio biome reverb/echo convolution node — **Done**.
  * `BL-172` (`CMP-02`, `CMP-15`): Toggleable canvas weather particles obeying ADR-0064 decor cap and `prefers-reduced-motion` — **Done**.
  * `BL-173` (`CMP-07`): Multi-branch NPC/lectern dialogue nodes — **Done**.
* **Deferred (`v2.0.0`)**:
  * `BL-202` (`CMP-11`): Walkable jungle treetop canopies & negative-Z basements.
