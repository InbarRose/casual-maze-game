/**
 * Universal Level Bundle Codec (.cmg.json) — BL-144, GAP-02, ADR-0066
 * Self-contained, pure-static export/import format with deterministic
 * FNV-1a 64-bit integrity checksums and full backward compatibility
 * with legacy flat level .json files.
 */

import { ENGINE_VERSION } from '../core/version.js';
import { DIAGNOSTIC_CODES, DiagnosticError } from '../core/diagnostics.js';
import { LevelLoader } from '../levels/level-loader.js';

export const BUNDLE_FORMAT = 'cmg.level.bundle';
export const BUNDLE_VERSION = 1;
export const BUNDLE_EXTENSION = '.cmg.json';

const FNV_OFFSET_BASIS_64 = 0xcbf29ce484222325n;
const FNV_PRIME_64 = 0x100000001b3n;
const MASK_64 = 0xffffffffffffffffn;

/**
 * Compute a deterministic 64-bit FNV-1a hex checksum over a UTF-8 string.
 * Zero dependencies, identical output in browsers and Node.js.
 * @param {string} input
 * @returns {string} 16-char lowercase hex string
 */
export function computeBundleChecksum(input) {
  const text = String(input ?? '');
  let hash = FNV_OFFSET_BASIS_64;
  for (let i = 0; i < text.length; i++) {
    hash ^= BigInt(text.charCodeAt(i) & 0xff);
    hash = (hash * FNV_PRIME_64) & MASK_64;
  }
  return hash.toString(16).padStart(16, '0');
}

/**
 * Package a level (single-room or multi-room) into a versioned .cmg.json bundle.
 * @param {object} levelData
 * @param {object} [meta]
 * @returns {object}
 */
export function createLevelBundle(levelData, meta = {}) {
  const normalized = LevelLoader.normalizeLevel(levelData);
  const canonicalPayload = JSON.stringify(normalized);
  const checksum = computeBundleChecksum(canonicalPayload);
  const roomCount = normalized.rooms ? Object.keys(normalized.rooms).length : 1;

  return {
    format: BUNDLE_FORMAT,
    bundleVersion: BUNDLE_VERSION,
    engineVersion: ENGINE_VERSION,
    exportedAt: new Date().toISOString(),
    checksum,
    meta: {
      title: normalized.title,
      author: normalized.author,
      roomCount,
      isMultiRoom: Boolean(normalized.rooms && roomCount > 1),
      ...meta,
    },
    level: normalized,
  };
}

/**
 * Parse either a .cmg.json universal bundle or a legacy flat level .json payload.
 * Validates checksum integrity for bundles unless verifyChecksum is explicitly false.
 * @param {string|object} rawInput
 * @param {{ verifyChecksum?: boolean }} [options]
 * @returns {{ level: object, isBundle: boolean, bundleMeta: object|null }}
 */
export function parseLevelBundle(rawInput, options = {}) {
  const verifyChecksum = options.verifyChecksum !== false;
  let parsed;
  try {
    parsed = typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;
  } catch (err) {
    throw new DiagnosticError(
      DIAGNOSTIC_CODES.BUNDLE_INVALID_JSON,
      'Invalid JSON format: ' + err.message,
      {
        remediation: 'Verify the file is valid UTF-8 JSON without trailing commas or truncated braces.',
        context: { reason: err.message },
      }
    );
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new DiagnosticError(
      DIAGNOSTIC_CODES.BUNDLE_INVALID_PAYLOAD,
      'Invalid level payload: expected a JSON object.',
      {
        remediation: 'Export the level using Map Editor Export or Bundle to produce a valid object.',
        context: { receivedType: typeof parsed },
      }
    );
  }

  if (parsed.format === BUNDLE_FORMAT) {
    if (!parsed.level || typeof parsed.level !== 'object') {
      throw new DiagnosticError(
        DIAGNOSTIC_CODES.BUNDLE_MISSING_LEVEL,
        'Corrupt CMG bundle: missing "level" payload.',
        {
          remediation: 'Re-export the .cmg.json bundle from the Map Editor so it includes the "level" field.',
          context: { format: parsed.format },
        }
      );
    }

    const expectedChecksum = computeBundleChecksum(JSON.stringify(parsed.level));
    const hasChecksum = typeof parsed.checksum === 'string' && parsed.checksum.length > 0;
    const checksumValid = hasChecksum ? parsed.checksum === expectedChecksum : true;

    if (verifyChecksum && hasChecksum && !checksumValid) {
      throw new DiagnosticError(
        DIAGNOSTIC_CODES.BUNDLE_CHECKSUM_MISMATCH,
        `CMG bundle integrity check failed (expected ${parsed.checksum}, got ${expectedChecksum}).`,
        {
          remediation: 'Re-download an unmodified bundle or re-export from the Map Editor to refresh the FNV-1a checksum.',
          context: { expectedChecksum: parsed.checksum, actualChecksum: expectedChecksum },
        }
      );
    }

    const normalized = LevelLoader.normalizeLevel(parsed.level);
    return {
      level: normalized,
      isBundle: true,
      bundleMeta: {
        format: parsed.format,
        bundleVersion: parsed.bundleVersion ?? BUNDLE_VERSION,
        engineVersion: parsed.engineVersion ?? null,
        exportedAt: parsed.exportedAt ?? null,
        checksum: parsed.checksum ?? expectedChecksum,
        checksumValid,
        roomCount: normalized.rooms ? Object.keys(normalized.rooms).length : 1,
        meta: parsed.meta || null,
      },
    };
  }

  // Backward-compatible flat legacy .json level
  const normalized = LevelLoader.normalizeLevel(parsed);
  return {
    level: normalized,
    isBundle: false,
    bundleMeta: null,
  };
}

/**
 * Trigger a browser download of a .cmg.json universal bundle.
 * @param {object} levelData
 * @param {object} [meta]
 * @returns {string} downloaded filename
 */
export function exportBundleToFile(levelData, meta = {}) {
  const bundle = createLevelBundle(levelData, meta);
  const jsonStr = JSON.stringify(bundle, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const safeId = String(bundle.level.id || 'custom_maze').replace(/[^a-z0-9_-]/gi, '_');
  const filename = `${safeId}_v${bundle.level.version || 1}${BUNDLE_EXTENSION}`;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}
