# ADR-0068: Migration to Official Agentic Scorecard Governance & Component Config

* **Status**: Accepted
* **Date**: 2026-12-27
* **Backlog Tickets**: `BL-203` (and follow-ups `BL-204`–`BL-207`)

## Context

`casual-maze-game` previously maintained a custom 6-Chair component rubric (`docs/COMPONENT_AUDIT_RUBRIC.md` `v2.0.0`) alongside an 8-Chair empirical level rubric (`docs/LEVEL_AUDIT_RUBRIC.md` `v5.0.0`). The repository owner directed migrating scoring, component definitions, and governance planning to the official **[Agentic Scorecard](https://agent-habits.github.io/agentic-scorecard/)** standard (`agent-habits/agentic-scorecard`) and recording any missing scoring domains/criteria/probes for upstream remediation.

## Decision

1. **Root Configuration (`agentic-scorecard.config.json`)**: Configured `extends: "comprehensive"`, `scoringStrictness: "enterprise-strict"`, `planningHorizon: "next-step"`, `minimumPassScore: 6.5`, 14 relevant disciplines (9 core + 5 extended: `gameplay-mechanics`, `artistic-audiovisual`, `music-audio-engineering`, `narrative-writing`, `mobile-client-apps`), 33 explicitly tagged `production` components, 10 `moduleScopes` aligned with `ADR-007`, and `excludePaths` matching the compiled bundle allowlist in `tests/validate-static.mjs` Phase 4.
2. **Git-Ignored Local Workspace (`.gitignore`)**: Added root `.gitignore` ignoring `.repo-scoring/`, local caches, and `.env` files per Agentic Scorecard Habit II.
3. **Read-Only Evaluation (Habit I) & Deferred Merge (Habit IV)**: Rescored empirically with zero edits to application code (`js/`, `css/`, `*.html`, `levels/`). Opened a PR for human review rather than auto-merging.
4. **Advisory PR Workflow (`.github/workflows/agentic-scorecard.yml`)**: Runs `--lint-structure --check` as a strict gate and `--profile standard --static-only --no-ops-live` as advisory until `BL-204` (`rel.obs.actionable-diagnostics`) and upstream probe gaps (`ASC-GAP-12`, `ASC-GAP-16`) are resolved.
5. **Retain Per-Level Empirical Companion**: Kept `docs/LEVEL_AUDIT_RUBRIC.md` (`v5.0.0`) and `docs/LEVEL_SCORING_REGISTER.md` (53 live-telemetry level scorecards) cross-linked under Agentic Scorecard because the upstream framework does not yet provide a native per-level roster scoring model (`ASC-GAP-02`).
6. **Upstream Gap Report (`docs/AGENTIC_SCORECARD_GAP_REPORT.md`)**: Cataloged 16 concrete gaps (`ASC-GAP-01`–`ASC-GAP-16`) with exact crosswalk matrices and proposed YAML criteria ready to feed back to `agent-habits/agentic-scorecard`.

## Consequences

* Post-config scores improved honestly from configuration accuracy alone: `lite` `5.77 → 6.80`, `standard` `5.72 → 6.03`, `comprehensive` `5.67 → 5.86`, component anomalies `24 → 2` (both upstream `ASC-GAP-16` false positives), and `--lint-structure` passes with `0` violations.
* Future planning in `docs/BACKLOG.md` is now organized by Agentic Scorecard planning horizons (`next-step`, `quarterly`, `aaa-north-star`) and official Discipline/Domain IDs.
