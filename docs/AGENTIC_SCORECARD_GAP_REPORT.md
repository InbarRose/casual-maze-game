# Agentic Scorecard Upstream Gap Report — Feedback from `casual-maze-game`

* **Prepared For**: [`agent-habits/agentic-scorecard`](https://github.com/agent-habits/agentic-scorecard) maintainers & rubric curators
* **Source Repository**: `casual-maze-game` (`v1.44.0`, pure static HTML5/CSS3/ES6/Canvas 2D game, 53 levels, 160 test files, 160 SHA-256 SVGs)
* **Date**: 2026-12-27
* **Status**: **Upstream notified** (2026-12-27) — see §1 post-remediation `v1.45.0` scan row below.
* **Governing Migration ADR**: [`docs/adr/0068-official-agentic-scorecard-migration.md`](adr/0068-official-agentic-scorecard-migration.md)
* **Config File**: [`agentic-scorecard.config.json`](../agentic-scorecard.config.json)

---

## 1. Empirical Migration Summary (Before vs. After `agentic-scorecard.config.json`)

Both scans were executed read-only with the official Python engine (`python -m agentic_scorecard --static-only --no-ops-live`) against `casual-maze-game` with **zero application code edits** (Habit I).

| Metric | Baseline (No Config) | Post-Config (`agentic-scorecard.config.json`) | Delta |
| :--- | :---: | :---: | :---: |
| **`lite` Tier (9 criteria)** | `5.77 / 10.00` (3 gate failures) | **`6.80 / 10.00`** (0 gate failures) | **`+1.03`** |
| **`standard` Tier (46 criteria)** | `5.72 / 10.00` (5 gate failures) | **`6.03 / 10.00`** (1 gate failure) | **`+0.31`** |
| **`comprehensive` Tier** | `5.67 / 10.00` (5 failed, 103) | `5.86 / 10.00` (1 failed, 103) | **`+0.19`** (`v1.45.0`: **`5.91 / 10.00`**, 109 criteria / 14 disciplines) |
| **Discovered / Declared Components** | 26 (2 uncategorized, 26 auto-tagged) | 32 (0 uncat, 0 auto-tag) | **`v1.45.0`: 32**, avg **`8.37 / 10.00`**, anomalies **`1`** (`assets` only) |
| **Oversized Source Files (`> hardCeilingLines`)** | 14 (13 compiled bundles + `maze-page.js`) | 0 (max `1,393` LOC) | **`v1.45.0`: 0** (max repo-wide `js/engine/renderer.js` at **`945` LOC**) |
| **Only Remaining Failing Gatekeeper** | 5 gatekeepers | `rel.obs.actionable-diagnostics` (`5.27 < 6.44`) | `probes_generic.py:134` hardcodes `backend/app/errors.py` (ignores `js/core/diagnostics.js`) |

---

## 2. Criterion-by-Criterion Crosswalk Matrix

### 2A. Legacy Component Audit Rubric (`v2.0.0`, 18 Criteria) vs. Official Agentic Scorecard

| Legacy ID & Criterion | Official Agentic Scorecard Mapping | Status | Gap ID(s) |
| :--- | :--- | :---: | :---: |
| **1.1 Kinetic Response** | `game.feel.tactile-juice-and-audio-feedback`, `art.motion.animation-clarity-and-reduced-motion` | **Partial** | `ASC-GAP-11` |
| **1.2 Acoustic Feedback** | `art.audio.procedural-soundscape-hygiene`, `music.dsp.realtime-audio-safety-and-latency` | **Partial** | `ASC-GAP-11` |
| **1.3 Charm & Polish** | *(no dedicated humor, charm, or artistic personality criterion)* | **Missing** | `ASC-GAP-06` |
| **2.1 Static Purity (Zero-CDN / Zero-Backend)** | `eng.schemas.zero-dependency-purity` *(checks npm deps, not HTML/CSS CDN `<link>`s)* | **Partial** | `ASC-GAP-08` |
| **2.2 Architecture & LOC** | `eng.solid.srp.file-cohesion`, `eng.ddd.modularity-and-layering` *(Python AST only for cycles)* | **Partial** | `ASC-GAP-13` |
| **2.3 Drift & Offline** | `qual.drift.version-and-artifact-sync`, `mobile.resil.offline-first-and-graceful-sync` | **Covered** | `ASC-GAP-11` |
| **3.1 Visual Harmony** | `art.aesth.visual-and-acoustic-harmony`, `art.aesth.typography-and-color-contrast` | **Partial** | `ASC-GAP-10` |
| **3.2 Cognitive Load** | `ux.ia.progressive-disclosure-and-evidence-clarity` *(no visual-noise / signifier cap)* | **Partial** | `ASC-GAP-10` |
| **3.3 Multi-Device Parity** | `mobile.ux.responsive-touch-and-hig-parity` *(no overlay mutual-exclusion check)* | **Partial** | `ASC-GAP-09` |
| **4.1 Systemic Rigor** | `qual.testing.suite-completeness`, `game.level.kishotenketsu-and-zero-bypass` | **Partial** | `ASC-GAP-11` |
| **4.2 Multi-Input Parity** | `game.feel.tactile-juice-and-audio-feedback` *(bundled; no hotkey/touch/gamepad check)* | **Partial** | `ASC-GAP-09` |
| **4.3 Emergent Synergy** | *(no mechanic-compounding or cross-system interaction criterion)* | **Missing** | `ASC-GAP-04` |
| **5.1 Save Resilience** | `rel.persist.backup-and-idempotent-recovery`, `game.save.deterministic-state-and-recovery` | **Covered** | — |
| **5.2 Prestige & Rewards** | *(no medals, par replay, cosmetics/wardrobe, or codex reward-loop criterion)* | **Missing** | `ASC-GAP-07` |
| **5.3 Retention Loop** | *(no multi-saga / unlockable secret / replay-theater retention criterion)* | **Missing** | `ASC-GAP-07` |
| **6.1 Accessibility** | `ux.a11y.wcag-semantics-and-contrast`, `art.motion.animation-clarity-and-reduced-motion` | **Covered** | — |
| **6.2 Documentation** | `cs.docs.troubleshooting-and-wiki-completeness`, `qual.drift.docs-and-link-integrity` | **Covered** | — |
| **6.3 Bug & Dev Ergonomics** | `ux.dx.cli-workflow-ergonomics`, `rel.obs.actionable-diagnostics` | **Covered** | `ASC-GAP-12` |

### 2B. Level Audit Rubric (`v5.0.0`, 24 Criteria) vs. Official Agentic Scorecard

| Level Chair / Criterion | Official Agentic Scorecard Mapping | Status | Gap ID(s) |
| :--- | :--- | :---: | :---: |
| **1.1 Corridor Inertia & Spatial Diversity** | *(no quantitative maze topology or `DeadSpace >= 4x4` criterion)* | **Missing** | `ASC-GAP-03` |
| **1.2 Spatial Anchors & Legibility** | `game.level.readability-and-navigation` *(qualitative only)* | **Partial** | `ASC-GAP-03` |
| **1.3 Transit Flow & Loopbacks** | *(no backtracking / loopback shortcut metric)* | **Missing** | `ASC-GAP-03` |
| **2.1 Multi-Elevation Viaducts & Underpasses** | *(no 3D multi-elevation traversal criterion)* | **Missing** | `ASC-GAP-03` |
| **2.2 Wall-Walk Ramparts & FoW Scouting** | *(no elevation reconnaissance / FoW overlook criterion)* | **Missing** | `ASC-GAP-03` |
| **2.3 Directional Ramps & Traversal Feel** | *(no ramp alignment / elevation interpolation criterion)* | **Missing** | `ASC-GAP-03` |
| **3.1 Thematic Palette Harmony** | `art.aesth.visual-and-acoustic-harmony` | **Partial** | `ASC-GAP-11` |
| **3.2 2.5D Depth, Shadows & Masonry** | `art.depth.lighting-and-shader-craft` | **Partial** | `ASC-GAP-11` |
| **3.3 Dynamic Surface Shaders & Lighting** | `art.depth.lighting-and-shader-craft` *(no functional-vs-decor noise cap)* | **Partial** | `ASC-GAP-10`, `ASC-GAP-11` |
| **4.1 Diegetic Antiquity & Purpose** | `writ.world.diegetic-lore-and-consistency` | **Partial** | `ASC-GAP-11` |
| **4.2 Environmental Clues & Telegraphing** | `game.level.readability-and-navigation` *(no secret-wall / clue separation rule)* | **Partial** | `ASC-GAP-04`, `ASC-GAP-10` |
| **4.3 Sanctum Framing & Portal Grounding** | *(no architectural entrance/exit grounding criterion)* | **Missing** | `ASC-GAP-03` |
| **5.1 Kishōtenketsu Novelty** | `game.level.kishotenketsu-and-zero-bypass` *(bundled; no per-level audit)* | **Partial** | `ASC-GAP-02` |
| **5.2 Spatial Subversion** | *(no mechanical twist / subversion criterion)* | **Missing** | `ASC-GAP-04` |
| **5.3 Cognitive "Aha!" Moment** | *(no deduction vs. linear fetch-chore criterion)* | **Missing** | `ASC-GAP-04` |
| **6.1 Tactile Feel & Juice** | `game.feel.tactile-juice-and-audio-feedback` | **Partial** | `ASC-GAP-11` |
| **6.2 Wry Architect Notes & Humor** | *(no personality / humor writing criterion)* | **Missing** | `ASC-GAP-06` |
| **6.3 Playful Secrets & Concealed Items** | *(no secret-alcove / bonus-vault discovery criterion)* | **Missing** | `ASC-GAP-04` |
| **7.1 Hazard Rhythm** | *(no timed hazard / trap cadence criterion)* | **Missing** | `ASC-GAP-05` |
| **7.2 Sentinel Evasion** | *(no patroller / stealth evasion criterion)* | **Missing** | `ASC-GAP-05` |
| **7.3 Fog Dread & Vulnerability** | *(no tension / sightline suspense criterion)* | **Missing** | `ASC-GAP-05` |
| **8.1 Zero-Bypass Gating Integrity** | `game.level.kishotenketsu-and-zero-bypass` | **Partial** | `ASC-GAP-02`, `ASC-GAP-11` |
| **8.2 Entity Economy & Non-Linear Logic** | `game.sys.balance-and-agency` *(missing linear fetch-chore penalty)* | **Partial** | `ASC-GAP-04` |
| **8.3 Empirical Par Calibration** | `game.level.kishotenketsu-and-zero-bypass` *(no BFS optimal ratio probe)* | **Partial** | `ASC-GAP-11` |

---

## 3. Detailed Upstream Gap Specifications (`ASC-GAP-01` – `ASC-GAP-16`)

### `ASC-GAP-01` — `game-development` Discipline Advertised in Catalog but Missing from YAML Corpus (`P1`)
* **Evidence**: `docs/DISCIPLINE_AND_DOMAIN_CATALOG.md` §10 lists `game-development` (`gamedev.state-and-simulation`, `gamedev.level-and-world-editors`, `gamedev.multiplayer-and-table-sync`, `gamedev.asset-and-modding-pipeline`), but `rubrics/disciplines/` has no `game-development/` directory.
* **Impact**: Repositories with in-engine Map Editors, BFS auto-fixers, deterministic PRNG replay players, and compiled asset/level package pipelines have no official discipline covering those subsystems.
* **Recommendation**: Add `rubrics/disciplines/game-development/` with domains for deterministic simulation/PRNG replay, in-engine level authoring tools/validators, and compiled asset/bundle pipelines.

### `ASC-GAP-02` — No First-Class Per-Artifact / Content-Roster Scoring Model (`P1`)
* **Evidence**: `agentic-scorecard` scores repositories and directory `components[]`, not individual playable artifacts inside a content roster (e.g., 53 individual levels in `levels/`).
* **Impact**: `casual-maze-game` must retain [`docs/LEVEL_SCORING_REGISTER.md`](LEVEL_SCORING_REGISTER.md) as a separate companion register rather than unifying all scoring inside Agentic Scorecard's SQLite ledger and HTML report.
* **Recommendation**: Support an optional `artifacts[]` or `contentRoster` section in `agentic-scorecard.config.json` (pointing to a JSON telemetry feed emitted by repo-native scripts like `audit-level-metrics.mjs`).

### `ASC-GAP-03` — Missing Quantitative Spatial Topology & 3D Multi-Elevation Criteria (`P2`)
* **Evidence**: `gameplay-mechanics` has only 6 criteria total; none evaluate corridor inertia, dead-space voids (`DeadSpace >= 4x4`), loopback circulation, multi-elevation viaducts/underpasses, wall-walk reconnaissance, or directional ramp alignment.
* **Recommendation**: Add `game.spatial.topology-and-flow` and `game.spatial.verticality-and-sightlines` criteria under `game.spatial-and-level-architecture`.

### `ASC-GAP-04` — Missing Novelty, Subversion, Fetch-Chore Anti-Pattern & Secret Discovery Criteria (`P2`)
* **Evidence**: Legacy `LEVEL_AUDIT_RUBRIC.md` penalizes linear key-fetch chores and rewards Kishōtenketsu subversion, mechanic compounding, and concealed bonus rooms/items; these are absent or conflated in `agentic-scorecard`.
* **Recommendation**: Add `game.design.emergent-synergy-and-deduction` (explicitly penalizing linear fetch chores) and `game.design.secrets-and-discovery`.

### `ASC-GAP-05` — Missing Tension, Suspense, Hazard Cadence & Stealth/Evasion Criteria (`P2`)
* **Evidence**: Zero criteria assess rhythmic timed hazards, single-fire traps (`floor_plate`), patroller/sentinel evasion, or fog-of-war vulnerability pacing.
* **Recommendation**: Add `game.balance.tension-and-hazard-rhythm` under `game.balance-and-feel`.

### `ASC-GAP-06` — Missing Humor, Charm & Artistic Personality Criteria (`P3`)
* **Evidence**: `narrative-writing` and `artistic-audiovisual` emphasize clarity, tokens, and typography, with no criterion rewarding distinctive comedic voice, wry environmental notes, or memorable visual charm.
* **Recommendation**: Add an optional criterion `writ.craft.voice-charm-and-personality` under `writ.clarity-and-narrative`.

### `ASC-GAP-07` — Missing Player Retention, Tiered Medals, Cosmetics & Codex Prestige Criteria (`P2`)
* **Evidence**: `game.progression-and-persistence` covers only onboarding curve and save recovery — omitting par-based Gold/Silver/Bronze medal replayability, unlockable secret vaults, avatar customization, and collectible lore codex loops.
* **Recommendation**: Add `game.prog.mastery-rewards-and-replayability` under `game.progression-and-persistence`.

### `ASC-GAP-08` — Missing Zero-CDN Pure-Static Offline Purity Probe (`P1`)
* **Evidence**: `eng.schemas.zero-dependency-purity` checks `package.json` runtime deps, but does not scan `*.html` or `*.css` for external CDN links (e.g., `fonts.googleapis.com`, `cdn.jsdelivr.net`, `unpkg.com`).
* **Impact**: A static web app with zero npm deps can pass `zero-dependency-purity` while still breaking offline or leaking traffic to third-party CDNs.
* **Recommendation**: Extend `eng.schemas.zero-dependency-purity` probe to scan HTML/CSS for external `<link href="http...">` / `<script src="http...">` runtime URLs.

### `ASC-GAP-09` — Missing Multi-Input Parity, Browser-Safe Hotkeys & Mobile Overlay Exclusion Checks (`P2`)
* **Evidence**: `mobile.ux.responsive-touch-and-hig-parity` does not verify keyboard + mouse pathfinding + touch + gamepad parity, browser-conflicting shortcut bans (`R`, `[`, `]`), or mobile floating-overlay mutual-exclusion coordinators.
* **Recommendation**: Add `ux.input.multi-input-and-hotkey-safety` under `user-experience` (or expand `game.feel.tactile-juice-and-audio-feedback`).

### `ASC-GAP-10` — Missing Visual Noise Restraint & Functional-vs-Decorative Signifier Demarcation (`P2`)
* **Evidence**: In puzzle games and dense UIs, bright decorative floor runes/sconces compete with interactive signifiers (`ADR-0064`). No criterion evaluates visual-noise ceilings or decorative-vs-interactive demarcation.
* **Recommendation**: Add `art.aesth.signifier-clarity-and-noise-restraint` under `artistic-audiovisual`.

### `ASC-GAP-11` — Extended Industry Probes Use Coarse File-Count Heuristics Instead of Native Telemetry Ingestion (`P1`)
* **Evidence**: `probes_extended.py:194-207` and `probes_industry.py:142-165` assign fixed bands (`7.0`–`8.4`) from file counts (`svgCount`, `mdCount`, `testFilesCount`, `audioCount`) instead of ingesting repo-native audit outputs (e.g. `audit-level-metrics.mjs`, `npm run validate:drift`, `npm test` assertions).
* **Recommendation**: Add a standardized `telemetryAdapters` config key allowing repos to feed JSON results from their own deterministic validators/solvers into specific criteria.

### `ASC-GAP-12` — Built-In External-Repo Probe Resolution Gaps (`P0`)
* **Evidence**: In our live post-config scan (`.repo-scoring/reports/casual-maze-game-feedback-report.md`), two built-in core criteria emitted bogus remediation items on an external repo:
  * `eng.org.repo-organization-and-hygiene` → `"Register custom probe hook 'probe:repo-organization'"`
  * `habits.h3.explicit-permission-boundaries` → `"Register custom probe hook 'probe:agent-habits-config-and-governance'"`
  * Additionally, `qual.drift.version-and-artifact-sync` emitted `"Add a single-command version/doc consistency script in .github/workflows/"` even though `.github/workflows/ci.yml` already runs `npm run validate:drift`.
* **Recommendation**: Ensure built-in Python probes handle all core criteria on external repos (not only `is_self_repo`) and recognize `validate:drift` / `drift` step names in GitHub Actions workflows.

### `ASC-GAP-13` — No ESM JavaScript/TypeScript AST Complexity or Import-Cycle Analysis (`P1`)
* **Evidence**: `qual.static.ast-complexity-and-cycles` (`probes_extended.py:32-36`) runs Python `ast` only. On `casual-maze-game` (`pythonFilesLinted: 0`, `jsFilesChecked: 306`), import cycles and function complexity are completely uninspected.
* **Recommendation**: Add a lightweight zero-dep regex/tokenizer ES-module `import` graph cycle detector + function length/complexity estimator for `.js`/`.mjs`/`.ts` repositories.

### `ASC-GAP-14` — Component Auto-Discovery & Auto-Tagging Blind Spots (`P2`)
* **Evidence**:
  * `components.py:131`: `wrapper_names = {"src", "python", "packages", "apps", "services"}` omits `"js"`, so `js/core`, `js/engine`, `js/entities`, `js/editor`, `js/ui`, `js/levels`, `js/stories` were not expanded automatically without explicit config.
  * `components.py:83-94`: auto-tag rules lack mappings for `css/` (`styles`), `editor/` (`editor-studio`), `entities/` (`core-engine`), and `stories/` (`worldbuilding-narrative`), causing 26 `UNTAGGED_COMPONENT` anomalies out of the box.
  * `repo_config.py:262`: auto-exclude suggestion adds `js/levels/**` for compiled level bundles, but misses `js/stories/**` (`storylines.js` 5,031 lines, `sunken-vaults.js` 2,032 lines).
* **Recommendation**: Add `"js"` to `wrapper_names`, add CSS/editor/stories tag rules, and detect compiled data files in `js/stories/` during `suggest_repo_config_and_integrations`.

### `ASC-GAP-15` — Static GitHub Pages Root-Layout Bias in `eng.org.repo-organization-and-hygiene` (`P2`)
* **Evidence**: Remediation text recommends `"Consolidate scattered root folders under src/, docs/, and tests/"` (`IMP-01`), which breaks pure-static GitHub Pages sites that serve `index.html`, `maze.html`, `editor.html`, `css/`, `js/`, `assets/`, and `levels/` directly from root with zero build step.
* **Recommendation**: Detect `CNAME` / root `index.html` static hosting archetype and exempt standard static web root directories from `src/` consolidation advice.

### `ASC-GAP-16` — Non-Code Component Score Penalty (`MATURITY_MISMATCH` on `assets` & `.github`) (`P1`)
* **Evidence**: Post-config, **2 of 2** remaining anomalies are false positives:
  * `.github` (`codeFileCount: 0`, `matchingTestsCount: 2`) → scored **`5.20 / 10.00`** (`MATURITY_MISMATCH`)
  * `assets` (`codeFileCount: 0`, `162` SHA-256 verified SVGs, `matchingTestsCount: 13`) → scored **`5.20 / 10.00`** (`MATURITY_MISMATCH`)
* **Recommendation**: Score `assets` / `infra-ci` / `config` components using manifest/hash integrity, schema validation, and matching test coverage rather than defaulting `codeFileCount == 0` directories to `5.20`.

---

## 4. Proposed Upstream YAML Criteria Snippets (Ready to Port)

```yaml
# Proposed Criterion 1 (ASC-GAP-08): Static Zero-CDN Offline Purity
id: eng.schemas.zero-cdn-offline-purity
title: "Zero-CDN Offline Purity for Static Web Assets"
weight: 1.0
tiers: [standard, comprehensive]
evidenceSource: internal-repo
slotAnchors:
  msp: Zero runtime npm server dependencies; minor optional external font links remain.
  benchmark: Zero external CDN script/font/stylesheet links in HTML/CSS; CI blocks external origins.
  aaa: Full offline PWA/Service Worker cache with verified zero external runtime requests.

# Proposed Criterion 2 (ASC-GAP-04): Non-Linear Puzzle Logic vs. Fetch Chores
id: game.design.emergent-synergy-and-deduction
title: "Non-Linear Puzzle Deduction, Subversion & Mechanic Compounding"
weight: 1.2
tiers: [comprehensive]
evidenceSource: internal-repo
slotAnchors:
  msp: Multiple entity types coexist reliably without deadlocks.
  benchmark: Challenges combine mechanics meaningfully with branching or deceptive forks rather than single-path key fetch chores.
  aaa: Seamless Kishotenketsu twist and emergent systemic discovery rivaling Portal 2 / The Witness.

# Proposed Criterion 3 (ASC-GAP-10): Signifier Clarity & Visual Noise Restraint
id: art.aesth.signifier-clarity-and-noise-restraint
title: "Functional Signifier Clarity & Decorative Noise Restraint"
weight: 1.0
tiers: [comprehensive]
evidenceSource: internal-repo
slotAnchors:
  msp: Interactive objects are distinguishable from walls and floors.
  benchmark: Low-contrast decorative accents are capped and visually separated from functional/interactive elements.
  aaa: Effortless glance readability with zero false affordances across all biomes and accessibility modes.
```

---

## 5. Prioritized Upstream Action Table

| Priority | Gap ID(s) | Recommended Upstream PR in `agent-habits/agentic-scorecard` |
| :---: | :---: | :--- |
| **P0** | `ASC-GAP-12` | Fix built-in external-repo probes (`probe:repo-organization`, `probe:agent-habits-config-and-governance`) & recognize `validate:drift` in CI |
| **P1** | `ASC-GAP-01` | Add `rubrics/disciplines/game-development/` matching `DISCIPLINE_AND_DOMAIN_CATALOG.md` |
| **P1** | `ASC-GAP-02`, `ASC-GAP-11` | Add `telemetryAdapters` / `contentRoster` ingestion so repos can supply native empirical JSON scores |
| **P1** | `ASC-GAP-08`, `ASC-GAP-13` | Add HTML/CSS zero-CDN probe & lightweight JS/ESM import-cycle / complexity analyzer |
| **P1** | `ASC-GAP-16` | Stop penalizing zero-code `assets` & `infra-ci` components to `5.20` when tests/manifests verify them |
| **P2** | `ASC-GAP-03..05`, `07`, `09`, `10` | Expand `gameplay-mechanics`, `artistic-audiovisual`, and `user-experience` criteria using §4 snippets |
| **P2** | `ASC-GAP-14`, `ASC-GAP-15` | Add `js` wrapper expansion, `css/editor/entities/stories` tags, and static GitHub Pages root-layout awareness |
| **P3** | `ASC-GAP-06` | Add optional narrative voice, charm, and artistic personality criterion |
