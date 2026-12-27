# Contributing to Casual Maze Game

Thank you for contributing! Detailed operating guidelines for both humans and AI coding agents live in [`AGENTS.md`](AGENTS.md).

## Core Principles

1. **Pure Static Compatibility**: Vanilla HTML5, CSS3, ES6 browser modules, and Canvas 2D only. Do not add server runtimes, build-required frameworks, or external CDN URLs.
2. **Modular Code (ADR-007)**: Target `<= 500` lines ideal, `<= 1,000` for coordinators, and strictly `<= 1,500` lines ceiling for non-generated code (enforced in CI).
3. **Traceability**: Tie changes to a `BL-XX` ticket in [`docs/BACKLOG.md`](docs/BACKLOG.md) and document architectural decisions in [`docs/adr/`](docs/adr/).
4. **Dual Semver Bump**: Increment version identically in both `package.json` and `js/core/version.js` on every change.

## Local Workflow & Verification

```bash
# 1. Create a focused feature branch
git checkout -b feat/<short-description>

# 2. Run all local gates before opening a PR
npm run validate:syntax
npm run validate:static
npm run validate:drift
npm test
```

## Official Agentic Scorecard

This repository uses [`agentic-scorecard.config.json`](agentic-scorecard.config.json) (git-ignored `.repo-scoring/` workspace):

```bash
PYTHONPATH=/path/to/agentic-scorecard/src/python \
  python -m agentic_scorecard --target . --lint-structure --check
```

## Pull Requests

* Target `main` via Pull Request using the template in [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md).
* Register every new test file in both `tests/run-all.mjs` and its matching `tests/suites/*.mjs` runner.
* All 5 parallel CI quality gates + the Agentic Scorecard structural gate must pass green before merging.
