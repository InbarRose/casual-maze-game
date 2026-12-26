/**
 * Profile Modal DOM Template Builder (BL-139, ADR-007)
 */

import { CAMPAIGN_LEVELS } from '../../levels/default-levels.js';

export function ensureProfileDom(modalInstance) {
  if (typeof document === 'undefined') return;

  let existing = document.getElementById('profile-modal');
  if (existing) {
    modalInstance.modalEl = existing;
    return;
  }

  const modal = document.createElement('div');
  modal.id = 'profile-modal';
  modal.className = 'modal-backdrop';
  modal.style.display = 'none';

  modal.innerHTML = `
    <div class="modal-card profile-card" role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 0.6rem;">
          <span id="profile-rank-icon" style="font-size: 1.6rem;">🧭</span>
          <div>
            <h3 id="profile-title" style="margin: 0; font-size: 1.25rem;">Player Profile</h3>
            <div id="profile-rank-title" style="font-size: 0.8rem; color: var(--accent); font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;">Novice Pathfinder</div>
          </div>
        </div>
        <button type="button" class="btn-close" id="btn-close-profile" title="Close Profile (Esc)">&times;</button>
      </div>

      <div class="modal-body" style="display: flex; flex-direction: column; gap: 1.2rem;">
        <!-- Player Identity -->
        <div class="profile-field-group" style="background: rgba(0, 0, 0, 0.25); padding: 0.8rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass);">
          <label for="profile-name-input" style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 0.4rem;">Explorer Codename</label>
          <div style="display: flex; gap: 0.5rem;">
            <input type="text" id="profile-name-input" class="text-input" style="flex: 1; padding: 0.45rem 0.75rem; font-size: 0.95rem; font-weight: 700; background: var(--bg); border: 1px solid var(--card-border); border-radius: var(--radius-sm); color: var(--text);" maxlength="24" placeholder="Explorer" />
            <button type="button" id="btn-save-profile-name" class="btn btn-secondary btn-sm" style="padding: 0.45rem 0.8rem;">Save</button>
          </div>
        </div>

        <!-- Character Visual Customization & Avatar Preview (BL-95, BL-118, Issue #84) -->
        <div class="profile-field-group" style="background: rgba(0, 0, 0, 0.25); padding: 0.8rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem;">
            <label style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin: 0;">Avatar Archetype & Colors</label>
            <span id="profile-customization-badge" style="font-size: 0.75rem; color: var(--accent); font-weight: 700;">Adventurer</span>
          </div>
          
          <div style="display: flex; gap: 1rem; align-items: center; margin-bottom: 0.75rem; flex-wrap: wrap;">
            <!-- Live Avatar Preview Canvas -->
            <div style="width: 80px; height: 80px; background: rgba(15, 23, 42, 0.8); border: 1px solid var(--border-glass-bright); border-radius: 12px; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; flex-shrink: 0; box-shadow: 0 4px 12px rgba(0,0,0,0.4);">
              <canvas id="profile-avatar-canvas" width="80" height="80" style="width: 80px; height: 80px; display: block;"></canvas>
              <span style="position: absolute; bottom: 2px; right: 4px; font-size: 0.65rem; color: var(--text-muted); font-weight: 600;">2.5D</span>
            </div>

            <!-- 8 Preset Avatar Archetypes (Issue #84, BL-118) -->
            <div style="flex: 1; min-width: 220px;">
              <label style="font-size: 0.72rem; color: var(--text-muted); font-weight: 600; display: block; margin-bottom: 0.25rem;">Hero Archetype (8 Presets)</label>
              <div id="profile-archetype-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.35rem;">
                <!-- Populated dynamically via refresh() -->
              </div>
            </div>
          </div>

          <!-- Primary and Secondary Palette Color Pickers -->
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; margin-bottom: 0.5rem;">
            <div>
              <label style="font-size: 0.72rem; color: var(--text-muted); font-weight: 600; display: block; margin-bottom: 0.25rem;">Primary Color</label>
              <div id="profile-primary-color-group" style="display: flex; gap: 0.35rem; flex-wrap: wrap; align-items: center;">
                <!-- Populated dynamically via refresh() -->
              </div>
            </div>
            <div>
              <label style="font-size: 0.72rem; color: var(--text-muted); font-weight: 600; display: block; margin-bottom: 0.25rem;">Secondary Color</label>
              <div id="profile-secondary-color-group" style="display: flex; gap: 0.35rem; flex-wrap: wrap; align-items: center;">
                <!-- Populated dynamically via refresh() -->
              </div>
            </div>
          </div>

          <!-- Detailed Features: Silhouette, Hair, Skin (Preserved for compatibility) -->
          <details style="margin-top: 0.5rem; background: rgba(0, 0, 0, 0.2); border-radius: var(--radius-sm); border: 1px solid rgba(255, 255, 255, 0.08); padding: 0.4rem 0.6rem;">
            <summary style="font-size: 0.72rem; color: var(--text-muted); font-weight: 600; cursor: pointer; user-select: none;">
              Advanced Appearance Details (Hair & Silhouette)
            </summary>
            <div style="display: flex; flex-direction: column; gap: 0.6rem; margin-top: 0.6rem;">
              <div>
                <label style="font-size: 0.7rem; color: var(--text-muted); font-weight: 600; display: block; margin-bottom: 0.2rem;">Silhouette</label>
                <div id="profile-gender-group" style="display: flex; gap: 0.35rem;"></div>
              </div>
              <div>
                <label style="font-size: 0.7rem; color: var(--text-muted); font-weight: 600; display: block; margin-bottom: 0.2rem;">Hair Style</label>
                <div id="profile-hairstyle-group" style="display: flex; gap: 0.35rem; flex-wrap: wrap;"></div>
              </div>
              <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.6rem;">
                <div>
                  <label style="font-size: 0.7rem; color: var(--text-muted); font-weight: 600; display: block; margin-bottom: 0.2rem;">Hair Color</label>
                  <div id="profile-haircolor-group" style="display: flex; gap: 0.35rem; flex-wrap: wrap;"></div>
                </div>
                <div>
                  <label style="font-size: 0.7rem; color: var(--text-muted); font-weight: 600; display: block; margin-bottom: 0.2rem;">Skin Tone</label>
                  <div id="profile-skintone-group" style="display: flex; gap: 0.35rem; flex-wrap: wrap;"></div>
                </div>
              </div>
            </div>
          </details>
        </div>

        <!-- Explorer Wardrobe & Attire (BL-78, CMP-11, CMP-14) -->
        <div class="profile-field-group" style="background: rgba(0, 0, 0, 0.25); padding: 0.8rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
            <label style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin: 0;">Explorer Wardrobe</label>
            <span id="profile-outfit-badge" style="font-size: 0.75rem; color: var(--accent); font-weight: 700;">Classic Pathfinder</span>
          </div>
          <div id="profile-outfit-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem;">
            <!-- Populated dynamically via refresh() -->
          </div>
        </div>

        <!-- Stats Grid -->
        <div class="profile-stats-grid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem;">
          <div class="stat-box" style="background: rgba(0, 0, 0, 0.25); padding: 0.75rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass); text-align: center;">
            <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 600;">Total Stars</div>
            <div id="profile-stars-val" style="font-size: 1.6rem; font-weight: 800; color: var(--gold); margin-top: 0.2rem;">★ 0</div>
          </div>
          <div class="stat-box" style="background: rgba(0, 0, 0, 0.25); padding: 0.75rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass); text-align: center;">
            <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 600;">Campaign Clear</div>
            <div id="profile-campaign-val" style="font-size: 1.6rem; font-weight: 800; color: var(--accent); margin-top: 0.2rem;">0 / ${CAMPAIGN_LEVELS?.length || 40}</div>
          </div>
          <div class="stat-box" style="background: rgba(0, 0, 0, 0.25); padding: 0.75rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass); text-align: center;">
            <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 600;">Story Chapters</div>
            <div id="profile-stories-val" style="font-size: 1.6rem; font-weight: 800; color: var(--purple); margin-top: 0.2rem;">0</div>
          </div>
          <div class="stat-box" style="background: rgba(0, 0, 0, 0.25); padding: 0.75rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass); text-align: center;">
            <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 600;">Architect Folios</div>
            <div id="profile-folios-val" style="font-size: 1.6rem; font-weight: 800; color: #fbbf24; margin-top: 0.2rem;">0 / 40</div>
          </div>
        </div>

        <!-- Architect Codex Quick Link (BL-176) -->
        <div style="background: rgba(251, 191, 36, 0.08); border: 1px solid rgba(251, 191, 36, 0.35); border-radius: var(--radius-md); padding: 0.75rem 1rem; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 0.85rem; font-weight: 700; color: #fbbf24;">The Architect's Lost Codex</div>
            <div style="font-size: 0.72rem; color: var(--text-muted);">Recovered field letters, discovery coordinates &amp; archivist achievements</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-profile-open-codex" style="background: #d97706; border-color: #f59e0b;">📖 Open Codex [J]</button>
        </div>

        <!-- Save Data Management -->
        <div style="background: rgba(0, 0, 0, 0.25); padding: 0.8rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-glass); display: flex; flex-direction: column; gap: 0.6rem;">
          <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">Save Data & Synchronization</div>
          <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
            <button type="button" id="btn-profile-copy-json" class="btn btn-secondary btn-sm" style="flex: 1; min-width: 130px;" title="Copy all progress JSON to clipboard">📋 Copy Save</button>
            <button type="button" id="btn-profile-download" class="btn btn-secondary btn-sm" style="flex: 1; min-width: 130px;" title="Save Game Progress as .json file">💾 Save Progress</button>
            <button type="button" id="btn-profile-import" class="btn btn-secondary btn-sm" style="flex: 1; min-width: 130px;" title="Import saved progress from .json file">📂 Import Save</button>
            <input type="file" id="profile-file-input" accept=".json" style="display: none;" />
          </div>
          <div id="profile-msg-bar" style="font-size: 0.8rem; min-height: 1.2rem; color: var(--emerald); text-align: center;"></div>
        </div>
      </div>

      <div class="modal-footer" style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-glass); padding-top: 0.8rem; margin-top: 0.4rem; flex-wrap: wrap; gap: 0.5rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <button type="button" id="btn-profile-reset" class="btn btn-danger btn-sm" style="opacity: 0.8; font-size: 0.78rem;" title="Reset progress to zero">⚠️ Reset Save</button>
          <div id="profile-reset-confirm-box" style="display: none; background: rgba(244, 63, 94, 0.12); border: 1px solid rgba(244, 63, 94, 0.35); border-radius: 6px; padding: 0.35rem 0.65rem; font-size: 0.75rem; color: var(--text);">
            <span style="font-weight: 600; color: #fecdd3; margin-right: 0.5rem;">⚠️ Reset all progress?</span>
            <button type="button" id="btn-profile-cancel-reset" class="btn btn-secondary btn-xs" style="padding: 2px 7px;">Cancel</button>
            <button type="button" id="btn-profile-confirm-reset" class="btn btn-danger btn-xs" style="padding: 2px 7px; background: #e11d48; margin-left: 0.35rem;">Confirm</button>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-done-profile">Done</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  modalInstance.modalEl = modal;
  modalInstance.bindEvents();
}
