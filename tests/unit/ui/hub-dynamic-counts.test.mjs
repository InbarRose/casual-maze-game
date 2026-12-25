/**
 * Unit Test: Hub Dynamic Counts & Chapter Coverage (BL-193, DISC-04)
 * Ensures index.html derives campaign/chapter/level counts dynamically from
 * CAMPAIGN_LEVELS / ALL_LEVELS instead of hardcoding stale 32 / 8 values.
 */

import { describe, it, assert } from '../../harness/index.mjs';
import { readHtmlWithScripts } from '../../harness/read-composed.mjs';
import { readFileSync } from 'fs';
import { join } from 'path';
import { CAMPAIGN_LEVELS, ALL_LEVELS } from '../../../js/levels/default-levels.js';

describe('Hub Dynamic Counts (BL-193)', () => {
  const indexHtml = readHtmlWithScripts(join(process.cwd(), 'index.html'));
  const readme = readFileSync(join(process.cwd(), 'README.md'), 'utf8');
  const uniqueLevelCount = new Set(ALL_LEVELS.map(l => String(l.id))).size;

  it('has zero hardcoded 32-level or 8-chapter progress counters in index.html', () => {
    assert(!indexHtml.includes('/ 32 Levels'), 'index.html must not hardcode "/ 32 Levels"');
    assert(!indexHtml.includes('8 Chapters •'), 'index.html must not hardcode "8 Chapters •"');
    assert(!indexHtml.includes('all 32 levels'), 'index.html must not hardcode "all 32 levels"');
    assert(!indexHtml.includes('ch <= 8'), 'renderAllProgress must not stop at chapter 8');
    assert(!indexHtml.includes('i <= 32'), 'campaign tally must not stop at level 32');
  });

  it('imports CAMPAIGN_LEVELS and ALL_LEVELS dynamically and covers Sunken Vaults progress', () => {
    assert(indexHtml.includes('CAMPAIGN_LEVELS.length'), 'index.html must derive count from CAMPAIGN_LEVELS.length');
    assert(indexHtml.includes('new Set(ALL_LEVELS.map('), 'index.html must derive unique platform level count from ALL_LEVELS');
    assert(indexHtml.includes('sunken_vaults_of_the_deep'), 'renderAllProgress must update Sunken Vaults story pills');
    assert(indexHtml.includes(`0 / ${CAMPAIGN_LEVELS.length} Levels Conquered`), 'static hero badge fallback matches live campaign count');
    assert(indexHtml.includes(`all ${uniqueLevelCount} levels`), 'static diagnostics card fallback matches unique live platform count');
  });

  it('keeps README.md aligned with live counts and browser-safe hotkeys', () => {
    assert(readme.includes(`${uniqueLevelCount} Handcrafted Levels`), 'README reflects unique live level count');
    assert(readme.includes(`${CAMPAIGN_LEVELS.length}-level Campaign`), 'README reflects live campaign count');
    assert(readme.includes('`Q` (CCW) / `C` (CW)'), 'README documents Q/C camera rotation');
    assert(!readme.includes('`R` or `]`'), 'README does not recommend banned R/] rotation keys');
    assert(!readme.includes('32-Level Campaign'), 'README does not list stale 32-Level Campaign');
  });
});
