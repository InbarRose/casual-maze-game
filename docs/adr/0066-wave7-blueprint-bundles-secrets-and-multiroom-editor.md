# ADR-0066: Wave 7 Features — Blueprint Tooltips, Secret Vaults, `.cmg.json` Bundles & Multi-Room Authoring

* **Status**: Accepted
* **Date**: 2026-12-26
* **Backlog Tickets**: `BL-197`, `BL-199`, `BL-198`, `BL-144`, `BL-49` (`GAP-01`–`GAP-05`)

## Context

Following completion of the modularization (`v1.39.3`), 3D verticality & trap deployment (`v1.40.1`), and live-telemetry scoring calibration (`v1.40.2`), five core functional user requests remained open across gameplay discovery and Map Editor authoring:

1. **Top-Down Blueprint Inspection (`BL-197`, `GAP-03`)**: Players lacked an interactive tile explanation tooltip strictly inside `'topdown'` blueprint perspective.
2. **Editor Portal Architecture Assistant (`BL-199`, `GAP-05`)**: Spawn/exit clash detection existed in `level-validator.js`, but placing spawn/exit tiles in the editor did not auto-suggest North wall vs freestanding portal styles.
3. **Concealed Bonus Items & Unlockable Secret Vaults (`BL-198`, `GAP-04`)**: Needed hidden floor-corner relics that reveal via proximity clue and unlock bonus 3D chambers on the Hub.
4. **Universal Level Bundles (`BL-144`, `GAP-02`)**: Creators needed a self-contained, integrity-checked export/import format compatible with zero-backend static hosting.
5. **Multi-Room Story Authoring (`BL-49`, `GAP-01`)**: `LevelLoader` and `GameLoop` already supported canonical `rooms` maps and `targetRoom`/`targetSpawn` links, but the Map Editor only exposed single-room editing.

## Decision

* **Blueprint Tooltip (`v1.41.0`)**: Shipped `js/ui/blueprint-tooltip.js`, gated strictly to `'topdown'` mode, masking unrevealed secret walls and concealing unrevealed bonus items so secrets are never leaked.
* **Portal Architecture Assistant (`v1.41.0`)**: Extracted shared `js/editor/inspector/architecture-assistant.js` reused by both the inspector form controls and canvas placement tools.
* **Concealed Items & Secret Vaults (`v1.41.1`)**: Added `concealed`/`revealed`/`clueText` fields on collectibles with proximity reveal (`Manhattan <= 1`) emitting `secret:clue`, placed 3 concealed corner relics (`L4`, `L12`, `L24`), and added 2 unlockable 3D bonus vaults (`secret_vault_1`, `secret_vault_2`).
* **`.cmg.json` Universal Bundle Codec (`v1.42.0`)**: Created `js/editor/bundle-codec.js` using a pure-JS deterministic 64-bit FNV-1a checksum (`format: 'cmg.level.bundle'`). Flat legacy `.json` imports remain fully backward compatible through `JsonExporter`. Chose `.cmg.json` first over `.cmg.zip` to preserve zero runtime dependencies and instant browser readability.
* **Multi-Room Story Manager (`v1.42.0`)**: Added `js/editor/ui/multi-room-manager.js` with pure canonical helpers (`ensureRooms`, `snapshotActiveRoom`, `addRoom`, `switchRoom`, `renameRoom`, `deleteRoom`, `linkRooms`) plus a compact sidebar `#editor-rooms-bar` writing directly into the existing `LevelLoader` schema.

## Consequences

* Zero new runtime dependencies; 100% pure static GitHub Pages compatible.
* All non-generated files remain well below the ADR-007 1,500-LOC ceiling enforced by `tests/validate-static.mjs` Phase 4.
* All five functional Wave 7 gaps (`GAP-01`–`GAP-05`) are closed; only Wave 8 atmospheric/narrative polish (`BL-171`–`BL-173`) and explicitly deferred `BL-202` (`v2.0.0`) remain.
