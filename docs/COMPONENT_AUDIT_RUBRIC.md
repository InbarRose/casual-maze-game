# Expert Panel Component Audit Rubric & Quality Control Standard

This document establishes the official multi-perspective judging rubric, granular scoring dimensions, and column-anchored AAA quality standards for auditing all **platform components, user interfaces, engine subsystems, editor studios, tooling, and infrastructure** in the **Casual Maze Game**.

* **Audit Standard**: Platform Component & Subsystem Quality Control Standard
* **Version**: `2.0.0` (Column-Anchored 1–10 AAA Benchmark Edition — aligned with `LEVEL_AUDIT_RUBRIC.md` v5.0.0, `BL-195`, `DISC-07`)
* **Auditing Philosophy**: **Critical Simulated Expert Panel Review.** Every application component is evaluated by six domain expert chairs across three criteria each on an absolute **1 to 10 scale**. Unlike v1.0.0 (which clustered scores at 71%–87%), v2.0.0 anchors **Score 5 = Minimum Shippable Product (MSP)** and **Score 10 = AAA Best-In-Class** (*Portal 2*, *Celeste*, *The Witness*, *Baba Is You*, *Monument Valley*), penalizing missing features, UX friction, and unbuilt backlog promises honestly.

---

## 1. Expert Panel Evaluation Architecture

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   6-CHAIR PLATFORM COMPONENT AUDIT SYSTEM (v2.0.0)                     │
├───────────────────────────────┬───────────────────────────────┬────────────────────────┤
│ Chair 1: Game Feel & "Juice"  │ Chair 2: Static Web Systems   │ Chair 3: UI/UX & Info  │
│ • 1.1 Kinetic Response (1–10) │ • 2.1 Static Purity (1–10)    │ • 3.1 Visual Harmony(1–10)│
│ • 1.2 Acoustic Feedback(1–10) │ • 2.2 Architecture/LOC (1–10) │ • 3.2 Cognitive Load(1–10)│
│ • 1.3 Charm & Polish   (1–10) │ • 2.3 Drift & Offline (1–10)  │ • 3.3 Multi-Device (1–10) │
│ Category 1: Avg (1.0–10.0)    │ Category 2: Avg (1.0–10.0)    │ Category 3: Avg (1.0–10.0)│
├───────────────────────────────┼───────────────────────────────┼────────────────────────┤
│ Chair 4: Mechanics & Depth    │ Chair 5: Player Progression   │ Chair 6: Inclusivity   │
│ • 4.1 Systemic Rigor (1–10)   │ • 5.1 Save Resilience (1–10)  │ • 6.1 Accessibility(1–10)│
│ • 4.2 Multi-Input Parity(1–10)│ • 5.2 Prestige Rewards (1–10) │ • 6.2 Documentation(1–10)│
│ • 4.3 Emergent Synergy (1–10) │ • 5.3 Retention Loop (1–10)   │ • 6.3 Bug/Dev Ergo (1–10) │
│ Category 4: Avg (1.0–10.0)    │ Category 5: Avg (1.0–10.0)    │ Category 6: Avg (1.0–10.0)│
├───────────────────────────────┴───────────────────────────────┴────────────────────────┤
│ MASTER COMPONENT SCORE = Sum of Categories 1–6 (6.0 – 60.0 pts / 10.0% – 100.0%)       │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mathematical Formulation
$$\text{Category Score}_k = \frac{\text{Criterion}_{k.1} + \text{Criterion}_{k.2} + \text{Criterion}_{k.3}}{3} \quad (1.00 \le C_k \le 10.00)$$
$$\text{Master Component Score} = \sum_{k=1}^{6} C_k \quad (6.00 \le \text{Master Score} \le 60.00)$$
$$\text{Normalized Percentage} = \frac{\text{Master Component Score}}{60} \times 100\%$$

### Score Tier Calibration
| Band | % Range | Score (/60) | Meaning |
| :--- | :---: | :---: | :--- |
| **AAA / S Tier** | 90%–100% | 54.0–60.0 | Genre-defining industry benchmark |
| **A Tier** | 80%–89.9% | 48.0–53.9 | Award-caliber indie polish with negligible gaps |
| **B+ Tier** | 70%–79.9% | 42.0–47.9 | Strong commercial indie quality |
| **B Tier** | 60%–69.9% | 36.0–41.9 | Solid, cohesive shipped product with known polish items |
| **B- Tier** | 50%–59.9% | 30.0–35.9 | Functional MSP+ baseline with clear architectural/feature gaps |
| **C Tier** | 35%–49.9% | 21.0–29.9 | Prototype quality needing substantive work |
| **D Tier** | < 35% | < 21.0 | Broken, stubbed, or hostile UX |

---

## 2. Column-Anchored 1–10 Benchmark Tables (All 6 Chairs)

### Chair 1: Game Feel & Tactile "Juice" Director
| Criterion | **1** (Broken/Hostile) | **3** (Rough Prototype) | **5 (MSP)** | **7** (Strong Indie) | **10 (AAA)** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1.1 Kinetic Response** | Input freezes or snaps with visual glitches | Instant jumps, zero easing/transitions | Clean hover/active transitions & basic tweens | Springy feedback, particles, hitstop on key events | Effortless physical delight (*Celeste*-grade juice) |
| **1.2 Acoustic Feedback** | Audio errors or clipping noise | Sparse mute/harsh beeps | Distinct chimes for core actions & UI clicks | Terrain-aware SFX + layered ambient drones | Dynamic reverb, spatial mixing & adaptive soundscape |
| **1.3 Charm & Polish** | Raw browser defaults, ugly boxes | Clinical admin look | Cohesive dark theme with icons & clear micro-copy | Memorable visual motifs, subtle weather/animation | Iconic artistic personality (*Monument Valley* / *World of Goo*) |

### Chair 2: Static Web Systems Architect
| Criterion | **1** (Broken/Hostile) | **3** (Rough Prototype) | **5 (MSP)** | **7** (Strong Indie) | **10 (AAA)** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **2.1 Static Purity** | Requires backend/server runtime | External CDN runtime deps | 100% static client-side, zero runtime deps | Zero-CDN offline system fonts enforced in CI | Full PWA/offline asset cache & sub-second cold boot |
| **2.2 Architecture & LOC** | Unmaintainable tangle (>3k LOC monoliths) | Multiple >1.5k LOC files | Modularized ES modules with clear folders | Acyclic SRP sub-packages + CI 1,500-LOC guardrail | Textbook decoupled architecture, ≤500 LOC avg, 100% typed contracts |
| **2.3 Drift & Offline** | Broken links, stale hashes | Manual sync, frequent drift | Automated manifest hash checks | Zero-drift CI gate across assets, levels, and versions | End-to-end immutable reproducible bundles & delta updates |

### Chair 3: UI/UX & Information Architect
| Criterion | **1** (Broken/Hostile) | **3** (Rough Prototype) | **5 (MSP)** | **7** (Strong Indie) | **10 (AAA)** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **3.1 Visual Harmony** | Overlapping/clipped text | Inconsistent fonts/colors | Consistent palette, clear spacing & typography | Refined hierarchy, subtle glassmorphism, crisp contrast | Museum-grade typographic & spatial composition |
| **3.2 Cognitive Load** | Confusing clutter, dead ends | Too many exposed raw controls | Organized tabs/drawers with sensible defaults | Progressive disclosure, contextual tooltips & hints | Effortless zero-tutorial discoverability (*The Witness*) |
| **3.3 Multi-Device Parity** | Unusable off desktop | Horizontal overflow on mobile | Responsive CSS breakpoints + basic touch buttons | Adaptive HUD collapse, drag-scroll, gamepad parity | Native-quality UX across phone, tablet, desktop & TV |

### Chair 4: Mechanics & Systemic Depth
| Criterion | **1** (Broken/Hostile) | **3** (Rough Prototype) | **5 (MSP)** | **7** (Strong Indie) | **10 (AAA)** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **4.1 Systemic Rigor** | Softlocks, bypasses, crashes | Edge-case state bugs | Reliable collision, gating & validation | Automated BFS solver & zero-bypass regression tests | Formally verified invariant-preserving simulation |
| **4.2 Multi-Input Parity** | Single fragile input path | Partial mouse or keyboard | Keyboard + mouse + touch all functional | Remappable presets, gamepad polling, click-to-path | Seamless instant hot-swap across all inputs |
| **4.3 Emergent Synergy** | Isolated one-off gimmicks | Minimal interaction between types | Keys, doors, levers, ramps coexist cleanly | Multi-room persistence, `floor_plate` traps, 3D crossings | Deep systemic interplay (*Baba Is You* / *BotW*) |

### Chair 5: Player Progression & Retention
| Criterion | **1** (Broken/Hostile) | **3** (Rough Prototype) | **5 (MSP)** | **7** (Strong Indie) | **10 (AAA)** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **5.1 Save Resilience** | Loses progress on refresh | Fragile raw `localStorage` | Schema-versioned save + JSON export/import | Pre-reset rollback snapshots + metadata previews | Cloud-free encrypted bundle sync + version migration matrix |
| **5.2 Prestige & Rewards** | Zero feedback on completion | Simple checkmark | Star/medal tiers + par time/steps tracking | Wardrobe customization, codex folios, secret alcoves | Deep mastery loop, unlockable bonus levels & leaderboards |
| **5.3 Retention Loop** | No reason to replay | Linear menu only | Resume button + replay runs | Multi-saga arcs, branching exits, replay theater | Endless community sharing & curated challenge playlists |

### Chair 6: Inclusivity, Accessibility & Developer Experience
| Criterion | **1** (Broken/Hostile) | **3** (Rough Prototype) | **5 (MSP)** | **7** (Strong Indie) | **10 (AAA)** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **6.1 Accessibility** | Unplayable with impairments | Basic text contrast | Colorblind shapes + high-contrast mode | Reduced-motion safety, clear focus/ESC handling | Full screen-reader, remapping, captioning & timing assists |
| **6.2 Documentation** | Missing or false docs | Outdated README | Accurate README, schema & ADRs | Interactive guide modal + live-synced scoring registers | Complete localized player manual & contributor handbook |
| **6.3 Bug & Dev Ergonomics** | No tests, no error capture | Ad-hoc manual checks | Unit tests + CI build | 5 parallel CI domain jobs + 1-click bug bundle + E2E | Hermetic visual-regression CI + deterministic crash replay |
