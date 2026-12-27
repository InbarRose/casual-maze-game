# Security Policy

## Architecture & Attack Surface

**Casual Maze Game** is a **100% pure-static client-side web application** hosted on GitHub Pages (`casual-maze-game.inbarrose.com`):

* **Zero Backend**: No server runtime, database, authentication service, or remote API endpoints.
* **Zero Runtime Dependencies**: `package.json` contains zero production `dependencies`.
* **Zero External CDNs**: All scripts, styles, icons, and fonts load locally (enforced by `npm run validate:static` Phase 2).
* **Local-Only Player Data**: Saves, custom editor drafts, and settings are stored strictly in browser `localStorage`/`sessionStorage` or user-initiated `.json` / `.cmg.json` downloads.
* **Bundle Integrity**: Exported `.cmg.json` level bundles include a deterministic 64-bit FNV-1a integrity checksum validated on import (`js/editor/bundle-codec.js`).

## Reporting a Vulnerability

If you discover a security concern (e.g., DOM XSS in custom level JSON/HTML rendering, unsafe URL parameter handling, or supply-chain risk in CI workflows):

1. **Preferred**: Open a private [GitHub Security Advisory](https://github.com/InbarRose/casual-maze-game/security/advisories/new).
2. **Alternative**: Open an issue on [GitHub Issues](https://github.com/InbarRose/casual-maze-game/issues) without including exploitable user payloads.

Please include reproduction steps, affected file path(s), and expected vs. observed behavior. Reports are triaged as promptly as possible with regression tests added to `tests/`.
