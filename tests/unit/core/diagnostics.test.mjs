import { describe, it, assert, assertEqual } from '../../harness/index.mjs';
import {
  DIAGNOSTIC_CODES,
  DiagnosticError,
  createDiagnosticResult,
  formatDiagnosticMessage,
} from '../../../js/core/diagnostics.js';
import { createLevelBundle, parseLevelBundle } from '../../../js/editor/bundle-codec.js';
import { MultiRoomManager } from '../../../js/editor/ui/multi-room-manager.js';
import { LevelLoader } from '../../../js/levels/level-loader.js';

describe('Core: Structured Diagnostics & Remediation Hints (BL-204)', () => {
  it('constructs DiagnosticError with code, remediation, context, and JSON serialization', () => {
    const err = new DiagnosticError(
      DIAGNOSTIC_CODES.LEVEL_VALIDATION_FAILED,
      'Exit is unreachable.',
      { remediation: 'Open a path or place a ramp.', context: { levelId: '4' } }
    );
    assertEqual(err.name, 'DiagnosticError');
    assertEqual(err.code, 'CMG_LEVEL_VALIDATION_FAILED');
    assert(err.remediation.includes('Open a path'), 'Carries remediation hint');
    const json = err.toJSON();
    assertEqual(json.context.levelId, '4');
    assert(formatDiagnosticMessage(err).includes('[CMG_LEVEL_VALIDATION_FAILED]'), 'Includes code in formatted message');
    assert(formatDiagnosticMessage(err).includes('Hint:'), 'Includes hint in formatted message');
  });

  it('builds structured non-throwing diagnostic results', () => {
    const okRes = createDiagnosticResult({ ok: true, message: 'All clear' });
    assertEqual(okRes.ok, true);
    assertEqual(okRes.code, null);
    assertEqual(okRes.remediation, null);

    const errRes = createDiagnosticResult({
      ok: false,
      code: DIAGNOSTIC_CODES.STORAGE_SAVE_FAILED,
      message: 'Quota exceeded.',
      remediation: 'Clear old custom drafts.',
    });
    assertEqual(errRes.ok, false);
    assertEqual(errRes.code, 'CMG_STORAGE_SAVE_FAILED');
    assertEqual(errRes.remediation, 'Clear old custom drafts.');
  });

  it('emits DiagnosticError codes from parseLevelBundle on invalid JSON, missing level, and tampered checksum', () => {
    let caught = null;
    try { parseLevelBundle('{not valid json'); } catch (e) { caught = e; }
    assert(caught instanceof DiagnosticError, 'Invalid JSON throws DiagnosticError');
    assertEqual(caught.code, DIAGNOSTIC_CODES.BUNDLE_INVALID_JSON);

    caught = null;
    try { parseLevelBundle(JSON.stringify({ format: 'cmg.level.bundle' })); } catch (e) { caught = e; }
    assert(caught instanceof DiagnosticError, 'Missing level throws DiagnosticError');
    assertEqual(caught.code, DIAGNOSTIC_CODES.BUNDLE_MISSING_LEVEL);

    const bundle = createLevelBundle({ id: 'diag_test', title: 'Test', dimensions: { width: 9, height: 9 } });
    bundle.level.title = 'Tampered';
    caught = null;
    try { parseLevelBundle(JSON.stringify(bundle)); } catch (e) { caught = e; }
    assert(caught instanceof DiagnosticError, 'Checksum mismatch throws DiagnosticError');
    assertEqual(caught.code, DIAGNOSTIC_CODES.BUNDLE_CHECKSUM_MISMATCH);
  });

  it('emits structured diagnostic codes from MultiRoomManager guards', () => {
    const level = LevelLoader.normalizeLevel({ id: 'room_diag', title: 'Main', dimensions: { width: 9, height: 9 } });
    MultiRoomManager.ensureRooms(level);

    const delLast = MultiRoomManager.deleteRoom(level, 'main', 'main');
    assertEqual(delLast.deleted, false);
    assertEqual(delLast.code, DIAGNOSTIC_CODES.ROOM_DELETE_LAST);
    assert(Boolean(delLast.remediation), 'deleteRoom returns remediation');

    let caught = null;
    try { MultiRoomManager.linkRooms(level, 'main', 'main'); } catch (e) { caught = e; }
    assert(caught instanceof DiagnosticError, 'Self-link throws DiagnosticError');
    assertEqual(caught.code, DIAGNOSTIC_CODES.ROOM_SELF_LINK);

    caught = null;
    try { MultiRoomManager.switchRoom(level, 'main', 'ghost_room'); } catch (e) { caught = e; }
    assert(caught instanceof DiagnosticError, 'Unknown room throws DiagnosticError');
    assertEqual(caught.code, DIAGNOSTIC_CODES.ROOM_NOT_FOUND);
  });
});
