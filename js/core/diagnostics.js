/**
 * Structured Diagnostic Error Codes & Remediation Contracts (BL-204)
 * Aligns Casual Maze Game error handling with Agentic Scorecard
 * `rel.obs.actionable-diagnostics`: every failure carries a stable code,
 * human-readable message, actionable remediation hint, and optional context.
 */

export const DIAGNOSTIC_CODES = Object.freeze({
  BUNDLE_INVALID_JSON: 'CMG_BUNDLE_INVALID_JSON',
  BUNDLE_INVALID_PAYLOAD: 'CMG_BUNDLE_INVALID_PAYLOAD',
  BUNDLE_MISSING_LEVEL: 'CMG_BUNDLE_MISSING_LEVEL',
  BUNDLE_CHECKSUM_MISMATCH: 'CMG_BUNDLE_CHECKSUM_MISMATCH',
  ROOM_NOT_FOUND: 'CMG_ROOM_NOT_FOUND',
  ROOM_DELETE_LAST: 'CMG_ROOM_DELETE_LAST',
  ROOM_SELF_LINK: 'CMG_ROOM_SELF_LINK',
  STORAGE_LOAD_FAILED: 'CMG_STORAGE_LOAD_FAILED',
  STORAGE_SAVE_FAILED: 'CMG_STORAGE_SAVE_FAILED',
  LEVEL_VALIDATION_FAILED: 'CMG_LEVEL_VALIDATION_FAILED',
});

export class DiagnosticError extends Error {
  /**
   * @param {string} code - One of DIAGNOSTIC_CODES
   * @param {string} message - Backward-compatible user-facing message
   * @param {{ remediation?: string, context?: object }} [options]
   */
  constructor(code, message, options = {}) {
    super(message);
    this.name = 'DiagnosticError';
    this.code = String(code || 'CMG_UNKNOWN_ERROR');
    this.remediation = String(options.remediation || 'Inspect input payload and retry.');
    this.context = options.context && typeof options.context === 'object' ? { ...options.context } : {};
    this.timestamp = new Date().toISOString();
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      remediation: this.remediation,
      context: this.context,
      timestamp: this.timestamp,
    };
  }
}

/**
 * Create a structured non-throwing diagnostic result envelope.
 * @param {{ ok: boolean, code?: string|null, message?: string, remediation?: string|null, context?: object }} params
 */
export function createDiagnosticResult({
  ok,
  code = null,
  message = '',
  remediation = null,
  context = {},
}) {
  return {
    ok: Boolean(ok),
    code: code || (ok ? null : 'CMG_UNKNOWN_ERROR'),
    message: String(message || ''),
    remediation: ok ? null : String(remediation || 'Inspect input payload and retry.'),
    context: context && typeof context === 'object' ? { ...context } : {},
    timestamp: new Date().toISOString(),
  };
}

/**
 * Format an Error or DiagnosticError into a concise message with code + hint.
 * @param {Error|DiagnosticError|unknown} err
 * @returns {string}
 */
export function formatDiagnosticMessage(err) {
  if (!err) return 'Unknown error.';
  if (err instanceof DiagnosticError) {
    return `[${err.code}] ${err.message} Hint: ${err.remediation}`;
  }
  if (typeof err === 'object' && 'code' in err && 'message' in err) {
    const hint = err.remediation ? ` Hint: ${err.remediation}` : '';
    return `[${err.code}] ${err.message}${hint}`;
  }
  return String(err.message || err);
}
