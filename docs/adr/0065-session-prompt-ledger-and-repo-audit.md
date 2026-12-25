# ADR-0065: Historical Session Prompt Ledger & Empirical Repo Gap Audit

## Status
Accepted

## Date
2026-12-25

## Context & Problem Statement
Over four months of rapid iteration across 6 separate Antigravity sessions (183 explicit user prompts from `2026-08-29` to `2026-10-25`), many features, bugs, design philosophies, and governance rules were tracked piecemeal across `docs/BACKLOG.md`, `docs/PROJECT_MANAGEMENT.md`, and 64 ADRs. Without a unified ledger tying every original user prompt directly to empirical repository evidence, subtle drift accumulated:
1. Items marked **Completed** in documentation regressed or remained oversize (e.g., `js/engine/game-loop.js` at 3,064 lines despite `BL-56`; 31 leftover one-off scripts in `scripts/` despite `d9aa1a98 #133`).
2. User-facing docs and hub badges drifted behind live content (`index.html` and `README.md` still citing 32 levels / 8 chapters and removed hotkeys).
3. Scoring registers (`LEVEL_SCORING_REGISTER.md`, `COMPONENT_SCORING_REGISTER.md`) fell out of sync with live telemetry (`scripts/audit-level-metrics.mjs`) and the requested AAA-anchored 1–10 scale.
4. Several explicit user requests remained silently unimplemented (`GAP-01`–`GAP-08`), including top-down blueprint tile tooltips, secret levels / invisible floor corner items, editor entrance/exit auto-creation, and `floor_plate` trap placement.

## Decision
1. **Establish [`docs/USER_PROMPT_LEDGER.md`](../USER_PROMPT_LEDGER.md)** as the authoritative, session-by-session register mapping all 183 historical prompts (plus the cross-repo `repo-scoring` governance audit reference) to Ledger IDs (`REQ-001`–`REQ-133`), Backlog IDs, ADRs, and **empirically verified** repository statuses.
2. **Separate Audit Recording from Remediation**: This ADR and PR strictly record ground truth without mixing in speculative refactors, script deletions, or level edits, giving the user a clean prioritized baseline to approve and sequence subsequent remediation PRs.
3. **Track Every Uncovered Discrepancy & Gap in the Master Backlog**:
   - Deduplicate `BL-127` in `docs/BACKLOG.md`.
   - Register `BL-190` (this audit, Completed) and `BL-191`–`BL-202` covering all 12 verified discrepancies (`DISC-01`–`DISC-12`) and uncovered feature/deferred gaps (`GAP-03`–`GAP-05`, `GAP-08`).
4. **Empirical Verification Standard**: Future audits must verify claims against live code line counts, `scripts/audit-level-metrics.mjs`, `npm run validate:drift`, and `npm test` rather than trusting prior status tables.

## Alternatives Considered
- **Immediate mass-remediation in one PR**: Rejected because deleting 31 scripts, refactoring 14 oversized files, updating CI, rewriting `README.md`, and redesigning levels/rubrics in a single PR violates atomic commit principles (`AGENTS.md` §1.B) and prevents clean review.
- **Updating only `docs/BACKLOG.md` without a prompt ledger**: Rejected because it would lose exact verbatim traceability to originating session IDs, prompt numbers, and evolved/superseded directives.

## Consequences
- 100% traceability across all 183 user prompts (`6e7ba9ba`, `226c064d`, `4efc3c3d`, `9d65ae18`, `ba31b1c9`, `d9aa1a98`).
- Clear P0/P1/P2/P3 remediation roadmap anchored in live repo metrics (`158 suites / 787 tests`, `23/23 drift checks`, `53 levels`).
- No runtime, gameplay, or CI behavior changed in this governance-only release (`v1.37.1`).
