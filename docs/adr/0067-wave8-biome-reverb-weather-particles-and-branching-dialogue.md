# ADR-0067: Wave 8 Polish — Biome Reverb Acoustics, Toggleable Weather Particles & Branching Dialogue

* **Status**: Accepted
* **Date**: 2026-12-26
* **Backlog Tickets**: `BL-171`, `BL-172`, `BL-173` (`GAP-07`)

## Context

With all core functional gaps (`GAP-01`–`GAP-06`) resolved through `v1.42.0`, the final planned polish wave (`GAP-07`) addressed three atmospheric and narrative upgrades:

1. **Dynamic Biome Reverberation (`BL-171`)**: Procedural ambience drones played dry with no acoustic differentiation between gothic stone vaults, cathedrals, and snow-muffled ramparts.
2. **Atmospheric Weather Particles (`BL-172`)**: Players lacked subtle biome weather motes (snow, embers, spores, dust) respecting visual clarity and motion sensitivity.
3. **Multi-Branch NPC / Lectern Dialogue (`BL-173`)**: Inspection modals and lore cards only rendered static linear text.

## Decision

* **Procedural Convolution Reverb (`js/ui/audio/audio-reverb.js`)**: Synthesizes deterministic stereo exponentially decaying noise impulse responses in memory via `AudioContext.createBuffer` and `createConvolver` (zero external audio files). Profiles span `dungeon` (1.8s / 0.24 wet), `temple` (2.3s / 0.30 wet), `glacial` (0.45s / 0.08 wet), `jungle` (0.9s / 0.14 wet), and `magma` (1.5s / 0.20 wet). Degrades transparently in headless/mocked AudioContexts.
* **Weather Particle System (`js/engine/render/weather-particles.js`)**: Lightweight Canvas 2D overlay strictly capped at `<= 28` particles and alpha `<= 0.38` to uphold ADR-0064 visual-noise restraint. Automatically suppressed in `'topdown'` blueprint view and when `prefers-reduced-motion: reduce` is active. Exposed as `#setting-weather-particles` in Settings Display tab (`weather:toggled` event).
* **Branching Dialogue Runtime (`js/ui/dialogue-tree.js`)**: Pure `DialogueTreeSession` supporting optional `dialogueNodes[]` or flat `choices[]` on signpost/lectern/decor payloads while keeping existing linear `{ text, response }` entries 100% unchanged. Wired into `openInspectModal` and `openLoreCard` inside `js/pages/maze/maze-modals.js`.

## Consequences

* Zero runtime dependencies and zero external audio/media assets; remains 100% pure static on GitHub Pages.
* All 7 actionable gaps (`GAP-01`–`GAP-07`) and all 12 discrepancies (`DISC-01`–`DISC-12`) from `docs/USER_PROMPT_LEDGER.md` are now closed.
* `BL-202` (`GAP-08`: walkable jungle treetop canopies & negative-Z basements) remains explicitly deferred to `v2.0.0` per user instruction.
