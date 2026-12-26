/**
 * Casual Maze Game — Universal Global Settings Modal
 * 
 * Provides audio sliders with live sound preview, perspective toggle,
 * camera rotation transition toggle, controls cheatsheet, and diagnostics access.
 */

import { StorageManager } from '../core/storage.js';
import { AudioFx } from './audio-fx.js';
import { globalEvents } from '../core/events.js';
import { getFeedbackModal } from './feedback-modal.js';
import { ensureSettingsDom } from './settings/settings-template.js';
import {
  startGamepadPolling,
  stopGamepadPolling,
  updateGamepadStatus,
  setGamepadHighlight,
  clearGamepadHighlights,
} from './settings/settings-gamepad-tester.js';

export class SettingsModal {
  constructor() {
    this.modalEl = null;
    this.isOpen = false;
    this.audio = new AudioFx();
    this._gamepadRafId = null;
    this.ensureDom();
  }

  ensureDom() { return ensureSettingsDom(this); }

  bindEvents() {
    if (!this.modalEl) return;

    const closeBtn = this.modalEl.querySelector('#btn-close-settings');
    const doneBtn = this.modalEl.querySelector('#btn-done-settings');
    if (closeBtn) closeBtn.onclick = () => this.close();
    if (doneBtn) doneBtn.onclick = () => this.close();

    // Navigation Tab Switching (BL-107)
    const tabBtns = this.modalEl.querySelectorAll('.settings-tab-btn');
    tabBtns.forEach((btn) => {
      btn.onclick = () => {
        const tabId = btn.getAttribute('data-tab');
        if (tabId) this.switchTab(tabId);
      };
    });

    this.modalEl.onclick = (e) => {
      if (e.target === this.modalEl) this.close();
    };

    // Mute All Checkbox
    const muteAllCb = this.modalEl.querySelector('#setting-mute-all');
    if (muteAllCb) {
      muteAllCb.onchange = () => {
        const isMuted = muteAllCb.checked;
        StorageManager.setSetting('muted', isMuted);
        if (isMuted) {
          this.audio.mute();
        } else {
          this.audio.unmute();
          this.audio.playCollect();
        }
        globalEvents.emit('sound:toggled', { muted: isMuted });
      };
    }

    // Master Volume
    const masterSlider = this.modalEl.querySelector('#setting-vol-master');
    const masterLabel = this.modalEl.querySelector('#setting-vol-master-label');
    if (masterSlider && masterLabel) {
      masterSlider.oninput = () => {
        const val = parseInt(masterSlider.value, 10);
        masterLabel.textContent = `${val}%`;
        this.audio.setMasterVolume(val / 100);
      };
      masterSlider.onchange = () => {
        this.audio.playMove();
      };
    }

    // SFX Volume
    const sfxSlider = this.modalEl.querySelector('#setting-vol-sfx');
    const sfxLabel = this.modalEl.querySelector('#setting-vol-sfx-label');
    if (sfxSlider && sfxLabel) {
      sfxSlider.oninput = () => {
        const val = parseInt(sfxSlider.value, 10);
        sfxLabel.textContent = `${val}%`;
        this.audio.setSfxVolume(val / 100);
      };
      sfxSlider.onchange = () => {
        this.audio.playUnlock();
      };
    }

    // BGM Volume
    const bgmSlider = this.modalEl.querySelector('#setting-vol-bgm');
    const bgmLabel = this.modalEl.querySelector('#setting-vol-bgm-label');
    if (bgmSlider && bgmLabel) {
      bgmSlider.oninput = () => {
        const val = parseInt(bgmSlider.value, 10);
        bgmLabel.textContent = `${val}%`;
        this.audio.setBgmVolume(val / 100);
      };
    }

    // Perspective Selector
    const perspSelect = this.modalEl.querySelector('#setting-perspective-select');
    if (perspSelect) {
      perspSelect.onchange = () => {
        const val = perspSelect.value;
        StorageManager.setSetting('perspective', val);
        globalEvents.emit('perspective:toggled', { mode: val });
      };
    }

    // Smooth Rotation Toggle
    const smoothRotToggle = this.modalEl.querySelector('#setting-smooth-rotation');
    if (smoothRotToggle) {
      smoothRotToggle.onchange = () => {
        StorageManager.setSetting('smooth_rotation', smoothRotToggle.checked);
      };
    }

    // High Contrast Toggle
    const contrastToggle = this.modalEl.querySelector('#setting-high-contrast');
    if (contrastToggle) {
      contrastToggle.onchange = () => {
        StorageManager.setSetting('high_contrast', contrastToggle.checked);
        if (typeof document !== 'undefined') {
          document.body.classList.toggle('high-contrast-mode', contrastToggle.checked);
        }
      };
    }

    // Atmospheric Weather Particles Toggle (BL-172)
    const weatherToggle = this.modalEl.querySelector('#setting-weather-particles');
    if (weatherToggle) {
      weatherToggle.onchange = () => {
        const enabled = weatherToggle.checked;
        StorageManager.setSetting('weatherParticles', enabled);
        globalEvents.emit('weather:toggled', { enabled });
      };
    }

    // Note & Lore Presentation Mode (BL-81)
    const noteModeSelect = this.modalEl.querySelector('#setting-note-mode-select');
    if (noteModeSelect) {
      noteModeSelect.onchange = () => {
        const mode = noteModeSelect.value;
        StorageManager.setSetting('note_display_mode', mode);
        globalEvents.emit('settings:note_mode_changed', { mode });
      };
    }

    // Movement Keybinding Scheme Selector (Issue #63, BL-100)
    const keybindingSelect = this.modalEl.querySelector('#setting-keybinding-select');
    if (keybindingSelect) {
      keybindingSelect.onchange = () => {
        const preset = keybindingSelect.value;
        StorageManager.setSetting('keybinding_preset', preset);
        this._updateControlsCardLabels(preset, mouseModeSelect ? mouseModeSelect.value : 'click_path');
        globalEvents.emit('settings:controls_changed', {
          keybindingPreset: preset,
          mouseMoveMode: mouseModeSelect ? mouseModeSelect.value : 'click_path',
        });
      };
    }

    // Pointer Movement Mode Selector (Issue #63, BL-100)
    const mouseModeSelect = this.modalEl.querySelector('#setting-mouse-mode-select');
    if (mouseModeSelect) {
      mouseModeSelect.onchange = () => {
        const mode = mouseModeSelect.value;
        StorageManager.setSetting('mouse_move_mode', mode);
        this._updateControlsCardLabels(keybindingSelect ? keybindingSelect.value : 'wasd_arrows', mode);
        globalEvents.emit('settings:controls_changed', {
          keybindingPreset: keybindingSelect ? keybindingSelect.value : 'wasd_arrows',
          mouseMoveMode: mode,
        });
      };
    }

    // Hotkeys & Simple Keyboard Mode Toggles
    const hotkeysToggle = this.modalEl.querySelector('#setting-hotkeys-toggle');
    const simpleModeCb = this.modalEl.querySelector('#setting-simple-mode');

    if (hotkeysToggle) {
      hotkeysToggle.onchange = () => {
        const enabled = hotkeysToggle.checked;
        StorageManager.setSetting('hotkeys_enabled', enabled);
        StorageManager.setSetting('simple_keyboard_mode', !enabled);
        if (simpleModeCb) simpleModeCb.checked = !enabled;
        globalEvents.emit('hotkeys:toggled', { enabled });
      };
    }

    if (simpleModeCb) {
      simpleModeCb.onchange = () => {
        const simple = simpleModeCb.checked;
        StorageManager.setSetting('simple_keyboard_mode', simple);
        StorageManager.setSetting('hotkeys_enabled', !simple);
        if (hotkeysToggle) hotkeysToggle.checked = !simple;
        globalEvents.emit('hotkeys:toggled', { enabled: !simple });
      };
    }

    // Save Data Export / Import Handlers (BL-53)
    const exportBtn = this.modalEl.querySelector('#btn-settings-export-save');
    const importBtn = this.modalEl.querySelector('#btn-settings-import-save');
    const saveFileInput = this.modalEl.querySelector('#settings-save-file-input');
    const saveMsg = this.modalEl.querySelector('#settings-save-msg');

    if (exportBtn) {
      exportBtn.onclick = () => {
        this.audio.playTabClick?.() || this.audio.playClick();
        const filename = StorageManager.downloadFullBackupFile();
        if (saveMsg) {
          saveMsg.textContent = `📥 Saved to Downloads: ${filename}!`;
          saveMsg.style.color = 'var(--emerald)';
          setTimeout(() => { if (saveMsg.textContent.includes('Saved to Downloads')) saveMsg.textContent = ''; }, 5000);
        }
      };
    }

    const restoreBox = this.modalEl.querySelector('#settings-restore-confirm-box');
    const cancelRestoreBtn = this.modalEl.querySelector('#btn-settings-cancel-restore');
    const confirmRestoreBtn = this.modalEl.querySelector('#btn-settings-confirm-restore');
    let pendingRestoreFile = null;

    const executeRestore = async (file) => {
      try {
        const res = await StorageManager.importSaveFile(file);
        if (saveMsg) {
          saveMsg.textContent = `Restored ${res.stats.campaignLevels} levels, ${res.stats.storyChapters} story chapters!`;
          saveMsg.style.color = 'var(--emerald)';
        }
        this.audio.playVictory?.();
        this.refresh();
      } catch (err) {
        if (saveMsg) {
          saveMsg.textContent = `Import failed: ${err.message}`;
          saveMsg.style.color = 'var(--rose)';
        }
      }
    };

    if (importBtn && saveFileInput) {
      importBtn.onclick = () => {
        this.audio.playTabClick?.() || this.audio.playClick();
        saveFileInput.click();
      };

      saveFileInput.onchange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (restoreBox) {
          pendingRestoreFile = file;
          restoreBox.style.display = 'block';
          if (saveMsg) saveMsg.textContent = '';
          const previewEl = this.modalEl.querySelector('#settings-restore-preview-info');
          if (previewEl && typeof FileReader !== 'undefined') {
            const reader = new FileReader();
            reader.onload = (evt) => {
              try {
                const parsed = JSON.parse(evt.target?.result);
                const meta = parsed.metadata || {};
                const dt = meta.exportedDateFormatted || (parsed.exportedAt ? new Date(parsed.exportedAt).toLocaleDateString() : 'Unknown date');
                const pName = meta.playerName || parsed.profile?.name || 'Explorer';
                const stars = meta.totalStars ?? Object.values(parsed.progress?.campaign || {}).reduce((acc, c) => acc + (c?.medals ? Object.values(c.medals).filter(Boolean).length : 0), 0);
                const lvls = meta.completedLevels ?? Object.keys(parsed.progress?.campaign || {}).length;
                const ver = meta.engineVersion || parsed.schemaVersion || '1.0';
                previewEl.textContent = `📦 Backup: ${dt} • 👤 ${pName} • ⭐ ${stars} Stars • 🏆 ${lvls} Levels • v${ver}`;
                previewEl.style.display = 'block';
              } catch (_) {
                previewEl.style.display = 'none';
              }
            };
            reader.readAsText(file);
          }
        } else {
          // Fallback if restoreBox is not in DOM
          executeRestore(file);
        }
      };

      if (cancelRestoreBtn && restoreBox) {
        cancelRestoreBtn.onclick = () => {
          pendingRestoreFile = null;
          restoreBox.style.display = 'none';
          saveFileInput.value = '';
          const previewEl = this.modalEl.querySelector('#settings-restore-preview-info');
          if (previewEl) previewEl.style.display = 'none';
        };
      }

      if (confirmRestoreBtn && restoreBox) {
        confirmRestoreBtn.onclick = async () => {
          if (!pendingRestoreFile) return;
          const file = pendingRestoreFile;
          pendingRestoreFile = null;
          restoreBox.style.display = 'none';
          saveFileInput.value = '';
          const previewEl = this.modalEl.querySelector('#settings-restore-preview-info');
          if (previewEl) previewEl.style.display = 'none';
          await executeRestore(file);
          updateRollbackVisibility();
        };
      }
    }

    // Rollback Emergency Snapshot Handler (BL-76)
    const rollbackBtn = this.modalEl.querySelector('#btn-settings-rollback-snapshot');
    const updateRollbackVisibility = () => {
      if (!rollbackBtn) return;
      const snapshot = StorageManager.getEmergencySnapshot();
      rollbackBtn.style.display = snapshot ? 'block' : 'none';
    };
    updateRollbackVisibility();

    if (rollbackBtn) {
      rollbackBtn.onclick = () => {
        try {
          const res = StorageManager.rollbackEmergencySnapshot();
          if (saveMsg) {
            saveMsg.textContent = `↩️ Reverted to previous save state (${res.stats.campaignLevels} levels)!`;
            saveMsg.style.color = 'var(--emerald)';
          }
          this.audio.playVictory?.();
          this.refresh();
          updateRollbackVisibility();
        } catch (err) {
          if (saveMsg) {
            saveMsg.textContent = `Rollback failed: ${err.message}`;
            saveMsg.style.color = 'var(--rose)';
          }
        }
      };
    }

    // Reset Progress Confirmation Logic
    const resetBtn = this.modalEl.querySelector('#btn-settings-reset-save');
    const resetBox = this.modalEl.querySelector('#settings-reset-confirm-box');
    const cancelResetBtn = this.modalEl.querySelector('#btn-settings-cancel-reset');
    const confirmResetBtn = this.modalEl.querySelector('#btn-settings-confirm-reset');

    if (resetBtn && resetBox) {
      resetBtn.onclick = () => {
        resetBox.style.display = 'block';
        resetBtn.style.display = 'none';
      };
      cancelResetBtn.onclick = () => {
        resetBox.style.display = 'none';
        resetBtn.style.display = 'block';
      };
      confirmResetBtn.onclick = () => {
        StorageManager.resetAllProgress();
        resetBox.style.display = 'none';
        resetBtn.style.display = 'block';
        if (saveMsg) {
          saveMsg.textContent = 'All game progress has been reset.';
          saveMsg.style.color = 'var(--rose)';
        }
        this.audio.playClick?.();
        this.refresh();
        updateRollbackVisibility();
      };
    }

    // Feedback & Bug Reporting Modal Trigger (BL-69, BL-70)
    const feedbackBtn = this.modalEl.querySelector('#btn-settings-open-feedback');
    if (feedbackBtn) {
      feedbackBtn.onclick = () => {
        this.close();
        getFeedbackModal().open({ pageTitle: 'Game Settings' });
      };
    }

    document.addEventListener('keydown', (e) => {
      if (this.isOpen && e.key === 'Escape') {
        this.close();
      }
    });
  }

  refresh() {
    if (!this.modalEl) return;

    const isMuted = StorageManager.getSetting('muted', false);
    const volMaster = Math.round(StorageManager.getSetting('volume_master', 0.8) * 100);
    const volSfx = Math.round(StorageManager.getSetting('volume_sfx', 0.85) * 100);
    const volBgm = Math.round(StorageManager.getSetting('volume_bgm', 0.5) * 100);
    const perspective = StorageManager.getSetting('perspective', 'angled');
    const smoothRot = StorageManager.getSetting('smooth_rotation', true);
    const highContrast = StorageManager.getSetting('high_contrast', false);
    const noteMode = StorageManager.getSetting('note_display_mode', 'modal');
    const hotkeysEnabled = StorageManager.getSetting('hotkeys_enabled', true);
    const simpleMode = StorageManager.getSetting('simple_keyboard_mode', false);
    const effectiveHotkeys = hotkeysEnabled && !simpleMode;

    const muteAllCb = this.modalEl.querySelector('#setting-mute-all');
    const masterSlider = this.modalEl.querySelector('#setting-vol-master');
    const masterLabel = this.modalEl.querySelector('#setting-vol-master-label');
    const sfxSlider = this.modalEl.querySelector('#setting-vol-sfx');
    const sfxLabel = this.modalEl.querySelector('#setting-vol-sfx-label');
    const bgmSlider = this.modalEl.querySelector('#setting-vol-bgm');
    const bgmLabel = this.modalEl.querySelector('#setting-vol-bgm-label');
    const perspSelect = this.modalEl.querySelector('#setting-perspective-select');
    const smoothRotToggle = this.modalEl.querySelector('#setting-smooth-rotation');
    const contrastToggle = this.modalEl.querySelector('#setting-high-contrast');
    const weatherToggle = this.modalEl.querySelector('#setting-weather-particles');
    const noteModeSelect = this.modalEl.querySelector('#setting-note-mode-select');
    const hotkeysToggleEl = this.modalEl.querySelector('#setting-hotkeys-toggle');
    const simpleModeCbEl = this.modalEl.querySelector('#setting-simple-mode');

    if (muteAllCb) muteAllCb.checked = isMuted;
    if (masterSlider) masterSlider.value = volMaster;
    if (masterLabel) masterLabel.textContent = `${volMaster}%`;
    if (sfxSlider) sfxSlider.value = volSfx;
    if (sfxLabel) sfxLabel.textContent = `${volSfx}%`;
    if (bgmSlider) bgmSlider.value = volBgm;
    if (bgmLabel) bgmLabel.textContent = `${volBgm}%`;
    if (perspSelect) perspSelect.value = perspective;
    if (smoothRotToggle) smoothRotToggle.checked = smoothRot;
    if (weatherToggle) weatherToggle.checked = StorageManager.getSetting('weatherParticles', true) !== false;

    if (noteModeSelect) noteModeSelect.value = noteMode;
    if (hotkeysToggleEl) hotkeysToggleEl.checked = effectiveHotkeys;
    if (simpleModeCbEl) simpleModeCbEl.checked = !effectiveHotkeys;

    const keybindingPreset = StorageManager.getSetting('keybinding_preset', 'wasd_arrows');
    const mouseMoveMode = StorageManager.getSetting('mouse_move_mode', 'click_path');

    const keybindingSelect = this.modalEl.querySelector('#setting-keybinding-select');
    const mouseModeSelect = this.modalEl.querySelector('#setting-mouse-mode-select');

    if (keybindingSelect) keybindingSelect.value = keybindingPreset;
    if (mouseModeSelect) mouseModeSelect.value = mouseMoveMode;
    this._updateControlsCardLabels(keybindingPreset, mouseMoveMode);
  }

  _updateControlsCardLabels(keybindingPreset, mouseMoveMode) {
    if (!this.modalEl) return;
    const moveKeysLabel = this.modalEl.querySelector('#settings-move-keys-label');
    const mouseModeLabel = this.modalEl.querySelector('#settings-mouse-mode-label');

    if (moveKeysLabel) {
      if (keybindingPreset === 'arrows_only') {
        moveKeysLabel.innerHTML = '<kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Arrows</kbd> : Move Explorer';
      } else if (keybindingPreset === 'esdf') {
        moveKeysLabel.innerHTML = '<kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">ESDF</kbd> : Move Explorer';
      } else if (keybindingPreset === 'azerty') {
        moveKeysLabel.innerHTML = '<kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">ZQSD</kbd> / <kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Arrows</kbd> : Move Explorer';
      } else if (keybindingPreset === 'numpad') {
        moveKeysLabel.innerHTML = '<kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Numpad 8462</kbd> / <kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Arrows</kbd> : Move';
      } else {
        moveKeysLabel.innerHTML = '<kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">WASD</kbd> / <kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Arrows</kbd> : Move Explorer';
      }
    }

    if (mouseModeLabel) {
      if (mouseMoveMode === 'drag_only') {
        mouseModeLabel.innerHTML = '<kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Drag / Swipe</kbd> : Drag to Steer (Tapping Ignored)';
      } else if (mouseMoveMode === 'disabled') {
        mouseModeLabel.innerHTML = '<kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Pointer Move</kbd> : Disabled (Keys/Gamepad Only)';
      } else {
        mouseModeLabel.innerHTML = '<kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Click / Tap</kbd> : Click to Move &amp; Interact';
      }
    }
  }

  /**
   * Switch the active settings category tab
   * @param {string} tabId 'audio' | 'display' | 'controls' | 'save' | 'diagnostics'
   */
  switchTab(tabId) {
    if (!this.modalEl) return;
    this._activeTab = tabId;

    const tabBtns = this.modalEl.querySelectorAll('.settings-tab-btn');
    tabBtns.forEach((btn) => {
      const match = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-selected', match ? 'true' : 'false');
    });

    const panels = this.modalEl.querySelectorAll('.settings-tab-panel');
    panels.forEach((panel) => {
      const match = panel.id === `settings-panel-${tabId}`;
      panel.classList.toggle('active', match);
    });
  }

  open(targetTab = null) {
    this.ensureDom();
    try {
      this.refresh();
      if (targetTab) {
        this.switchTab(targetTab);
      } else if (this._activeTab) {
        this.switchTab(this._activeTab);
      }
    } catch (err) {
      console.warn('[MazeGame:SettingsModal] Non-fatal refresh warning on open:', err);
    }
    if (this.modalEl) {
      this.modalEl.style.display = 'flex';
      this.modalEl.classList.add('active');
      if (typeof document !== 'undefined') {
        document.body.classList.add('modal-open');
      }
      this.isOpen = true;
      this._startGamepadPolling();
    }
  }

  close() {
    this._stopGamepadPolling();
    if (this.modalEl) {
      this.modalEl.style.display = 'none';
      this.modalEl.classList.remove('active');
      if (typeof document !== 'undefined') {
        const remainingActive = document.querySelector('.modal-backdrop.active');
        if (!remainingActive) {
          document.body.classList.remove('modal-open');
        }
      }
      this.isOpen = false;
    }
  }

  _startGamepadPolling() { return startGamepadPolling(this); }
  _stopGamepadPolling() { return stopGamepadPolling(this); }
  _updateGamepadStatus() { return updateGamepadStatus(this); }
  _setHighlight(el, active) { return setGamepadHighlight(this, el, active); }
  _clearGamepadHighlights() { return clearGamepadHighlights(this); }
}
