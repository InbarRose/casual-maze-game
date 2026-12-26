/**
 * Diagnostic Test Lab — In-Browser Test Runner & Diagnostics Bundle (ADR-007)
 */

import { ENGINE_VERSION } from '../../core/version.js';
import { StorageManager } from '../../core/storage.js';
import { audioFX } from '../../ui/audio-fx.js';

export function initTestLabRunnerAndDiagnostics({ showToast }) {
  // -------------------------------------------------------------
  // 2. IN-BROWSER TEST RUNNER CONTROLLER
  // -------------------------------------------------------------
  const btnRunTests = document.getElementById('btn-run-all-tests');
  const metricSuites = document.getElementById('metric-suites');
  const metricPassed = document.getElementById('metric-passed');
  const metricFailed = document.getElementById('metric-failed');
  const metricAssertions = document.getElementById('metric-assertions');
  const metricDuration = document.getElementById('metric-duration');
  const progressFill = document.getElementById('test-progress-fill');
  const outputStream = document.getElementById('test-output-stream');
  
  btnRunTests?.addEventListener('click', async () => {
    audioFX.playClick();
    btnRunTests.disabled = true;
    btnRunTests.textContent = '⏳ Running Test Suites...';
  
    if (outputStream) outputStream.innerHTML = '';
    if (progressFill) progressFill.style.width = '10%';
  
    let suitesMap = new Map();
  
    try {
      const { executeBrowserTests } = await import('../../../tests/browser-test-runner.js');
      const failuresList = [];
  
      const results = await executeBrowserTests((event) => {
        if (event.type === 'suite:start') {
          if (!suitesMap.has(event.suite)) {
            const suiteBlock = document.createElement('div');
            suiteBlock.className = 'test-suite-block';
            suiteBlock.innerHTML = `
              <div class="suite-header">
                <span>${event.suite || 'Core Test Suite'}</span>
                <span class="suite-count badge badge-cyan">running...</span>
              </div>
              <div class="suite-tests"></div>
            `;
            outputStream.appendChild(suiteBlock);
            suitesMap.set(event.suite, { el: suiteBlock, hasFailure: false });
          }
        } else if (event.type === 'test:pass') {
          const suiteData = suitesMap.get(event.suite);
          if (suiteData) {
            const row = document.createElement('div');
            row.className = 'test-case-row pass';
            row.innerHTML = `<span>✓ ${event.test}</span><span>${event.durationMs}ms</span>`;
            suiteData.el.querySelector('.suite-tests')?.appendChild(row);
          }
        } else if (event.type === 'test:fail') {
          const suiteData = suitesMap.get(event.suite);
          failuresList.push({
            suite: event.suite,
            test: event.test,
            durationMs: event.durationMs,
            error: event.error,
          });
          if (suiteData) {
            suiteData.hasFailure = true;
            const header = suiteData.el.querySelector('.suite-header');
            if (header) header.classList.add('has-failures');
            const badge = suiteData.el.querySelector('.suite-count');
            if (badge) {
              badge.textContent = 'has failures';
              badge.className = 'suite-count badge badge-rose';
            }
  
            const row = document.createElement('div');
            row.className = 'test-case-row fail';
            const errorText = event.error ? (event.error.message || String(event.error)) : 'Assertion error';
            const stackText = event.error?.stack ? event.error.stack : '';
            row.innerHTML = `
              <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
                <span style="font-weight: 700;">✗ ${event.test}</span>
                <span class="badge badge-rose">FAIL (${event.durationMs}ms)</span>
              </div>
              <div class="test-error-box">${errorText}${stackText ? '\n' + stackText : ''}</div>
            `;
            suiteData.el.querySelector('.suite-tests')?.appendChild(row);
          }
        }
      });
  
      // Update Final Metrics
      if (metricSuites) metricSuites.textContent = results.suitesCount;
      if (metricPassed) metricPassed.textContent = results.passed;
      if (metricFailed) metricFailed.textContent = results.failed;
      if (metricAssertions) metricAssertions.textContent = results.totalAssertions;
      if (metricDuration) metricDuration.textContent = `${results.duration || 0}ms`;
      if (progressFill) progressFill.style.width = '100%';
  
      // Mark passing badges completed
      suitesMap.forEach(suiteData => {
        if (!suiteData.hasFailure) {
          const badge = suiteData.el.querySelector('.suite-count');
          if (badge) {
            badge.textContent = 'passed';
            badge.className = 'suite-count badge badge-emerald';
          }
        }
      });
  
      // Prepend Master Summary Banner at top of outputStream
      const summaryBanner = document.createElement('div');
      if (results.failed === 0) {
        summaryBanner.className = 'test-summary-banner success';
        summaryBanner.innerHTML = `
          <span style="font-size: 1.6rem;">✨</span>
          <div>
            <div style="font-size: 1.1rem; font-weight: 800;">ALL ${results.passed} TESTS PASSED (0 FAILED)</div>
            <div style="font-size: 0.84rem; opacity: 0.9;">
              Zero regressions across ${results.suitesCount} suites with ${results.totalAssertions} assertions in ${results.duration || 0}ms.
            </div>
          </div>
        `;
        audioFX.playVictory();
        showToast(`All ${results.passed} tests passed!`, 'success');
      } else {
        summaryBanner.className = 'test-summary-banner failure';
        summaryBanner.innerHTML = `
          <span style="font-size: 1.6rem;">⚠️</span>
          <div>
            <div style="font-size: 1.1rem; font-weight: 800;">TEST SUITE FAILED: ${results.failed} Failure(s) Detected</div>
            <div style="font-size: 0.84rem; opacity: 0.9;">
              ${results.passed} passed, ${results.failed} failed out of ${results.passed + results.failed} tests.
            </div>
          </div>
        `;
        if (audioFX.playDamage) audioFX.playDamage();
        showToast(`${results.failed} test(s) failed!`, 'error');
      }
      outputStream.insertBefore(summaryBanner, outputStream.firstChild);
  
    } catch (err) {
      console.error(err);
      showToast('Error during test execution: ' + err.message, 'error');
    } finally {
      btnRunTests.disabled = false;
      btnRunTests.textContent = '▶ Run All Tests in Browser';
    }
  });
  
  // -------------------------------------------------------------
  // 3. DIAGNOSTICS & BUG REPORTING BUNDLE
  // -------------------------------------------------------------
  const boxDiagnostics = document.getElementById('box-diagnostics');
  const btnCopyDiagnostics = document.getElementById('btn-copy-diagnostics');
  
  function gatherDiagnostics() {
    const audioCtxSupported = typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext);
    const canvasSupported = Boolean(document.createElement('canvas').getContext('2d'));
    const ls = typeof localStorage !== 'undefined';
  
    const bundle = {
      engineVersion: ENGINE_VERSION,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
      screen: {
        width: window.innerWidth,
        height: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio || 1,
      },
      capabilities: {
        canvas2d: canvasSupported,
        webAudio: audioCtxSupported,
        soundMuted: audioFX.isMuted(),
        localStorage: ls,
      },
      storage: {
        campaignLevelsCompleted: Object.keys(JSON.parse(localStorage.getItem('casual_maze_campaign_progress') || '{}')).length,
        hasCustomLevel: Boolean(localStorage.getItem('casual_maze_custom_maze')),
      },
    };
  
    return bundle;
  }
  
  const currentDiagBundle = gatherDiagnostics();
  if (boxDiagnostics) {
    boxDiagnostics.textContent = JSON.stringify(currentDiagBundle, null, 2);
  }
  
  btnCopyDiagnostics?.addEventListener('click', async () => {
    audioFX.playClick();
    try {
      await navigator.clipboard.writeText(JSON.stringify(currentDiagBundle, null, 2));
      showToast('Diagnostics bundle copied to clipboard!', 'success');
    } catch {
      showToast('Could not access clipboard.', 'warning');
    }
  });
  
  document.getElementById('btn-copy-save-state')?.addEventListener('click', async () => {
    audioFX.playClick();
    try {
      await StorageManager.copySaveProfileToClipboard();
      showToast('Save state JSON copied to clipboard! Ready to paste into GitHub.', 'success');
    } catch (err) {
      showToast('Failed to copy save state: ' + err.message, 'error');
    }
  });
  
  document.getElementById('btn-download-save-state')?.addEventListener('click', () => {
    audioFX.playClick();
    const filename = StorageManager.downloadSaveFile();
    showToast(`Save file downloaded: ${filename}`, 'success');
  });
}
