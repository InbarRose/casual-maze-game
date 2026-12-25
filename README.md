# Casual Maze Game

A top-down 2D / 2.5D puzzle maze and labyrinth engine built with Vanilla HTML5, CSS3, ES6+ native modules, and HTML5 Canvas 2D.

Hosted statically on GitHub Pages at [casual-maze-game.inbarrose.com](https://casual-maze-game.inbarrose.com) — **zero backend, zero runtime dependencies**.

---

## 🎮 Highlights

- **53 Handcrafted Levels**: **40-level Campaign** across **10 themed chapters** (`id=1`–`40`), **6 Tutorial Academy** lessons (`tutorial=1`–`6`), and **7 episodic Story Saga** levels (*Relics of the Guardians*, *The Whispering Citadel*, *The Sunken Vaults of the Deep*).
- **2.5D Angled & Blueprint Views**: Toggle between deluxe 2.5D depth rendering (dynamic radial lighting, surface shaders, particles, Y-sorted occlusion, North wall portals) and stripped-down Top-Down Blueprint mode (`V`).
- **4-Way Synchronized Camera Rotation**: Rotate 90° CCW/CW (`Q` / `C`) with locked tile transforms and screen-relative movement.
- **Multi-Elevation Architecture**: Bridges (`B_EW`, `B_NS`), elevated platforms (`PLATFORM`), wall-top battlements (`WALL_WALK`), directional ramps (`R_*`), and ground underpasses.
- **Reactive Puzzles & Hazards**: Colored keys & locks, explicit-engage levers (`[E]`), single-fire `floor_plate` traps, teleporters, timed flame/water vents, patrolling sentinels, celestial cipher dials, rune memory gates, and checkpoints.
- **Architect's Codex & Inventory Journal**: Collectible lectern folios with `(X, Y, Z)` discovery coordinates that despawn on pickup into a tabbed Inventory & Journal (`I` / `J`), clearly separated from diegetic wall-carving clues.
- **Universal Glassmorphic Shell & Mobile UX**: Consistent 42px top bar, drag-scrollable menus, overlay conflict manager, click-to-move BFS pathfinding, moveable virtual D-pad, 8 avatar archetypes, settings, and JSON save/backup import-export.
- **Map Editor Studio & Replay Theater**: Layer switcher (`Z=0`/`Z=1`), 1×1–5×5 brushes, line tool, grab/move tool, prefabs, undo/redo, live solvability validator, playtest with custom spawn/inventory, and fullscreen Replay Theater (`test.html`).

---

## 🕹️ Controls (Browser-Safe Hotkeys)

| Action | Keyboard | Touch / Mouse |
| :--- | :--- | :--- |
| **Move Explorer** | `W`, `A`, `S`, `D` / Arrow Keys *(preset-configurable)* | Click-to-Move (BFS) / Hold-to-Steer / Virtual D-Pad |
| **Interact / Examine** | `E` *(two-stage disambiguation `1`–`9`)* | Floating Action Pill / Direct tile click |
| **Rotate Camera 90°** | `Q` (CCW) / `C` (CW) | Compass dial `↺` / `↻` |
| **Inventory / Codex Journal** | `I` (Inventory) / `J` (Journal) | Top Bar pills |
| **Restart Level** | `T` *(with inline confirmation)* | Pause Menu `🔄` |
| **Toggle 2.5D / Blueprint** | `V` | Pause Menu / Settings |
| **Settings / Profile** | `O` / `U` | Top Bar icons |
| **Pause & Options** | `P` or `Esc` | Menu button |

> Browser-reserved shortcuts (`R`, `[`, `]`) are intentionally unbound (`BL-122`, ADR-0032). All actions have on-screen buttons, and single-letter hotkeys can be toggled off in Settings.

---

## 🚀 Local Quick Start

Native ES6 modules and `fetch()` require a lightweight local HTTP server (direct `file://` opens are blocked by browser CORS).

```bash
# Recommended (live reload)
npm start

# Static alternatives
npm run serve
python -m http.server 8000
```

| Area | Local URL |
| :--- | :--- |
| **Hub / Level Select** | `http://localhost:8000/` |
| **Campaign (Levels 1–40)** | `http://localhost:8000/maze.html?id=1` |
| **Tutorial Academy (1–6)** | `http://localhost:8000/maze.html?tutorial=1` |
| **Map Editor Studio** | `http://localhost:8000/editor.html` |
| **Replay Theater & Test Lab** | `http://localhost:8000/test.html` |
| **Vector Art Catalog** | `http://localhost:8000/art-catalog.html` |

---

## 🧪 Tests & Validation

```bash
npm test                 # Full test suite (158+ suites, 787+ tests, incl. headless E2E)
npm run test:fast        # Fast run (skips headless E2E)
npm run test:changed     # Smart git-diff runner with pass cache
npm run validate:drift   # Asset, level, manifest SHA-256 & version alignment audit
npm run validate:static  # Zero-dependency static integrity audit
npm run validate:syntax  # ES module syntax verification
```

---

## 📚 Documentation Index

Detailed specifications live in [`docs/`](docs/):

- [`docs/USER_PROMPT_LEDGER.md`](docs/USER_PROMPT_LEDGER.md) — Audit register of all 183 historical user prompts vs. live repo state.
- [`docs/BACKLOG.md`](docs/BACKLOG.md) & [`docs/PROJECT_MANAGEMENT.md`](docs/PROJECT_MANAGEMENT.md) — Master backlog (`BL-01`–`BL-202`) and milestone roadmap.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) & [`docs/LEVEL_SCHEMA.md`](docs/LEVEL_SCHEMA.md) — Engine subsystems and canonical JSON level format.
- [`docs/LEVEL_DESIGN_PHILOSOPHY.md`](docs/LEVEL_DESIGN_PHILOSOPHY.md), [`docs/LEVEL_AUDIT_RUBRIC.md`](docs/LEVEL_AUDIT_RUBRIC.md), [`docs/LEVEL_SCORING_REGISTER.md`](docs/LEVEL_SCORING_REGISTER.md) — Level design laws and 53-level audits.
- [`docs/COMPONENT_AUDIT_RUBRIC.md`](docs/COMPONENT_AUDIT_RUBRIC.md) & [`docs/COMPONENT_SCORING_REGISTER.md`](docs/COMPONENT_SCORING_REGISTER.md) — 19-component quality audits.
- [`docs/TESTING_PLAN.md`](docs/TESTING_PLAN.md) — Test architecture and CI gating.
- [`docs/adr/`](docs/adr/) — Architectural Decision Records (`ADR-0001`–`ADR-0065`).
- [`AGENTS.md`](AGENTS.md) — Agent workflow rules, branch/PR lifecycle, and version policy.
