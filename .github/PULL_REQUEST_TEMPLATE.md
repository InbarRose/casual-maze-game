## Summary

- **Ticket / ADR**: `BL-XX` / `ADR-XXXX`
- **Version Bump**: `v1.X.Y` → `v1.X.Z` (`package.json` + `js/core/version.js`)

## Checklist

- [ ] Pure static compatibility preserved (zero runtime deps, zero external CDNs).
- [ ] Non-generated files stay within ADR-007 limits (`<= 1,500` LOC ceiling; target `<= 1,000`).
- [ ] New tests added and registered in both `tests/run-all.mjs` and `tests/suites/*.mjs`.
- [ ] `npm run validate:syntax`, `npm run validate:static`, `npm run validate:drift`, and `npm test` pass (`0 failed`).
- [ ] `docs/BACKLOG.md` and `docs/PROJECT_MANAGEMENT.md` (and ADR if applicable) updated.
- [ ] `git status` contains zero files under `.repo-scoring/`.
