/**
 * Unit Test: GamePresenter Contract & GameLoop Decomposition (BL-60, BL-192)
 */

import { describe, it, assert } from '../../harness/index.mjs';
import { GamePresenter } from '../../../js/engine/loop/game-presenter.js';
import { readFileSync } from 'fs';

describe('Engine > GamePresenter & GameLoop Decomposition (BL-60, BL-192)', () => {
  it('safely emits presentation callbacks and ignores missing handlers', () => {
    const events = [];
    const presenter = new GamePresenter({
      onStateUpdate: (s) => events.push(['state', s]),
      onVictory: (v) => events.push(['victory', v]),
    });

    assert(presenter.notifyStateUpdate({ steps: 3 }) === true, 'emits state update');
    assert(presenter.notifyVictory({ score: 500 }) === true, 'emits victory');
    assert(presenter.notifyJournalUpdate({ id: 'note_1' }) === false, 'safely skips missing journal handler');
    assert(presenter.notifyActivity({ msg: 'hi' }) === false, 'safely skips missing activity handler');
    assert(presenter.notifyDisambiguationChanged({ active: false }) === false, 'safely skips missing disambiguation handler');
    assert(events.length === 2, 'only registered handlers invoked');
  });

  it('supports runtime callback swapping via updateCallbacks()', () => {
    let called = false;
    const presenter = new GamePresenter();
    assert(presenter.notifyInteractionAvailable({ count: 1 }) === false, 'no handler initially');
    presenter.updateCallbacks({ onInteractionAvailable: () => { called = true; } });
    assert(presenter.notifyInteractionAvailable({ count: 2 }) === true, 'invokes updated handler');
    assert(called === true, 'updated handler executed');
  });

  it('keeps js/engine/game-loop.js below the 1,000-LOC coordinator budget', () => {
    const loc = readFileSync('js/engine/game-loop.js', 'utf8').split('\n').length;
    assert(loc <= 1000, `game-loop.js should be <= 1000 LOC (found ${loc})`);
  });
});
