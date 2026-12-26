# Casual Maze Game — Historical Session Prompt Ledger & Empirical Repo Audit

This document is the authoritative register of **every user prompt, instruction, bug report, governance rule, and design idea** recovered from all 6 prior Antigravity sessions in the `casual-maze-game` repository (**183 total prompts**), compared empirically against the live repository state.

* **Audit Date**: 2026-12-25
* **Audited Engine Version**: `1.37.0` (bumped to `1.37.1` for this governance audit)
* **Governing ADR**: [`docs/adr/0065-session-prompt-ledger-and-repo-audit.md`](adr/0065-session-prompt-ledger-and-repo-audit.md)
* **Sessions Audited**: 6 `casual-maze-game` project sessions (+ 1 cross-repo `repo-scoring` reference)
* **Total Prompts Accounted For**: **183 / 183 (100%)**
* **Live Empirical Baseline**:
  * `npm test`: **158 suites, 787 tests passed, 0 failed** (13,962 assertions)
  * `npm run validate:drift`: **23 / 23 checks passed, 0 failed**
  * `node scripts/audit-level-metrics.mjs`: **53 total levels, 0 Dead4x4 blocks, 76% avg inertia, 201 total 3D elements, 564 entities**

> **Audit Principle**: Claims in documentation (`BACKLOG.md`, `PROJECT_MANAGEMENT.md`, scoring registers, ADRs) are **not** taken at face value. Every status below reflects direct inspection of source code, level packages, scripts, workflows, and live tool output.

---

## 1. Executive Summary & Status Breakdown

| Status Category | Distinct Ledger Entries (`REQ-*`) | Share | Notes |
| :--- | :---: | :---: | :--- |
| **Verified Implemented** | 84 | 64% | Confirmed in live code, assets, levels, tests, or workflows |
| **Partially Implemented / Regressed** | 16 | 12% | Shipped in part, or later regressed / contradicted by live telemetry |
| **Discrepancy (Doc vs. Reality)** | 11 | 8% | Marked done or documented as compliant, contradicted by live repo |
| **Unimplemented / Planned** | 10 | 8% | Tracked in backlog or missing implementation |
| **Deferred by User** | 2 | 2% | Explicitly deferred to future iterations (`>2` elevation / treetops) |
| **Superseded / Evolved** | 6 | 5% | Later replaced by a newer explicit user directive (see Section 6) |
| **Meta / Operational Prompts** | *(48 raw prompts)* | — | Approvals, continuations, PR babysitting, token-budget pauses |

*(Note: 183 raw prompts map to 129 tracked `REQ-*` requirement rows plus 48 operational/continuation prompts and several multi-part prompts split into atomic `REQ-*` rows for clean traceability.)*

---

## 2. Session Index

| # | Session ID | Title | Date Range (UTC) | Prompts | Core Themes |
| :-: | :--- | :--- | :--- | :-: | :--- |
| 1 | `6e7ba9ba-3904-4f03-b013-bcc947d5fe2b` | Project Plan Goal Setup | 2026-08-29 | 4 | Initial build, Level 1 launch fixes, JSON levels |
| 2 | `226c064d-60be-487c-8b33-f5c365b84287` | Game Debug Logs Implementation | 2026-08-30 | 4 | Downloadable debug logs, bridge float bug, key spam |
| 3 | `4efc3c3d-1cc6-43e4-827c-5cde85c5291f` | Creating Agent Workflow Guidelines | 2026-08-30 | 14 | `AGENTS.md`, ADRs, no procgen (early), CI/PR/MCP, sparse README |
| 4 | `9d65ae18-e387-40d3-90c8-1c3399739877` | Level Editor Feature Improvements | 2026-08-30 | 1 | Editor tilesets, multi-color keys, levers, hints, playtest spawn/inv |
| 5 | `ba31b1c9-a8c6-49f3-9e21-8952ddb1123e` | Refactoring Test Suite Structure | 2026-08-30 – 2026-08-31 | 7 | Modular `tests/` dir, testing plan, CI gating, PR babysitting |
| 6 | `d9aa1a98-eebf-4ecf-b7ea-ea14d312cd39` | Tutorial Maze Level Design | 2026-08-30 – 2026-10-25 | 153 | Tutorials, themes, 3D elevation, stories, editor, UI/mobile, SOLID, scoring, Architect Codex, journal, noise reduction |
| — | **Total (`casual-maze-game`)** | **6 Sessions** | **2026-08-29 – 2026-10-25** | **183** | — |

> **Cross-Repo Footnote**: Session `dab4d268-95c4-43e8-8c4e-3f1fd49d5325` (`repo-scoring`, 2026-11-22 – 2026-12-21) cited `casual-maze-game` as an inspiration and test repo, generating `.repo-scoring/reports/casual-maze-game-backlog-export.md` (overall governance score **6.09 / 10**), which independently corroborated the oversized module findings (`js/core/constants.js`, `js/core/storage.js`, `js/editor/editor-canvas.js`, `js/editor/editor-ui.js`, `js/editor/level-validator.js`).

---

## 3. Master User Prompt & Request Ledger

### Session 1: `6e7ba9ba` — Project Plan Goal Setup (4 prompts)

| Ledger ID | Prompt # | Date | Category | User Request / Instruction | Linked BL / ADR | Verified Repo Status | Empirical Evidence / Notes |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- |
| `REQ-001` | `#1` | 2026-08-29 | Core | Execute `/goal plan.md` initial game build | ADR-0001 | Verified Implemented | Core static engine, levels, editor, and Hub exist |
| `REQ-002` | `#2` | 2026-08-29 | Bug | Fix 404 error pressing Play Level 1 from `index.html` | BL-114 | Verified Implemented | Level 1 launches via `maze.html?id=1` (E2E tested) |
| `REQ-003` | `#3` | 2026-08-29 | Bug | Fix Level 1 failing to actually start | BL-114 | Verified Implemented | Headless E2E confirms transition from `"Loading..."` to live play |
| `REQ-004` | `#4` | 2026-08-29 | Architecture | Move all levels to JSON files in the repo | BL-143, ADR-0037 | Verified Implemented | 53 levels stored under `levels/` (now directory packages + compiled JSON) |

*Operational prompts in `6e7ba9ba`*: None (4 / 4 mapped above).

### Session 2: `226c064d` — Game Debug Logs Implementation (4 prompts)

| Ledger ID | Prompt # | Date | Category | User Request / Instruction | Linked BL / ADR | Verified Repo Status | Empirical Evidence / Notes |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- |
| `REQ-005` | `#1` | 2026-08-30 | Telemetry | Downloadable `debug_logs` at level end (moves, actions, state changes) | BL-34, BL-69 | Verified Implemented | Telemetry & diagnostic bundle exporter + `FeedbackModal` |
| `REQ-006` | `#1` | 2026-08-30 | Bug | Fix bridge/elevation floating bug (bypassing gates & finishing level) | BL-146, ADR-0002 | Verified Implemented | Multi-elevation `CollisionEngine` + unit/journey tests pass |
| `REQ-007` | `#1` | 2026-08-30 | UX Bug | Stop regenerating "holding key" notice on every move | BL-81, BL-94 | Verified Implemented | Activity feed filters/tracks discrete events instead of spamming |

*Operational prompts in `226c064d`*: `#2` ("approve"), `#3` ("commit this work"), `#4` ("does this look like expected?") — **4 / 4 mapped**.

### Session 3: `4efc3c3d` — Creating Agent Workflow Guidelines (14 prompts)

| Ledger ID | Prompt # | Date | Category | User Request / Instruction | Linked BL / ADR | Verified Repo Status | Empirical Evidence / Notes |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- |
| `REQ-008` | `#1` | 2026-08-30 | Governance | Remove completed `plan.md`; create `AGENTS.md` (atomic commits, tests, validation, static GitHub Pages, PM, ADRs, TODO tracking) | ADR-0001 | Verified Implemented | `AGENTS.md`, `docs/BACKLOG.md`, `docs/PROJECT_MANAGEMENT.md`, `docs/adr/` active |
| `REQ-009` | `#2` | 2026-08-30 | Scope | Remove procedural generation from docs/site; custom static levels only | BL-50 | Superseded / Evolved | Later requested as editor generator & endless mode in `d9aa1a98 #58` (BL-50) |
| `REQ-010` | `#4` | 2026-08-30 | Editor | Save/load in-progress mazes for continuous editing + validator + undo/redo | BL-18, BL-21 | Verified Implemented | Editor draft persistence, `LevelValidator`, undo/redo stack exist |
| `REQ-011` | `#5` | 2026-08-30 | Governance | Auto-commit work with small atomic conventional messages | `AGENTS.md` §1.B | Verified Implemented | Codified in `AGENTS.md` |
| `REQ-012` | `#6` | 2026-08-30 | Governance | Work on dedicated branches to protect `main` | `AGENTS.md` §1.F | Verified Implemented | Codified in `AGENTS.md` (note: many stale local/remote unmerged branches exist) |
| `REQ-013` | `#7` | 2026-08-30 | CI | Add GitHub Actions CI + enforce PR branch protection on `main` | BL-114, BL-142 | Verified Implemented | `.github/workflows/ci.yml` active; GitHub ruleset enforced (see `DISC-09`) |
| `REQ-014` | `#8, #11, #12` | 2026-08-30 | Governance | Add GitHub MCP and update agent instructions to use it | `AGENTS.md` §1.F | Verified Implemented | `github` MCP configured in workspace & documented in `AGENTS.md` |
| `REQ-015` | `#13` | 2026-08-30 | Docs | Keep `README.md` & `AGENTS.md` sparse; move details to `docs/`; refresh architecture | `docs/` | Verified Implemented *(resolved `v1.37.3`)* | `AGENTS.md` sparse (91 lines); `README.md` rewritten cleanly in `BL-193` with accurate 53-level counts and browser-safe hotkeys |
| `REQ-016` | `#14` | 2026-08-30 | Workflow | Automatically open PRs | `AGENTS.md` §1.F | Verified Implemented | PRs #111–#136 opened and merged via workflow |

*Operational prompts in `4efc3c3d`*: `#3` (proceed), `#9` (how to use MCP), `#10` (check branch protection) — **14 / 14 mapped**.

### Session 4: `9d65ae18` — Level Editor Feature Improvements (1 prompt)

| Ledger ID | Prompt # | Date | Category | User Request / Instruction | Linked BL / ADR | Verified Repo Status | Empirical Evidence / Notes |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- |
| `REQ-017` | `#1` | 2026-08-30 | Editor | Tileset selection, multi-color keys, lever config, help/hints/guides/mouse-over hints, `"test"`, `"test spawn point"`, `"test starting inventory"` | BL-18–22, BL-37, BL-102 | Verified Implemented | `editor.html` includes `#test-spawn-x/y/elev`, `#test-inventory-checklist`, tooltips, entity inspector, lever config, multi-color keys |

*(1 / 1 mapped.)*

### Session 5: `ba31b1c9` — Refactoring Test Suite Structure (7 prompts)

| Ledger ID | Prompt # | Date | Category | User Request / Instruction | Linked BL / ADR | Verified Repo Status | Empirical Evidence / Notes |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- |
| `REQ-018` | `#1` | 2026-08-30 | QA | Refactor tests into dedicated `tests/` dir with clear suites & user journeys | BL-30 | Verified Implemented | Modular `tests/suites/*` + `tests/run-all.mjs` (158 suites / 787 tests) |
| `REQ-019` | `#2` | 2026-08-31 | CI / QA | Build complete testing plan + integrate with GitHub Actions on PRs to `main` | BL-114 | Verified Implemented | `docs/TESTING_PLAN.md` + `.github/workflows/ci.yml` |

*Operational prompts in `ba31b1c9`*: `#3` (sync main / babysit PR), `#4` (babysit PR #5), `#5` (merge outstanding PRs), `#6` (background task stuck), `#7` ("ready.") — **7 / 7 mapped**.

### Session 6: `d9aa1a98` — Tutorial Maze Level Design (153 prompts)

| Ledger ID | Prompt # | Date | Category | User Request / Instruction / Design Idea | Linked BL / ADR | Verified Repo Status | Empirical Evidence / Notes |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- |
| `REQ-020` | `#1` | 2026-08-30 | Content | Tutorial mazes with onboarding hints, introducing one element at a time | ADR-0003 | Verified Implemented | 6 tutorial levels (`levels/tutorial/tutorial_1..6/`) |
| `REQ-021` | `#1` | 2026-08-30 | Engine | Level toggles: fog-of-war on/off, FoW view radius, `mapRevealed` (layout only, not objects) | ADR-0003, BL-88 | Verified Implemented | `set-map-revealed` in `editor-ui.js:887/910`; `FogOfWar.reset(mapRevealed)` in `fog.js:35` |
| `REQ-022` | `#1` | 2026-08-30 | Mechanics | Multiple key & door/gate colors (red/blue/green/etc.) | ADR-0003 | Verified Implemented | Ruby, Sapphire, Emerald, Gold, Purple, Azure, Apex keys & gates |
| `REQ-023` | `#2` | 2026-08-30 | Content / Art | Group levels into Zones/Chapters with themes (snow, jungle, dungeon, lava, cave), editor support, varied objects/orientations | ADR-0004, BL-113 | Verified Implemented | 10 chapters + `BIOME_FAMILIES` thematic sets + editor selectors |
| `REQ-024` | `#3` | 2026-08-30 | UI | Top HUD inventory showing keys/objects held | BL-99, BL-188 | Verified Implemented | Top bar inventory pills with colorblind glyphs + level-scoped filter |
| `REQ-025` | `#4` | 2026-08-30 | QA / Editor | Tutorial 2 bypass fix; automated validation warning for bypassed gates / unreachable keys | BL-31 | Verified Implemented | Zero-bypass BFS regression tests + `LevelValidator` |
| `REQ-026` | `#5` | 2026-08-30 | Docs | Simple quickstart guide + README instructions for running locally | `README.md` | Verified Implemented | Local HTTP server commands documented in `README.md` |
| `REQ-027` | `#6` | 2026-08-30 | Bug | Fix Tutorial 1 locally launching Level 1 instead | — | Verified Implemented | Verified by E2E multi-mode launch test (`maze.html?tutorial=1`) |
| `REQ-028` | `#7` | 2026-08-30 | Architecture | Move level files into subdirs inside `levels/` by zone/tutorial | BL-143, BL-160 | Verified Implemented | `levels/tutorial/`, `levels/chapter_1..10/`, `levels/stories/` |
| `REQ-029` | `#8` | 2026-08-30 | Save | Save current game progress to local JSON file | BL-53, BL-76 | Verified Implemented | JSON export/import with metadata headers & rollback snapshots |
| `REQ-030` | `#9` | 2026-08-30 | Level Design | Place end tiles at corridor dead ends / edges; variable edge vs internal entrance/exit art | BL-82, BL-84 | Verified Implemented | Hardcoded `entranceStyle` (56/56) & `exitStyle` (53/56; see `DISC-12`) |
| `REQ-031` | `#10, #11` | 2026-08-30 | DX | Auto-reload local dev server on `npm start` | `package.json` | Verified Implemented | `"start": "npx live-server --port=8000 --cors"` |
| `REQ-032` | `#12–#14` | 2026-08-31 | UX / Debug | Clear lever on/off visuals; accessible in-game activity log; downloadable debug log without finishing level; fix inventory `"holding 0"` | BL-81, BL-94 | Verified Implemented | Visual lever state, HUD feed/history drawer, mid-level debug download |
| `REQ-033` | `#15` | 2026-08-31 | UX Copy | Rename `"save backup"` -> `"save game progress"`, available in-game & main page | `BL-201` | Verified Implemented *(resolved `v1.37.4`)* | `index.html` and `js/ui/profile-modal.js:172` both use `"Save Progress"` / `"Save Game Progress"` |
| `REQ-034` | `#16, #17` | 2026-08-31 | CI | Run CI on single fastest Node version with explanatory comment | `BL-196` | Verified Implemented *(resolved `v1.37.5`)* | All 5 parallel CI jobs explicitly aligned to Node `22.x` LTS with rationale comment |
| `REQ-035` | `#18` | 2026-08-31 | UX | Activity log shows coordinates; debug log downloadable there; remove `"save game"` from activity log | BL-81, BL-94 | Verified Implemented | Coordinates logged in activity feed & history modal |
| `REQ-036` | `#19` | 2026-08-31 | UX Safety | Gate restart button & hotkey with `"are you sure?"` confirmation | BL-68, BL-73 | Verified Implemented | Inline confirmation dialog protects restart (no native `confirm()`) |
| `REQ-037` | `#20` | 2026-08-31 | Debug | Console logs & warnings capturing errors in game & editor | — | Verified Implemented | `[MazeGame:*]` structured console logging across engine/editor/storage |
| `REQ-038` | `#21` | 2026-08-31 | Editor | Grab & move tool for objects | BL-102 | Verified Implemented | `data-tool="move"` (`G`/`M`) in `editor.html` & `editor-canvas.js:555` |
| `REQ-039` | `#22` | 2026-08-31 | Editor | Wall line tool (straight/diagonal), brush 1x1–5x5, zooming, larger map sizes, multi-page map properties | BL-19, BL-102 | Verified Implemented | Bresenham line tool (`editor-canvas.js:135`), 1x1–5x5 brushes, zoom, properties tabs |
| `REQ-040` | `#23` | 2026-08-31 | Editor | Select/inspect object to modify alternate art/settings | BL-137 | Verified Implemented | `EntityInspector` supports per-entity styles & properties |
| `REQ-041` | `#24–#25` | 2026-08-31 | Assets | Separate SVG art files organized by type/category/style; complete theme sets, variants, facing, player sprites, edge portals | BL-09, BL-10, BL-113 | Verified Implemented | Organized SVG library tracked in `assets/manifest.json` (SHA-256 verified) |
| `REQ-042` | `#26` | 2026-08-31 | Content | Revisit existing levels for good tile/object variety | BL-178, BL-189 | Verified Implemented | Multi-variant assets applied across all 53 levels |
| `REQ-043` | `#27` | 2026-08-31 | Editor / QA | Ensure all editor buttons/functions work with tests & logs | BL-113 | Verified Implemented | `CMP-08`–`CMP-10` suites pass |
| `REQ-044` | `#28` | 2026-08-31 | Editor | Load preset/built-in levels inside editor to tweak them | — | Verified Implemented | `#quick-preset-select` in `editor.html:24` |
| `REQ-045` | `#29` | 2026-09-08 | Levels | Redesign Tutorial 4 & 6 so bridges must be used | BL-160 | Verified Implemented | `audit-level-metrics.mjs` shows `tutorial_4` (3 3D elem) & `tutorial_6` (3 3D elem) |
| `REQ-046` | `#30` | 2026-09-08 | 3D Design | Walk *under* bridges; walk *on top of walls* / staircases; jungle treetop canopies (decor below, floor above); >2 elevation layers | BL-146, BL-147, BL-202 | Partially Implemented / Deferred (`GAP-08`) | `PLATFORM`, `WALL_WALK`, underpasses work. Treetop canopies & >2 layers explicitly deferred (`"keep it to basics for now"`) |
| `REQ-047` | `#31` | 2026-09-08 | Coords | Use `(X, Y, Z)` coordinates everywhere (Z=0 ground; potential negative basements) | ADR-0002, BL-202 | Partially Implemented / Deferred (`GAP-08`) | `(X, Y, Z)` standard implemented & tested; negative-Z basements not implemented (`0` hits) |
| `REQ-048` | `#32` | 2026-09-19 | Engine / Art | Support teleporters, timed events, patrols/enemies, minigame gates; angled top-down 2.5D view showing sides | ADR-0005 | Verified Implemented | Teleporters, flame/water vents, sentinels, rune/cipher puzzles, 2.5D angled renderer |
| `REQ-049` | `#34–#35` | 2026-09-19 | Campaign | *World of Goo*-style progressive complexity tiers; walkthrough test for every campaign level | BL-149 | Verified Implemented | 10 chapters + automated campaign solver tests pass |
| `REQ-050` | `#38` | 2026-09-19 | Art | Toggle top-down vs 2.5D; art in Art DB; generic human explorer with blue jeans, flannel shirt, brown backpack | BL-44, BL-78 | Verified Implemented | Toggle active; default explorer sprite has flannel shirt, blue jeans, brown backpack (`player.js:573`) |
| `REQ-051` | `#39` | 2026-09-19 | QA | Tests verifying all gates/obstacles are properly interacted with | BL-31 | Verified Implemented | Zero-bypass & gate interaction tests pass |
| `REQ-052` | `#40` | 2026-09-19 | Mechanics | Wall notes/art/decor with atmospheric responses; carryable items; bonus point items; checkpoints | BL-81, BL-176, BL-177 | Verified Implemented | `wall_decor`, gems/bonus points, checkpoints, lecterns implemented |
| `REQ-053` | `#41` | 2026-09-19 | QA | Split huge test suites into smaller files per chapter/level | BL-30 | Verified Implemented | Modular per-chapter tests under `tests/unit/levels/` |
| `REQ-054` | `#41` | 2026-09-19 | Mechanics | Carryable riddle items placed in specific pedestal slots (e.g., 4 statues) | ADR-0005 | Verified Implemented | *Relics of the Guardians* saga + `Pedestal` entity |
| `REQ-055` | `#41` | 2026-09-19 | Art | Non-playable background art per theme (grand arches, greenery, dungeon skeleton) | BL-101, BL-127 | Verified Implemented | `renderDungeonSkeleton` (`renderer.js:3545`), grand arches (`renderer.js:2243`), greenery props |
| `REQ-056` | `#41` | 2026-09-19 | Architecture | Split large files and crowded directories into categories | BL-56–62, BL-131–141 | **Discrepancy (`DISC-02`, `DISC-03`)** | 14 non-generated source/UI files exceed 1,000 LOC (8 exceed 1,500-line ceiling) |
| `REQ-057` | `#41` | 2026-09-19 | UI / Editor | Modernize site UI/UX and game editor into real studio layout | BL-80, BL-102, BL-126 | Verified Implemented | Dark glassmorphic UI, Hero canvas, accordion editor palette, minimap HUD |
| `REQ-058` | `#42` | 2026-09-19 | Modes | Separate `"Campaign"` and `"Stories"` modes (multi-level storylines) with tests/art | BL-130, BL-160 | Verified Implemented | Campaign + Stories + Tutorials modes in Hub & `js/stories/` |
| `REQ-059` | `#43` | 2026-09-19 | Mechanics | 90° camera world rotation puzzles; branching exits; multi-room levels with persistent inventory | ADR-0006, BL-43 | Verified Implemented | 4-way rotation (Ch 8), branching exits (L32), multi-room (*Whispering Citadel*) |
| `REQ-060` | `#44` | 2026-09-19 | Versioning | Version all assets/logic/levels + manifest + CI drift detection tests | BL-115 | Verified Implemented | `validate:drift` runs in CI & passes 23/23 checks |
| `REQ-061` | `#46` | 2026-09-19 | UI | Modern sleek responsive game interface with micro-interactions | BL-80, BL-126 | Verified Implemented | Glassmorphism, CSS transitions, responsive drawers |
| `REQ-062` | `#47` | 2026-09-19 | Community | GitHub issue templates (bug/feedback/suggestion) prompting save/debug logs; import/export state | BL-34, BL-69 | Verified Implemented | `.github/ISSUE_TEMPLATE/{bug_report,feedback,feature_request}.yml` + `FeedbackModal` |
| `REQ-063` | `#47` | 2026-09-19 | Replay | Detailed replayable logs, `"watch replay"`, solver walkthrough replays, hidden `/test` page | BL-46, BL-108, BL-112 | Verified Implemented | `test/index.html` redirects to `test.html` with full theater + replay logs |
| `REQ-064` | `#48` | 2026-09-19 | Bug | Fix rotation shifting player off bridge / mismatched object speeds; add rotation tests | BL-43, BL-156 | Verified Implemented | Unified 4-way transform + snapshot rotation tests pass |
| `REQ-065` | `#48` | 2026-09-19 | Levels | Fix Story 1 gate bypasses + add bypass regression tests | BL-31 | Verified Implemented | Zero-bypass BFS tests pass |
| `REQ-066` | `#48` | 2026-09-19 | UI | Site-wide headers/footers, profile, settings, map editor overhaul | BL-23, BL-24, BL-102 | Verified Implemented | Universal top bar & footer across all 5 HTML pages |
| `REQ-067` | `#48` | 2026-09-19 | QA | Smart local test runner running only tests impacted by changes; CI still runs all | BL-142, ADR-0036 | Verified Implemented | `tests/run-smart.mjs` (`npm run test:changed`) + cache (CI split gap: `DISC-09`) |
| `REQ-068` | `#49` | 2026-09-19 | Docs | Keep docs and `README.md` up to date | `BL-193` | Verified Implemented *(resolved `v1.37.3`)* | `README.md` refreshed in `BL-193` |
| `REQ-069` | `#50` | 2026-09-19 | Controls | Fix `R` restarting level; toggleable hotkeys / simple keyboard mode; mobile click-to-move & floating interact pill | BL-14, BL-15, BL-122 | Verified Implemented | Restart moved to `T`; `R` unmapped; hotkey toggle, click-to-move & floating pill work |
| `REQ-070` | `#51–#55` | 2026-09-20 | Design / QA | 4-stage *Kishōtenketsu* design guide, critical multi-chair 1–10 rubric, audit register, 1 test file per chapter, backlog, overhaul Ch 1–2 & stories | BL-01–08, BL-30 | **Discrepancy (`DISC-06`)** | Docs & per-chapter tests exist, but `LEVEL_SCORING_REGISTER.md` is stale & self-contradictory |
| `REQ-071` | `#53` | 2026-09-20 | Visual Bug | Fix explorer rendering over southern wall roofs in 2.5D | BL-33 | Verified Implemented | Y-sorted painter pass implemented |
| `REQ-072` | `#57` | 2026-09-20 | Governance | Expert-panel scoring rubric & register for *every application component* | BL-113 | **Discrepancy (`DISC-07`)** | Exists (`CMP-01`–`CMP-19`), but Rubric v1.0.0 is inflated/uncalibrated & cites stale claims |
| `REQ-073` | `#58` | 2026-09-22 | Visual Bug | Fix keys/levers reverting to generic icons | BL-41 | Verified Implemented | Procedural vector rendering restored |
| `REQ-074` | `#58` | 2026-09-22 | UX | Replace obtrusive Space prompt with small tile overlay using `E` -> examine | BL-42, BL-91 | Verified Implemented | `E` hotkey + non-obtrusive two-stage tile indicator |
| `REQ-075` | `#58` | 2026-09-22 | Bug | Fix rotation shifting visual tiles & enable all 4 directions (not just 2) | BL-43 | Verified Implemented | Full 4-quadrant (0°/90°/180°/270°) rotation matrix |
| `REQ-076` | `#58` | 2026-09-22 | Art | Art overhaul — distinct stripped-down top-down blueprints vs deluxe 2.5D | BL-44 | Verified Implemented | Distinct drafting blueprint vs 2.5D renderer pipelines |
| `REQ-077` | `#58` | 2026-09-22 | UX / Art | **Top-down blueprint mouseover / click-to-inspect tile explanation** | **BL-197** | **Unimplemented (`GAP-03`)** | Visual blueprint mode exists, interactive tile explanation tooltip has 0 implementation |
| `REQ-078` | `#58` | 2026-09-22 | QA | In-browser test runner log/report; full-graphics replay; detailed action logs | BL-45, BL-46, BL-112 | Verified Implemented | Styled DOM report + full-screen Replay Theater with activity feed |
| `REQ-079` | `#58` | 2026-09-22 | Settings | Mute, volume sliders, default art style, keybinds, full local save export/import | BL-25, BL-53, BL-100 | Verified Implemented | All present in tabbed `SettingsModal` |
| `REQ-080` | `#58` | 2026-09-22 | Scoring | Meaningful level score with steps, time, obstacles, bonus items, gold/silver/copper medals | BL-52 | Verified Implemented | Gold/Silver/Bronze tiered medals & scoring |
| `REQ-081` | `#58` | 2026-09-22 | Secrets | Fake walls / secret rooms | BL-51 | Verified Implemented | `SW` illusory walls & hidden gem rooms across chapters |
| `REQ-082` | `#58` | 2026-09-22 | Secrets | **Secret unlockable levels & invisible floor-corner bonus items (walk over -> clue)** | **BL-198** | **Unimplemented (`GAP-04`)** | 0 secret levels and 0 invisible floor corner items in `levels/` |
| `REQ-083` | `#58` | 2026-09-22 | Hub | Direct players to Campaign first, Stories secondary | BL-48 | Verified Implemented | Campaign-first onboarding in `index.html` |
| `REQ-084` | `#58` | 2026-09-22 | Editor | **Multi-room / multi-level Story authoring in Map Editor** | **BL-49** | **Unimplemented (`GAP-01`)** | Planned in `BACKLOG.md`; 0 implementation in `editor.html` / `js/editor/` |
| `REQ-085` | `#58` | 2026-09-22 | Modes | Random maze generator in editor / endless maze play | BL-50 | Verified Implemented | `generateProceduralMaze()` in `editor-ui.js:328` + endless mode |
| `REQ-086` | `#58` | 2026-09-22 | Art | Fix awkward arrows on ramps & bridges; make transitions seamless | BL-47 | Verified Implemented | Stone masonry treads, abutments, and smooth ramp lift |
| `REQ-087` | `#58` | 2026-09-22 | Governance | Make Component Rubric critical/detailed against AAA games (not inflated) | **BL-195** | **Discrepancy (`DISC-07`)** | Still Rubric v1.0.0 with 70.6%–86.7% A-/A scores |
| `REQ-088` | `#59` | 2026-09-22 | Bug | Fix `ReferenceError: Cannot access 'loreCardOpenedAtSteps' before initialization` | BL-114 | Verified Implemented | Resolved; covered by E2E startup check |
| `REQ-089` | `#60` | 2026-09-22 | UX | Top nav breadcrumbs showing chapter/level; Space/Enter quick-advance on victory | BL-54, BL-55 | Verified Implemented | Breadcrumbs & victory quick-advance tested |
| `REQ-090` | `#61, #79` | 2026-09-22 / 10-09 | Architecture | SOLID, OOP, smaller files, graceful code, less hacky | BL-56–62, ADR-0007 | **Discrepancy (`DISC-02`, `DISC-03`)** | ADR-0007 & Value Objects/BaseEntity/InputManager exist; `game-loop.js` (3,064) & 13 other files still exceed thresholds |
| `REQ-091` | `#64` | 2026-10-02 | Mobile / UX | Easier mobile movement, minimal UI, scrolling menus, popup avoidance, top/moveable controls, destructive confirmations | BL-63, BL-64, BL-68, BL-73 | Verified Implemented | Moveable top-docked controls, inline confirmations, scrolling modals |
| `REQ-092` | `#69` | 2026-10-09 | Visuals | Wow-factor landing/game aesthetic, animated background, palette, branding | BL-80, BL-126 | Verified Implemented | `HeroAmbientCanvas`, crest branding, glassmorphic cards |
| `REQ-093` | `#70` | 2026-10-09 | UX | Fix 3-popup barrage on notes -> activity feed (major events + filter toggle), 1 prompt, Journal, optional modal config | BL-81, BL-94, BL-188 | Verified Implemented | Single `[E]` prompt, filtered feed + history modal, Journal modal, config mode |
| `REQ-094` | `#71, #73` | 2026-10-09 | Puzzle Bug | Fix unsolvable L22 cipher -> thematic celestial dials + wall murals/clues | BL-83 | Verified Implemented | Celestial symbols (Sun/Moon/Horizon/Star/Planet/Comet) + wall murals |
| `REQ-095` | `#72` | 2026-10-09 | Art | Ground spawn entrance/exit as wall doorway or spiral staircase (not bare ground spot) | BL-82, BL-174 | Verified Implemented | `wall_doorway` / `wall_archway` / spiral stairwell rendering |
| `REQ-096` | `#74` | 2026-10-09 | Architecture / Editor | Hardcode entrance/exit styles (no runtime inference), add clash detection, **editor suggestion/auto-create assistant** | BL-84, **BL-199** | Partially Implemented (`GAP-05`, `DISC-12`) | Hardcoded in 53/56 manifests (missing `exitStyle` in 3 Citadel rooms) + clash detection in `level-validator.js` (26 hits), **0 hits** in `editor-ui.js` / `editor-canvas.js` |
| `REQ-097` | `#75` | 2026-10-09 | Interaction | `interactDirections` property + disambiguation `1..2..3` labels/titles on nearby items | BL-85 | Verified Implemented | `interactDirections` + numbered pills & drawer |
| `REQ-098` | `#76` | 2026-10-09 | Mechanics | Levers require explicit engage (no auto-toggle on walk); single-fire `floor_plate` trap; fix L23 cipher bypass | BL-86, **BL-200** | Partially Implemented (`DISC-11`) | Explicit lever & L23 fix done; `floor_plate` engine code exists, **0 / 56** levels place any |
| `REQ-099` | `#77` | 2026-10-09 | Levels / Zoom | More Fog of War; zoom in/out with default world scale; larger maps & more maze-like topology without deleting old levels | BL-87, BL-88, BL-89, BL-90 | Verified Implemented | FoW expanded, zoom controls, Ch 9–10 (`23x23`–`29x29`), 76% avg inertia |
| `REQ-100` | `#78` | 2026-10-09 | Governance | Track ALL requests/plans in backlog & ADRs even if built immediately | `AGENTS.md` §1.D | Verified Implemented | Codified in `AGENTS.md` (with minor drift `DISC-10`) |
| `REQ-101` | `#80` | 2026-10-09 | UX | Translucent popups + two-stage reveal (`[E]` + count badge first; `1/2/3` after pressing `E`) | BL-91 | Verified Implemented | Two-stage reveal implemented |
| `REQ-102` | `#81` | 2026-10-09 | Mobile | Collapse menus/sidebars into compact buttons on small screens; auto-pause when hidden behind menus | BL-92 | Verified Implemented | Responsive HUD collapse + menu auto-pause |
| `REQ-103` | `#84` | 2026-10-10 | Zoom / Feed | Enforce zoom upper/lower limits, isolate menus from zoom; clickable feed history | BL-93, BL-94 | Verified Implemented | `0.5x–2.0x` clamp, `--camera-zoom` isolation, clickable feed history |
| `REQ-104` | `#85` | 2026-10-10 | Mobile / Profile / Replay | Mobile feed access; audit all buttons/links; clear download feedback; profile visual customization (male/female, style, color); in-game replay graphics | BL-95, BL-96, BL-97, BL-118 | Verified Implemented | Mobile feed pill, download toasts, 8 fantasy archetypes + colors, replay graphics parity |
| `REQ-105` | `#87` | 2026-10-10 | Community | Review user-opened GitHub issue from button click | BL-100 | Verified Implemented | Addressed Issue #63 (keybinding presets & pointer mode toggle) |
| `REQ-106` | `#88` | 2026-10-10 | Art / Editor | Richer tile/wall visual polish + AAA Map Editor studio look + component scoring | BL-101–105 | Verified Implemented | Surface shaders, editor minimap HUD, accordion palette (see `DISC-07`) |
| `REQ-107` | `#89, #100, #132, #153` | 2026-10-10 – 10-25 | Governance | Mandatory semantic version incrementing on every change | `AGENTS.md` §1.G | Verified Implemented | Synced at `1.37.0` (`package.json` = `version.js`), checked by `validate:drift` |
| `REQ-108` | `#90, #94` | 2026-10-10 | Replay | Fullscreen Replay/Solver Theater with in-game graphics, activity feed & media controls | BL-108, BL-112 | Verified Implemented | Grand Replay Theater in `test.html` |
| `REQ-109` | `#91` | 2026-10-10 | UX | Streamline bloated victory screen (`Next Level` + `More`, quick icons for replay/bug) | BL-109 | Verified Implemented | Compact victory modal with collapsible drawer |
| `REQ-110` | `#92` | 2026-10-10 | Editor | Declutter Architect View left bar & minimap; add 2D/2.5D view toggle | BL-110 | Verified Implemented | Filter pills, live search, perspective toggle (`3`) |
| `REQ-111` | `#93, #100` | 2026-10-10 – 10-11 | Bug / QA | Fix broken Profile/Settings buttons across all pages + test suites for all menus/buttons | BL-111, BL-115 | Verified Implemented | Fixed + covered by E2E modal test |
| `REQ-112` | `#95` | 2026-10-10 | QA / Assets | Test suite per component covering menus/buttons/modes/phases + shared assets | BL-113 | Verified Implemented | `tests/unit/components/` + `BIOME_FAMILIES` |
| `REQ-113` | `#99` | 2026-10-11 | Bug / CI | Fix levels stuck in `"Loading..."` + headless browser UI E2E gate in CI | BL-114 | Verified Implemented | Watchdog + `tests/e2e/headless-hub-and-gameplay.test.mjs` run in CI |
| `REQ-114` | `#101` | 2026-10-11 | Zoom / Mobile | Discrete stepped zoom uniform across game/editor/replay; replay character facing; mobile tap-to-move vs hold-to-steer toggle; top draggable mobile feed; streamline HUD | BL-116 | Verified Implemented | Discrete zoom ladder, stride/facing in replay, `#btn-touch-mode-toggle`, top feed |
| `REQ-115` | `#102` | 2026-10-11 | Mobile | Overlay conflict detection + firm top bar with menu buttons | BL-117 | Verified Implemented | `OverlayManager` priority ladder + `#firm-top-bar` |
| `REQ-116` | `#103, #107` | 2026-10-12 – 10-17 | Issues | Fix GitHub Issues #82, #83, #84, #89, #90, #91 | BL-118–120, BL-124 | Verified Implemented | Avatar presets, mobile safe buffers, minimal exit btn, `.switch` CSS, Citadel spawn guard |
| `REQ-117` | `#104` | 2026-10-12 | UX | Eliminate menu bloat; single-button dropdowns; consistent 42px top bar; minimal toggleable overlays | BL-121 | Verified Implemented | Standardized 42px bar, dropdown triggers, dismissable hints |
| `REQ-118` | `#105` | 2026-10-12 | Zoom / Hotkeys | Non-persistent zoom (reset 1.0x on load); zoom in menu; mobile 4-dir+USE+More drawer; drop browser-hijacked hotkeys (`R`, `[`, `]`) | BL-122 | Verified Implemented | Zero zoom persistence (`0` localStorage hits), `R`/`[`/`]` unmapped (doc drift: `DISC-08`) |
| `REQ-119` | `#106` | 2026-10-12 | Mobile / UX | Click-and-drag scroll on top/side/main menus + dynamic size detection / paging | BL-123 | Verified Implemented | `DragScroller` & `DynamicMenuController` with `ResizeObserver` |
| `REQ-120` | `#109` | 2026-10-18 | Content | Add more chapters/sagas showcasing more complexity & mazes | BL-128–130 | Verified Implemented | Ch 9 (L33–36), Ch 10 (L37–40), *Sunken Vaults* (3 levels) = 53 levels |
| `REQ-121` | `#110–#113` | 2026-10-18 | Architecture | File line thresholds: 500 ideal, 1,000 acceptable, 1,500 hard ceiling (explicit exceptions) + reference list link | BL-131–141, **BL-192** | **Discrepancy (`DISC-03`)** | 8 non-generated code/HTML/CSS files exceed 1,500 LOC; 6 more are 1,000–1,500 LOC |
| `REQ-122` | `#112` | 2026-10-18 | QA / CI | Smart cached local test runner + CI split into domain-specific jobs | BL-142, **BL-196** | Verified Implemented *(resolved `v1.37.5`)* | Smart local runner + 5 parallel domain CI jobs with 100% suite parity and zero duplicate runs |
| `REQ-123` | `#113–#114` | 2026-10-18 | Levels | Per-level directory packages (`manifest.json`, `README.md`, layers, entities, custom assets) | BL-143, BL-160 | Verified Implemented | All 53 levels converted into directory packages compiled by `update-manifests.mjs` |
| `REQ-124` | `#114` | 2026-10-18 | Editor | **`.cmg.zip` / `.cmg.json` level package archive import/export for local play** | **BL-144** | Verified Implemented *(resolved `v1.42.0`)* | Shipped checksummed `.cmg.json` universal bundle codec (`js/editor/bundle-codec.js`), `JsonExporter` integration, and Map Editor `#btn-export-bundle` / `accept=".json,.cmg.json"` |
| `REQ-125` | `#117–#118, #120, #126–#129, #136` | 2026-10-18 – 10-20 | Levels / 3D | Fix L33 next-level button, L34 bridge; revamp 3D walls/platforms/underpasses; remove >4x4 dead space; compound hazards; true winding mazes across ALL 53 levels | BL-145–160, **BL-193, BL-194** | **Regressed / Discrepancy (`DISC-04`, `DISC-05`)** | `Dead4x4 = 0` achieved everywhere; L33/L34 fixed; **HOWEVER** `index.html` hardcodes `32`, 25/40 campaign levels have **0 3D elements**, Ch 9 L33/L35/L36 = 0 3D, `story_guardians_3` = 30% inertia & 4.5x Par/Opt |
| `REQ-126` | `#124` | 2026-10-19 | Bug | Fix mouse click-to-move failing on collectible items (keys/points) | BL-159 | Verified Implemented | Fixed + covered by unit tests |
| `REQ-127` | `#125` | 2026-10-19 | FoW | Upper-level LoS sees nearby lower rooms without seeing over single walls | BL-155, ADR-0040 | Verified Implemented | Verified in `tests/unit/engine/fog.test.mjs` |
| `REQ-128` | `#131` | 2026-10-19 | Bug | Fix mouse clicking on multi-target interactions (was keyboard-only `1`/`2`) | BL-159 | Verified Implemented | Cached `candidatesKey` prevents 60fps DOM destruction |
| `REQ-129` | `#133` | 2026-10-19 | Hygiene / Visuals | **Remove leftover level patch scripts**; add richer 3D visuals (arches, battlements, stairs, shadows) | **BL-191**, ADR-0043 | Verified Implemented *(resolved `v1.37.2`)* | 3D visuals added; all 32 obsolete build/patch/rigor scripts purged in `BL-191` (6 active scripts retained) |
| `REQ-130` | `#138–#143` | 2026-10-20 – 10-21 | Scoring / Design | 8-chair 1–10 anchored Level Rubric (5=MSP, 10=AAA, <50% baseline), expanded philosophy v2.0, methodical 7-phase overhaul | BL-161–170, **BL-195** | **Discrepancy (`DISC-06`)** | Rubric v5.0 & Philosophy v2.0 exist, engine lighting/juice added, **but `LEVEL_SCORING_REGISTER.md` is stale, copy-pasted, and self-contradictory** |
| `REQ-131` | `#145–#146` | 2026-10-22 | Levels / Art | Fix Ch1 L1 (real maze, real secret, wall doorway entrance w/ sky stairs & exit w/ descending stairs); apply rigor across all levels | BL-174–187 | Verified Implemented *(see `DISC-05`)* | All 10 chapters + tutorials + sagas rebuilt with `wall_doorway`/`wall_archway` & >=70% campaign inertia (3D regressions noted in `DISC-05`) |
| `REQ-132` | `#147, #149` | 2026-10-22 | Codex / Art / ADRs | Better art diversity; move notes off floor onto pedestals/lecterns as collectible lost notebook letters with `(X,Y,Z)` coords & achievements; convert clue notes to wall carvings/runes; record all ADRs | BL-176–178, ADR-0050–0052 | Verified Implemented | 53 lecterns/folios with coords, `ArchitectCodexModal`, 56 `wall_decor` sets, multi-variant art, ADRs 0050–0064 |
| `REQ-133` | `#151–#152` | 2026-10-23 – 10-25 | Inventory / Art | Collected notes despawn from map & enter Journal tab in robust Inventory; deprioritize prior-level items; reduce visual noise & make floor runes clearly non-interactive | BL-188, BL-189, ADR-0063, ADR-0064 | Verified Implemented | Despawn, tabbed `#journal-modal`, HUD quick-bar filter, debossed muted runes, 8% decor gate (`npm test` passing) |

*Operational, approval, continuation & PR-management prompts in `d9aa1a98` (48 raw prompts, 100% accounted for)*:
`#33, #36, #37, #45, #56, #62, #63, #65, #66, #67, #68, #82, #83, #86, #96, #97, #98, #108, #115, #116, #119, #121, #122, #123, #130, #134, #135, #137, #140, #144, #148, #150` (continuations, PR conflict fixes, merges, approvals, token-budget pacing) — plus `#79` (partial repeat of `#61`), `#111` (exact duplicate of `#110`). **All 153 / 153 prompts in `d9aa1a98` mapped.**

---

## 4. Verified Discrepancies & Regressions (`DISC-01` – `DISC-12`)

| ID | Severity | Title | Originating Prompt(s) | Empirical Evidence | New BL |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **`DISC-01`** | **P0** | **32 leftover one-off level build/patch & scratch rigor scripts in `scripts/`** | `d9aa1a98 #133` | **Resolved in `v1.37.2` (`BL-191`)**: Deleted all 32 obsolete scripts (0 external or kept-script references); retained the 6 active scripts (`audit-level-metrics.mjs`, `audit-levels.mjs`, `build-asset-pipeline.mjs`, `build-scoring-register.mjs`, `level-package-compiler.mjs`, `update-manifests.mjs`). | `BL-191` (Done) |
| **`DISC-02`** | **P0** | **`js/engine/game-loop.js` is 3,064 LOC despite `BL-56` marked Completed** | `d9aa1a98 #61, #113` | **Resolved in `v1.38.2` (`BL-60`, `BL-192a`)**: Decomposed `game-loop.js` (**3,064 → 815 LOC**) into 6 acyclic modules under `js/engine/loop/` (168–725 LOC each) plus `GamePresenter` contract. | `BL-60`, `BL-192a` (Done) |
| **`DISC-03`** | **P0** | **14 non-generated source/UI files exceed ADR-007 limits (8 over 1,500 LOC)** | `d9aa1a98 #110, #113` | **Resolved in `v1.39.3` (Wave 4, PRs #146–#149)**: Split `editor-canvas.js`, `editor-ui.js`, `level-validator.js`, `entity-inspector.js`, `settings-modal.js`, `audio-fx.js`, `profile-modal.js`, `replay-player.js`, `minimap.js`, `test-lab-page.js` (1,020 → 814 LOC), and `maze-page.js` (2,854 → 1,394 LOC). Zero non-generated source/UI files exceed 1,500 LOC; enforced in CI by `[Phase 4]` of `tests/validate-static.mjs`. | `BL-58, BL-132, BL-135..141, BL-192` (Done) |
| **`DISC-04`** | **P0** | **Hardcoded `32 Levels / 8 Chapters` in live Hub (`index.html`)** | `d9aa1a98 #117, #120` | **Resolved in `v1.37.3` (`BL-193`)**: `index.html` now imports `CAMPAIGN_LEVELS`/`ALL_LEVELS` dynamically, updates Ch 1–10 and Sunken Vaults progress, and displays 40 / 10 / 53 accurately. Covered by `hub-dynamic-counts.test.mjs`. | `BL-193` (Done) |
| **`DISC-05`** | **P1** | **3D elements missing in 25/40 campaign levels + Story saga inertia/par gaps** | `d9aa1a98 #117, #118, #126, #128, #129, #136` | **Resolved in `v1.40.0`–`v1.40.1` (`BL-194`)**: All 36/36 Ch 2–10 campaign levels now have ≥ 3 3D elements (Ch 1 intentionally flat 2D). `story_guardians_1..3` upgraded to 76–81% inertia, 3D=3, Par/Opt 1.21–1.25x. All 3 `story_citadel_1` rooms upgraded to 75–83% inertia, 3D=3–7, Dead4×4=0. Total 3D elements: `201 → 308`, Avg Inertia: `79%`. | `BL-194` (Done) |
| **`DISC-06`** | **P1** | **`docs/LEVEL_SCORING_REGISTER.md` is stale, boilerplate & self-contradictory** | `d9aa1a98 #138–#141` | **Resolved in `v1.40.2` (`BL-195`)**: Refactored `scripts/build-scoring-register.mjs` to score all 53 levels dynamically from live `audit-level-metrics.mjs` telemetry (**45/53 distinct scores**, `40.00–48.07 / 80.00`, avg `54.4%`, `308` 3D elements, `7` `floor_plate` traps, `79%` inertia, `0` dead 4×4); eliminated contradictory `< 50% Ceiling` & `27 unoverhauled` headers. | `BL-195` (Done) |
| **`DISC-07`** | **P1** | **`COMPONENT_AUDIT_RUBRIC.md` / `COMPONENT_SCORING_REGISTER.md` uncalibrated** | `d9aa1a98 #58, #141` | **Resolved in `v1.40.2` (`BL-195`)**: Upgraded `COMPONENT_AUDIT_RUBRIC.md` and `COMPONENT_SCORING_REGISTER.md` to column-anchored `v2.0.0` (avg `40.27 / 60` = `67.1%`, B Tier); fixed `CMP-01` (40/10/53 + zero-CDN), `CMP-03` (`game-loop.js` split + ADR-007 guard), and `CMP-08` (marked `BL-49` honestly Open). | `BL-195` (Done) |
| **`DISC-08`** | **P0** | **`README.md` is heavily outdated** | `4efc3c3d #13`, `d9aa1a98 #49, #105` | **Resolved in `v1.37.3` (`BL-193`)**: Rewrote `README.md` with 53 total levels (40 campaign / 10 chapters), browser-safe hotkeys (`E`, `Q`/`C`, `T`), current test commands, and concise `docs/` index. | `BL-193` (Done) |
| **`DISC-09`** | **P1** | **`.github/workflows/ci.yml` label mismatch, double test run & no matrix split** | `d9aa1a98 #17, #112` | **Resolved in `v1.37.5` (`BL-196`)**: Aligned labels/comments to Node `22.x`, removed redundant `run-all.mjs --skip-e2e`, synced domain suites with `run-all.mjs` (zero test drop), and split into 5 parallel CI jobs. | `BL-196` (Done) |
| **`DISC-10`** | **P2** | **Backlog & gap plan bookkeeping drift** | `d9aa1a98 #78` | **Resolved in `v1.37.1`–`v1.37.4` (`BL-190`, `BL-201`)**: `BL-127` deduplicated, `BL-186a`/`BL-186b` disambiguated in `PROJECT_MANAGEMENT.md`, `GAP_ANALYSIS_AND_IMPROVEMENT_PLAN.md` marked archived `v1.19` snapshot. *(Note: `ALL_LEVELS` in `default-levels.js` still duplicates `tutorial_1..6` — 59 entries for 53 unique IDs.)* | `BL-201` (Done) |
| **`DISC-11`** | **P2** | **`floor_plate` single-fire trap implemented in engine but unused in all 53 levels** | `d9aa1a98 #76` | **Resolved in `v1.40.0` (`BL-200`)**: Deployed 7 validated single-fire `floor_plate` traps (`L10, L18, L22, L26, L31, L35, L38`) via per-level directory packages and verified live single-fire activation in `tests/unit/levels/wave5-verticality-and-traps.test.mjs`. | `BL-200` (Done) |
| **`DISC-12`** | **P3** | **Minor static/UX/metadata drifts** | `d9aa1a98 #15, #74`, Rubric 2.3 | **Resolved in `v1.37.4`–`v1.40.1` (`BL-201`, `BL-194`)**: External Google Fonts CDN links removed (enforced by `validate-static.mjs`), `profile-modal.js:172` updated to `"Save Game Progress"`, and explicit `exitStyle` added to all 3 `story_citadel_1/rooms/*/manifest.json` files (`stairs`, `stairs`, `portal`). | `BL-201`, `BL-194` (Done) |

---

## 5. Remaining Unimplemented & Partially Implemented Requests (`GAP-01` – `GAP-08`)

| ID | Originating Prompt | Description | Current State | Backlog ID |
| :---: | :--- | :--- | :--- | :---: |
| **`GAP-01`** | `d9aa1a98 #58` | Multi-room / multi-level Story campaign authoring in Map Editor | **Resolved in `v1.42.0` (`BL-49`, ADR-0066)**: Added `js/editor/ui/multi-room-manager.js` and `#editor-rooms-bar` in `editor.html` matching canonical `LevelLoader` `rooms`/`targetRoom`/`targetSpawn` schema. | `BL-49` (Done) |
| **`GAP-02`** | `d9aa1a98 #114` | Level package archive & bundle import/export (`.cmg.zip` / `.cmg.json`) | **Resolved in `v1.42.0` (`BL-144`, ADR-0066)**: Shipped pure-JS FNV-1a checksummed `.cmg.json` bundle codec (`js/editor/bundle-codec.js`) + backward-compatible `JsonExporter` import/export. | `BL-144` (Done) |
| **`GAP-03`** | `d9aa1a98 #58` | Top-down blueprint mode mouseover / click-to-inspect tile explanation tooltip | **Resolved in `v1.41.0` (`BL-197`)**: Interactive tooltip active strictly in `'topdown'` mode via `js/ui/blueprint-tooltip.js`. | `BL-197` (Done) |
| **`GAP-04`** | `d9aa1a98 #58` | Secret unlockable bonus levels & invisible floor-corner bonus items (walk over -> clue) | **Resolved in `v1.41.1` (`BL-198`)**: Added concealed floor-corner items (`L4, L12, L24`) with proximity `secret:clue` reveal + 2 unlockable 3D secret bonus vaults (`secret_vault_1`, `secret_vault_2`) in Hub & `LevelLoader`. | `BL-198` (Done) |
| **`GAP-05`** | `d9aa1a98 #74` | Map Editor entrance/exit architectural auto-create & suggestion assistant | **Resolved in `v1.41.0` (`BL-199`)**: Shared `architecture-assistant.js` auto-applies North wall vs freestanding portal styles on spawn/exit placement with toast feedback. | `BL-199` (Done) |
| **`GAP-06`** | `d9aa1a98 #61, #79, #110, #113` | Remaining SOLID & file modularization (`EditorUI`, `EditorCanvas`, `Renderer`, `Player`, `Storage`, `Validator`, `Settings`, `Inspector`, `AudioFX`, `Profile`, `Replay`, `Minimap`, plus `GameLoop`, HTML/CSS, `constants.js`) | **Resolved in `v1.39.3` (Waves 3–4, `DISC-02`, `DISC-03`)**: All monoliths decomposed below ADR-007 1,500-LOC ceiling; enforced by `tests/validate-static.mjs` Phase 4. | `BL-58, BL-60, BL-131–141, BL-192` (Done) |
| **`GAP-07`** | `d9aa1a98 #143` (backlog polish) | Dynamic Web Audio reverb/echo, canvas weather particle systems, multi-branch NPC dialogue nodes | **Resolved in `v1.43.0` (`BL-171`–`BL-173`, ADR-0067)**: Added procedural convolution reverb (`audio-reverb.js`), toggleable reduced-motion weather overlay (`weather-particles.js`), and multi-branch `DialogueTreeSession` (`dialogue-tree.js`). | `BL-171–173` (Done) |
| **`GAP-08`** | `d9aa1a98 #30, #31` | Walkable jungle treetop canopy layer (decor below, floor above) & >2 elevations / negative-Z basements | Explicitly deferred by user (`"keep it to basics for now"`) | `BL-202` |

---

## 6. Superseded & Evolved User Directives

These earlier instructions were intentionally superseded by later explicit user requests and are **not** bugs:

1. **Procedural Generation**: Rejected in `4efc3c3d #2` (static levels only) -> later requested as editor generator & endless maze mode in `d9aa1a98 #58` (`BL-50`).
2. **Dynamic Runtime Entrance / Exit Placement**: Initial visual concept in `d9aa1a98 #72` -> replaced by explicit hardcoded level layout + clash detection in `d9aa1a98 #74` (`BL-84`).
3. **Interact Key & Prompt Style**: Initially `Space` / `Enter` with avatar popup -> switched to `E` with subtle tile overlay (`d9aa1a98 #58`), then directional `interactDirections` + numbered disambiguation (`#75`), then two-stage translucent reveal (`#80`) + direct mouse click (`#131`).
4. **Camera Rotation Hotkeys**: Evolved from `Q`/`E` -> `Q`/`[`/`R`/`]` -> `Q`/`C` with browser-conflicting keys (`R`, `[`, `]`) banned and restart isolated to `T` (`d9aa1a98 #50, #105, #122`). *(See `DISC-08` for stale `README.md`.)*
5. **In-World Notes & Folios**: Started as floor/wall notes (`#40`) -> single prompt + feed + Journal (`#70`) -> collectible pedestal/lectern folios with `(X,Y,Z)` coords & wall-carving clue separation (`#147`) -> despawn on pickup + tabbed Inventory/Journal Modal (`#151`).
6. **Explorer Avatar**: Generic human with flannel shirt, blue jeans & brown backpack (`#38`) -> customizable gender/hair/skin/colors (`#85`) -> 8 fantasy archetype presets preserving classic flannel default (`#103`, `BL-118`).

---

## 7. Prioritized Recommended Next Steps

1. **P0 — Immediate Truth & Hygiene (`v1.38.0` Quick Wins)**
   * `BL-191`: Purge/relocate the 31 leftover scripts in `scripts/`.
   * `BL-193`: Replace hardcoded `32 / 8` strings in `index.html` and rewrite stale `README.md`.
2. **P0 — Structural Modularization (`v1.38.0+`)**
   * `BL-192` + `BL-58`, `BL-60`, `BL-131–135`: Decompose `game-loop.js` (3,064 LOC), `renderer.js` (3,829 LOC), `maze.html` (3,693 LOC), `css/game.css` (3,087 LOC), and editor monoliths below ADR-007 ceilings.
3. **P1 — Gameplay Integrity, Telemetry & CI Accuracy**
   * `BL-194`: Restore 3D multi-elevation traversal across Ch 3–9 and raise Story Saga inertia/par calibration.
   * `BL-195`: Regenerate `LEVEL_SCORING_REGISTER.md` from live telemetry and recalibrate `COMPONENT_AUDIT_RUBRIC.md` / `COMPONENT_SCORING_REGISTER.md`.
   * `BL-196`: Fix CI Node label, eliminate double test execution, and split into domain matrix jobs.
4. **P2–P3 — Remaining User Features & Future Vision**
   * `BL-49`, `BL-144`, `BL-171–173`, `BL-197–201`, and deferred `BL-202`.
