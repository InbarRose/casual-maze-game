/**
 * Settings Modal DOM Template Builder (BL-136, ADR-007)
 */

export function ensureSettingsDom(modalInstance) {
  if (typeof document === 'undefined') return;

  let existing = document.getElementById('settings-modal');
  if (existing) {
    modalInstance.modalEl = existing;
    return;
  }

  const modal = document.createElement('div');
  modal.id = 'settings-modal';
  modal.className = 'modal-backdrop';
  modal.style.display = 'none';

  modalInstance._activeTab = 'audio';

  modal.innerHTML = `
    <div class="modal-card settings-card" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 0.6rem;">
          <span style="font-size: 1.5rem;">⚙️</span>
          <h3 id="settings-modal-title" style="margin: 0; font-size: 1.25rem;">Game Settings</h3>
        </div>
        <button type="button" class="btn-close" id="btn-close-settings" title="Close Settings (Esc)">&times;</button>
      </div>

      <!-- Categorized Navigation Tab Bar (BL-107) -->
      <nav class="settings-tab-bar" id="settings-tab-bar" role="tablist" aria-label="Settings Categories">
        <button type="button" class="settings-tab-btn active" role="tab" aria-selected="true" data-tab="audio" id="tab-btn-audio">
          🔊 <span>Audio</span>
        </button>
        <button type="button" class="settings-tab-btn" role="tab" aria-selected="false" data-tab="display" id="tab-btn-display">
          🎥 <span>Display</span>
        </button>
        <button type="button" class="settings-tab-btn" role="tab" aria-selected="false" data-tab="controls" id="tab-btn-controls">
          🎮 <span>Controls</span>
        </button>
        <button type="button" class="settings-tab-btn" role="tab" aria-selected="false" data-tab="save" id="tab-btn-save">
          💾 <span>Save Data</span>
        </button>
        <button type="button" class="settings-tab-btn" role="tab" aria-selected="false" data-tab="diagnostics" id="tab-btn-diagnostics">
          🔬 <span>Support</span>
        </button>
      </nav>

      <div class="modal-body" style="display: flex; flex-direction: column; gap: 1rem; max-height: 60vh; overflow-y: auto; padding-right: 0.3rem;">
        
        <!-- Section 1: Audio & Sound -->
        <div class="settings-group settings-tab-panel active" id="settings-panel-audio" role="tabpanel" aria-labelledby="tab-btn-audio" style="background: rgba(0, 0, 0, 0.25); padding: 0.9rem 1.1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass);">
          <div style="font-size: 0.8rem; color: var(--accent); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.8rem; display: flex; justify-content: space-between; align-items: center;">
            <span>🔊 Audio & Procedural Sound FX</span>
            <label style="display: flex; align-items: center; gap: 0.4rem; font-size: 0.78rem; text-transform: none; color: var(--text-muted); cursor: pointer;">
              <input type="checkbox" id="setting-mute-all" /> Mute All
            </label>
          </div>

          <!-- Master Volume -->
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.65rem;">
            <label for="setting-vol-master" style="font-size: 0.85rem; font-weight: 600;">Master Volume</label>
            <div style="display: flex; align-items: center; gap: 0.7rem; width: 60%;">
              <input type="range" id="setting-vol-master" min="0" max="100" value="80" style="flex: 1;" />
              <span id="setting-vol-master-label" style="font-size: 0.8rem; font-family: var(--font-mono); width: 35px; text-align: right;">80%</span>
            </div>
          </div>

          <!-- Sound Effects Volume -->
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.65rem;">
            <label for="setting-vol-sfx" style="font-size: 0.85rem; font-weight: 600;">Sound Effects (SFX)</label>
            <div style="display: flex; align-items: center; gap: 0.7rem; width: 60%;">
              <input type="range" id="setting-vol-sfx" min="0" max="100" value="85" style="flex: 1;" />
              <span id="setting-vol-sfx-label" style="font-size: 0.8rem; font-family: var(--font-mono); width: 35px; text-align: right;">85%</span>
            </div>
          </div>

          <!-- BGM Volume -->
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <label for="setting-vol-bgm" style="font-size: 0.85rem; font-weight: 600;">Ambient Music (BGM)</label>
            <div style="display: flex; align-items: center; gap: 0.7rem; width: 60%;">
              <input type="range" id="setting-vol-bgm" min="0" max="100" value="50" style="flex: 1;" />
              <span id="setting-vol-bgm-label" style="font-size: 0.8rem; font-family: var(--font-mono); width: 35px; text-align: right;">50%</span>
            </div>
          </div>
        </div>

        <!-- Section 2: Display & Perspective -->
        <div class="settings-group settings-tab-panel" id="settings-panel-display" role="tabpanel" aria-labelledby="tab-btn-display" style="background: rgba(0, 0, 0, 0.25); padding: 0.9rem 1.1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass);">
          <div style="font-size: 0.8rem; color: var(--gold); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.8rem;">
            🎥 Camera & View Perspective
          </div>

          <!-- Perspective Mode -->
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.8rem;">
            <div>
              <div style="font-size: 0.85rem; font-weight: 600;">Default Perspective</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Choose between 2.5D angled depth or flat retro 2D</div>
            </div>
            <select id="setting-perspective-select" class="select-field" style="padding: 0.35rem 0.6rem; font-size: 0.85rem; font-weight: 600;">
              <option value="angled">🏰 2.5D Angled View</option>
              <option value="topdown">🗺️ Flat Top-Down</option>
            </select>
          </div>

          <!-- Smooth Camera Rotation -->
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.8rem;">
            <div>
              <div style="font-size: 0.85rem; font-weight: 600;">Smooth Camera Rotation</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Animate world rotation easing [Q/C]</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="setting-smooth-rotation" checked />
              <span class="slider"></span>
            </label>
          </div>

          <!-- High Contrast Mode -->
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <div>
              <div style="font-size: 0.85rem; font-weight: 600;">High Contrast Grid</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Sharpen maze floor contrast & wall outlines</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="setting-high-contrast" />
              <span class="slider"></span>
            </label>
          </div>

          <!-- Atmospheric Weather Particles (BL-172) -->
          <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 0.8rem;">
            <div>
              <div style="font-size: 0.85rem; font-weight: 600;">Weather Particles</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Subtle snow, embers, spores &amp; dust (respects reduced motion)</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="setting-weather-particles" checked />
              <span class="slider"></span>
            </label>
          </div>

          <!-- Note & Lore Presentation Mode (BL-81) -->
          <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 0.8rem; padding-top: 0.75rem; border-top: 1px solid rgba(255,255,255,0.06);">
            <div>
              <div style="font-size: 0.85rem; font-weight: 600;">Note &amp; Lore Presentation</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Card popup modal or clean activity feed stream</div>
            </div>
            <select id="setting-note-mode-select" class="select-field" style="padding: 0.35rem 0.6rem; font-size: 0.85rem; font-weight: 600;">
              <option value="modal">📜 Card Modal Popup</option>
              <option value="feed_only">💬 Activity Feed Stream</option>
            </select>
          </div>
        </div>

        <!-- Section 3: Keyboard & Navigation Controls -->
        <div class="settings-group settings-tab-panel" id="settings-panel-controls" role="tabpanel" aria-labelledby="tab-btn-controls" style="background: rgba(0, 0, 0, 0.25); padding: 0.9rem 1.1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass);">
          <div style="font-size: 0.8rem; color: var(--emerald); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.8rem; display: flex; justify-content: space-between; align-items: center;">
            <span>🎮 Controls & Navigation</span>
            <label style="display: flex; align-items: center; gap: 0.4rem; font-size: 0.78rem; text-transform: none; color: var(--text-muted); cursor: pointer;">
              <input type="checkbox" id="setting-simple-mode" /> Simple Keyboard Mode
            </label>
          </div>

          <!-- Movement Keybinding Scheme (Issue #63, BL-100) -->
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.85rem; padding-bottom: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.06);">
            <div>
              <div style="font-size: 0.85rem; font-weight: 600;">Keyboard Movement Keys</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Choose your preferred directional key scheme</div>
            </div>
            <select id="setting-keybinding-select" style="background: rgba(0,0,0,0.5); border: 1px solid var(--border-glass); border-radius: var(--radius-sm); color: var(--text); padding: 0.35rem 0.65rem; font-size: 0.82rem; outline: none; cursor: pointer;">
              <option value="wasd_arrows">WASD &amp; Arrow Keys</option>
              <option value="arrows_only">Arrow Keys Only</option>
              <option value="esdf">ESDF (Touch Typist)</option>
              <option value="azerty">AZERTY (ZQSD)</option>
              <option value="numpad">Numpad (8462 / Arrows)</option>
            </select>
          </div>

          <!-- Mouse / Touch Pointer Movement Mode (Issue #63, BL-100) -->
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.85rem; padding-bottom: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.06);">
            <div>
              <div style="font-size: 0.85rem; font-weight: 600;">Mouse &amp; Tap Navigation</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Configure how floor clicks/taps move your explorer</div>
            </div>
            <select id="setting-mouse-mode-select" style="background: rgba(0,0,0,0.5); border: 1px solid var(--border-glass); border-radius: var(--radius-sm); color: var(--text); padding: 0.35rem 0.65rem; font-size: 0.82rem; outline: none; cursor: pointer;">
              <option value="click_path">Click / Tap: Pathfinding (Default)</option>
              <option value="drag_only">Drag / Swipe Steering Only</option>
              <option value="disabled">Disabled (Keys / Gamepad Only)</option>
            </select>
          </div>

          <!-- Enable Single-Letter Hotkeys Toggle -->
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.85rem; padding-bottom: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.06);">
            <div>
              <div style="font-size: 0.85rem; font-weight: 600;">Enable Single-Letter Hotkeys</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Allow Q/C (Rotate), T (Restart), M (Map), V (3D), L (Log)</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="setting-hotkeys-toggle" checked />
              <span class="slider"></span>
            </label>
          </div>

          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem; font-size: 0.8rem;">
            <div id="settings-move-keys-label"><kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">WASD</kbd> / <kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Arrows</kbd> : Move Explorer</div>
            <div id="settings-mouse-mode-label"><kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Click / Tap</kbd> : Click to Move &amp; Interact</div>
            <div><kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Q</kbd> / <kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">C</kbd> : Rotate Camera 90°</div>
            <div><kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">E</kbd> / <kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Space</kbd> : Examine / Interact</div>
            <div><kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">V</kbd> : Toggle 2.5D / Top-Down</div>
            <div><kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">L</kbd> : Activity Log &amp; Replay</div>
            <div><kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">M</kbd> : Minimap &amp; Free-Pan</div>
            <div><kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">T</kbd> : Restart Level (Confirm)</div>
            <div><kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">P</kbd> / <kbd style="background: #1e293b; padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); border: 1px solid #334155;">Esc</kbd> : Pause / In-Game Menu</div>
          </div>

          <!-- Gamepad Controller Layout & Live Input Tester (BL-70) -->
          <details id="settings-gamepad-details" style="margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px solid rgba(255,255,255,0.06);">
            <summary style="font-size: 0.82rem; font-weight: 600; color: var(--accent); cursor: pointer; user-select: none; display: flex; align-items: center; justify-content: space-between;">
              <span>🎮 Controller Guide &amp; Live Input Tester</span>
              <span id="gamepad-connection-badge" style="font-size: 0.72rem; padding: 2px 7px; border-radius: 12px; background: rgba(148, 163, 184, 0.15); color: var(--text-muted); font-weight: 500;">No Gamepad</span>
            </summary>

            <div style="margin-top: 0.75rem; display: flex; flex-direction: column; gap: 0.6rem;">
              <div id="gamepad-info-banner" style="font-size: 0.75rem; font-family: var(--font-mono); background: #070b12; padding: 0.5rem 0.7rem; border-radius: 4px; border: 1px solid var(--border-glass); color: var(--text-muted);">
                Connect any standard controller (Xbox, PlayStation, Generic USB/Bluetooth) and press any button.
              </div>

              <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.4rem; font-size: 0.78rem;">
                <div id="gp-btn-stick" class="gp-indicator" style="padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">
                  <kbd style="font-family: var(--font-mono); font-size: 0.75rem;">L-Stick / D-Pad</kbd> : Move Explorer
                </div>
                <div id="gp-btn-a" class="gp-indicator" style="padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">
                  <kbd style="font-family: var(--font-mono); font-size: 0.75rem;">A / ✕ (Btn 0)</kbd> : Interact / Inspect [E]
                </div>
                <div id="gp-btn-b" class="gp-indicator" style="padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">
                  <kbd style="font-family: var(--font-mono); font-size: 0.75rem;">B / ◯ (Btn 1)</kbd> : Pause / Back [Esc]
                </div>
                <div id="gp-btn-x" class="gp-indicator" style="padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">
                  <kbd style="font-family: var(--font-mono); font-size: 0.75rem;">X / ▢ (Btn 2)</kbd> : View Mode [V]
                </div>
                <div id="gp-btn-lb" class="gp-indicator" style="padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">
                  <kbd style="font-family: var(--font-mono); font-size: 0.75rem;">LB (Btn 4)</kbd> : Rotate Left [Q]
                </div>
                <div id="gp-btn-rb" class="gp-indicator" style="padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">
                  <kbd style="font-family: var(--font-mono); font-size: 0.75rem;">RB (Btn 5)</kbd> : Rotate Right [C]
                </div>
                <div id="gp-btn-select" class="gp-indicator" style="padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">
                  <kbd style="font-family: var(--font-mono); font-size: 0.75rem;">Select (Btn 8)</kbd> : Map / Pan [M]
                </div>
                <div id="gp-btn-start" class="gp-indicator" style="padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">
                  <kbd style="font-family: var(--font-mono); font-size: 0.75rem;">Start (Btn 9)</kbd> : Pause Menu
                </div>
              </div>

              <div id="gamepad-live-monitor" style="display: none; font-size: 0.72rem; font-family: var(--font-mono); background: rgba(0,0,0,0.4); border-radius: 4px; padding: 0.4rem 0.6rem; color: #38bdf8; justify-content: space-between; align-items: center;">
                <span id="gamepad-active-btns">Active: None</span>
                <span id="gamepad-active-axes">Stick: (0.00, 0.00)</span>
              </div>
            </div>
          </details>
        </div>

        <!-- Section 4: Save Data Backup & Cloudless Sync (BL-53) -->
        <div class="settings-group settings-tab-panel" id="settings-panel-save" role="tabpanel" aria-labelledby="tab-btn-save" style="background: rgba(0, 0, 0, 0.25); padding: 0.9rem 1.1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass);">
          <div style="font-size: 0.8rem; color: var(--gold); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.6rem;">
            <span>💾 Save Data &amp; Profile Backup</span>
          </div>
          <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
            <button type="button" id="btn-settings-export-save" class="btn btn-secondary btn-sm" style="flex: 1; min-width: 140px;" title="Export all progress, stars, medals, and settings to a JSON file">📥 Backup Save (.json)</button>
            <button type="button" id="btn-settings-import-save" class="btn btn-secondary btn-sm" style="flex: 1; min-width: 140px;" title="Restore all progress from a JSON backup file">📤 Restore Save (.json)</button>
            <input type="file" id="settings-save-file-input" accept=".json" style="display: none;" />
          </div>
          <div id="settings-restore-confirm-box" style="display: none; background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 6px; padding: 0.6rem; font-size: 0.75rem; color: var(--text); margin-top: 0.4rem;">
            <div style="margin-bottom: 0.3rem; font-weight: 600; color: #bae6fd;">⚠️ Restoring this backup will replace current progress, stars, and medals. Continue?</div>
            <div id="settings-restore-preview-info" style="display: none; font-family: var(--font-mono); font-size: 0.72rem; opacity: 0.9; margin-bottom: 0.4rem; color: #e0f2fe; background: rgba(0,0,0,0.25); padding: 4px 6px; border-radius: 4px;"></div>
            <div style="display: flex; gap: 0.5rem; justify-content: flex-end;">
              <button type="button" id="btn-settings-cancel-restore" class="btn btn-secondary btn-xs" style="padding: 3px 8px;">Cancel</button>
              <button type="button" id="btn-settings-confirm-restore" class="btn btn-primary btn-xs" style="padding: 3px 8px;">Confirm Restore</button>
            </div>
          </div>
          <button type="button" id="btn-settings-rollback-snapshot" class="btn btn-secondary btn-xs" style="display: none; width: 100%; margin-top: 0.4rem; color: #38bdf8; border-color: rgba(56, 189, 248, 0.3);" title="Undo previous restore and revert to emergency snapshot">
            ↩️ Undo Last Restore (Revert to Snapshot)
          </button>
          <div id="settings-save-msg" style="font-size: 0.78rem; min-height: 1.1rem; margin-top: 0.4rem; color: var(--emerald); text-align: center;"></div>

          <!-- Destructive Action: Reset Progress with Confirmation -->
          <div style="margin-top: 0.8rem; padding-top: 0.75rem; border-top: 1px solid rgba(255,255,255,0.06); display: flex; flex-direction: column; gap: 0.4rem;">
            <button type="button" id="btn-settings-reset-save" class="btn btn-secondary btn-sm" style="color: var(--rose, #f43f5e); border-color: rgba(244, 63, 94, 0.3); font-size: 0.75rem; width: 100%;" title="Reset all progress, stars, and medals">
              🗑️ Reset All Progress
            </button>
            <div id="settings-reset-confirm-box" style="display: none; background: rgba(244, 63, 94, 0.1); border: 1px solid rgba(244, 63, 94, 0.3); border-radius: 6px; padding: 0.6rem; font-size: 0.75rem; color: var(--text);">
              <div style="margin-bottom: 0.5rem; font-weight: 600; color: #fecdd3;">⚠️ Are you sure? All stars, medals, and campaign completions will be permanently erased.</div>
              <div style="display: flex; gap: 0.5rem; justify-content: flex-end;">
                <button type="button" id="btn-settings-cancel-reset" class="btn btn-secondary btn-xs" style="padding: 3px 8px;">Cancel</button>
                <button type="button" id="btn-settings-confirm-reset" class="btn btn-danger btn-xs" style="padding: 3px 8px; background: #e11d48; border-color: #f43f5e; color: #fff;">Confirm Reset</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Section 5: Diagnostics & Feedback (BL-69, BL-70) -->
        <div class="settings-group settings-tab-panel" id="settings-panel-diagnostics" role="tabpanel" aria-labelledby="tab-btn-diagnostics" style="background: rgba(0, 0, 0, 0.25); padding: 0.9rem 1.1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass); display: flex; flex-direction: column; gap: 0.75rem;">
          <div style="font-size: 0.8rem; color: var(--accent); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">
            🔬 Diagnostics &amp; Support
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
            <div>
              <div style="font-size: 0.85rem; font-weight: 600;">Replay Theater &amp; Test Lab</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Watch level walkthroughs, test runners, and engine diagnostics</div>
            </div>
            <a href="test.html" class="btn btn-secondary btn-sm" style="text-decoration: none;">🧪 Open Lab</a>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap; padding-top: 0.6rem; border-top: 1px solid rgba(255, 255, 255, 0.06);">
            <div>
              <div style="font-size: 0.85rem; font-weight: 600;">Feedback &amp; Bug Reporting</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Export diagnostic telemetry bundle and open GitHub issue</div>
            </div>
            <button type="button" id="btn-settings-open-feedback" class="btn btn-primary btn-sm" style="display: flex; align-items: center; gap: 0.35rem;">
              <span>🐞</span> Send Feedback
            </button>
          </div>
        </div>

      </div>

      <div class="modal-footer" style="display: flex; justify-content: flex-end; border-top: 1px solid var(--border-glass); padding-top: 0.8rem; margin-top: 0.4rem;">
        <button type="button" class="btn btn-primary btn-sm" id="btn-done-settings">Close</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  modalInstance.modalEl = modal;
  modalInstance.bindEvents();
}
