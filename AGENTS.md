# Agent Operating Guidelines — Casual Maze Game

This document outlines the standard operating procedures, architectural principles, development practices, and project management workflows for all AI agents working on the **Casual Maze Game** codebase.

---

## 1. Core Operating Principles

### A. Pure Static Compatibility (GitHub Pages)
* **Zero Backend**: The game must run 100% statically in modern web browsers (hosted on GitHub Pages via custom domain `casual-maze-game.inbarrose.com` in `CNAME`).
* **Technology Stack**: Pure Vanilla HTML5, CSS3, Modern JavaScript (ES6+ native browser modules via `import`/`export`), and HTML5 Canvas 2D.
* **No Runtime Dependencies**: Never introduce packages that require a server runtime in production. The browser directly loads HTML, CSS, and JS.

### B. Small, Atomic Changes & Auto-Commits
* **Frequent Commits**: Keep edits small, focused, and single-purpose so changes are easily tracked and reviewed.
* **Auto-Commit Standard**: Agents must automatically commit verified, passing work to Git using Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`). Never leave unstaged or uncommitted files upon task completion.
* **No Monolithic Refactors**: Break tasks into incremental steps (e.g. models/constants -> engine logic -> UI/integration -> tests).
* **Documentation Integrity**: Preserve all existing non-conflicting comments and docstrings unless deliberately deprecating them.

### C. Code Elegance, SOLID Principles & Object-Oriented Design (ADR-007)
* **Design Philosophy**:
  > *"Coding improvement. SOLID coding principles. Smaller files. Better use of libraries. Better use of object oriented coding, objects, classes, etc. Try to minimize hacky solutions and use graceful coding principles. Nothing we are doing is crazy and insane special algorithms, it's just a game, doesn't need the most optimal most beautiful code, it needs simple, elegant, testable, readable, maintainable, explainable, scalable, robust, SOLID code."*
* **Core Practices**:
  * **Single Responsibility (SRP)**: Keep files cohesive, modular, and concise (ideal target $\le 500$ lines; acceptable up to $1,000$ lines for complex coordinators; $1,500$ lines is the absolute ceiling requiring refactoring unless explicitly exempted).
  * **Polymorphic Domain Entities (OCP/LSP)**: Extend `BaseEntity` for all interactive elements rather than monolithic `switch/case` branches.
  * **Graceful Code**: Use guard clauses and early returns over nested `if/else` hierarchies; avoid magic strings/numbers; use immutable value objects (`Vec2`, `GridRect`).

### D. Mandatory Backlog & Architecture Decision Tracking (ADRs)
* **Zero Untracked Work**: Every user request, planned enhancement, game design direction, and architectural choice **must** be immediately recorded in [`docs/BACKLOG.md`](docs/BACKLOG.md) and [`docs/PROJECT_MANAGEMENT.md`](docs/PROJECT_MANAGEMENT.md), even if implemented immediately.
* **Architecture Decision Records (ADRs)**: Any design choice, schema shift, entity behavioral separation, or engine model decision must be immortalized as an Architectural Decision Record in [`docs/adr/`](docs/adr/) so the rationale, alternatives considered, and trade-offs are permanently explainable.
* **Traceability Requirement**: Commit messages, PR descriptions, and walkthrough artifacts must cite the corresponding `BL-XX` backlog ticket and ADR number so future contributors always understand *why* things were done.

### E. Mandatory Testing & Validation
* **Automated Tests**: Every new game mechanic, entity, collision rule, PRNG feature, or schema mutation **must** include automated tests in the modular `tests/` directory architecture.
* **Test Command**: Always run `npm test` before concluding any task and ensure all tests pass (`0 failed`).

### F. Protected Branch Workflow & GitHub MCP Lifecycle
* **Branch-First Development**: Agents must work on dedicated task/feature branches (`feat/<name>`, `fix/<name>`, `docs/<name>`) to protect `main`.
* **Ruleset Protection on `main`**: Direct pushes and force-pushes to `main` are blocked by GitHub repository rulesets. All changes must go through a validated Pull Request.
* **GitHub MCP Server (`ServerName: 'github'`)**:
  1. **Branch**: Create and switch to a descriptive branch (`git checkout -b <type>/<short-desc>`).
  2. **Atomic Commits**: Make small, single-purpose commits.
  3. **Local Validation**: Run `npm test` locally and verify `0 failed`.
  4. **Push**: Push the branch to remote (`git push origin <branch>`).
  5. **Open PR via GitHub MCP**: Call `github:create_pull_request` targeting `main` with summary and test report.
  6. **CI Verification**: Ensure GitHub Actions CI status remains green.

### G. Mandatory Semantic Version Progression
* **Always Bump Version on Changes**: Never complete a feature, bug fix, refactor, or overhaul without bumping the project version. The version must progress with every change.
* **Semantic Versioning Rules**:
  * **Patch Increment (`1.X.Y` $\to$ `1.X.(Y+1)`)**: Bug fixes, minor visual adjustments, UX tweaks, test additions, or documentation adjustments.
  * **Minor Increment (`1.X.Y` $\to$ `1.(X+1).0`)**: New game features, new mechanics, milestone completions, architectural capabilities, or level overhauls.
  * **Major Increment (`1.X.Y` $\to$ `2.0.0`)**: Breaking paradigm shifts, engine rewrites, or platform revolutions.
* **Synchronized Dual-Declaration**:
  * Whenever bumping the version, update **both** `package.json` (`"version": "..."`) and `js/core/version.js` (`ENGINE_VERSION = '...'`).
  * Verify alignment using `npm run validate:drift` (Phase 1 checks that `package.json version matches ENGINE_VERSION`).

---

## 2. Technical References in `docs/`

Detailed architectural specifications and schemas are maintained in `docs/`:

* **[Testing Plan & Quality Assurance](docs/TESTING_PLAN.md)**: Zero-dependency test harness, subsystem coverage matrices, user journeys, future activity templates, and CI gating.
* **[Subsystem Architecture & File Map](docs/ARCHITECTURE.md)**: Engine loops, camera math, 2D raycasting LoS, multi-elevation bridges (`B_EW`, `B_NS`), directional ramps (`R_*`), and complete directory tree.
* **[Level Schema Reference](docs/LEVEL_SCHEMA.md)**: Canonical JSON level format, entity definitions (`key`, `door`, `lever`), and configuration flags.
* **[Agentic Scorecard Config](agentic-scorecard.config.json)**: Official repository scoring configuration (14 disciplines, 33 declared components, 10 module scopes, `enterprise-strict`, `next-step` horizon).
* **[Component Audit Rubric](docs/COMPONENT_AUDIT_RUBRIC.md)**: Official Agentic Scorecard `v3.0.0` governance standard and legacy 6-Chair crosswalk.
* **[Component Scoring Register](docs/COMPONENT_SCORING_REGISTER.md)**: Live Official Agentic Scorecard results (`lite`, `standard`, `comprehensive`), discipline breakdown, and 32 independent component scores.
* **[Agentic Scorecard Upstream Gap Report](docs/AGENTIC_SCORECARD_GAP_REPORT.md)**: 16 upstream criteria/probe/tooling gaps (`ASC-GAP-01`–`ASC-GAP-16`) ready for feedback to `agent-habits/agentic-scorecard`.
* **[Level Audit Rubric](docs/LEVEL_AUDIT_RUBRIC.md)**: 8-Chair empirical expert panel evaluation standard (`v5.0.0`) for campaign levels, tutorials, and story chapters.
* **[Level Scoring Register](docs/LEVEL_SCORING_REGISTER.md)**: Live-telemetry quality scores across all 53 official levels (per-level companion register).
* **[Project Management & Backlog](docs/PROJECT_MANAGEMENT.md)**: Active roadmap, completed milestone history, and TODO backlog ([`docs/BACKLOG.md`](docs/BACKLOG.md)).
* **[User Prompt Ledger & Gap Audit](docs/USER_PROMPT_LEDGER.md)**: Authoritative register of all 183 historical user prompts mapped against live repo status, discrepancies (`DISC-01`–`DISC-12`), and remaining gaps (`GAP-01`–`GAP-08`).
* **[Architectural Decision Records (ADRs)](docs/adr/)**: Architectural records and rationale.

---

## 3. Agent Task Checklist

Before concluding any task or reporting back to the user, ensure:
- [ ] Task was developed on a dedicated branch to protect `main`.
- [ ] Changes are modular, focused, and atomic.
- [ ] Zero server dependencies added (remains 100% static on GitHub Pages).
- [ ] New logic or entity types are covered by tests in `tests/`.
- [ ] `npm test` runs and passes with `0 failed`.
- [ ] All user requests, plans, and architectural decisions are tracked as items in [`docs/BACKLOG.md`](docs/BACKLOG.md) and [`docs/PROJECT_MANAGEMENT.md`](docs/PROJECT_MANAGEMENT.md).
- [ ] Any architectural shift, entity behavior change, or mechanics separation is documented in a dedicated ADR in [`docs/adr/`](docs/adr/).
- [ ] Relevant documentation (`docs/PROJECT_MANAGEMENT.md`, `docs/ARCHITECTURE.md`, `docs/LEVEL_SCHEMA.md`, or `docs/adr/`) is updated.
- [ ] Version is progressed in both `package.json` and `js/core/version.js` matching semantic versioning rules.
- [ ] `npm run validate:drift` passes Phase 1 version matching and all integrity checks.
- [ ] Work is committed with conventional, atomic git commit messages referencing the ticket / ADR.
- [ ] Branch is pushed and Pull Request is opened via GitHub MCP targeting `main` for review.
