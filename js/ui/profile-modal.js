/**
 * Casual Maze Game — Player Profile & Save Management Modal
 * 
 * Displays player rank, stars, completion stats, display name customization,
 * and 1-click save state backup/restore.
 */

import { StorageManager } from '../core/storage.js';
import { ENGINE_VERSION } from '../core/version.js';
import { EXPLORER_OUTFITS, CHARACTER_CUSTOMIZATION } from '../core/constants.js';
import { CAMPAIGN_LEVELS } from '../levels/default-levels.js';
import { Player } from '../entities/player.js';
import { audioFX } from './audio-fx.js';
import { architectCodexModal } from './architect-codex-modal.js';
import { ensureProfileDom } from './profile/profile-template.js';

export class ProfileModal {
  constructor() {
    this.modalEl = null;
    this.isOpen = false;
    this.ensureDom();
  }

  ensureDom() { return ensureProfileDom(this); }

  bindEvents() {
    if (!this.modalEl) return;

    const closeBtn = this.modalEl.querySelector('#btn-close-profile');
    const doneBtn = this.modalEl.querySelector('#btn-done-profile');
    if (closeBtn) closeBtn.onclick = () => this.close();
    if (doneBtn) doneBtn.onclick = () => this.close();

    this.modalEl.onclick = (e) => {
      if (e.target === this.modalEl) this.close();
    };

    const saveNameBtn = this.modalEl.querySelector('#btn-save-profile-name');
    const nameInput = this.modalEl.querySelector('#profile-name-input');
    if (saveNameBtn && nameInput) {
      saveNameBtn.onclick = () => {
        StorageManager.setPlayerName(nameInput.value);
        this.showMessage('Explorer name updated!', 'var(--emerald)');
        this.refresh();
      };
      nameInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          saveNameBtn.click();
        }
      };
    }

    const copyBtn = this.modalEl.querySelector('#btn-profile-copy-json');
    if (copyBtn) {
      copyBtn.onclick = async () => {
        try {
          await StorageManager.copySaveProfileToClipboard();
          this.showMessage('Save state copied to clipboard!', 'var(--emerald)');
        } catch {
          this.showMessage('Unable to copy to clipboard', 'var(--rose)');
        }
      };
    }

    const downloadBtn = this.modalEl.querySelector('#btn-profile-download');
    if (downloadBtn) {
      downloadBtn.onclick = () => {
        const file = StorageManager.downloadSaveFile();
        this.showMessage(`📥 Saved to Downloads: ${file}`, 'var(--emerald)');
      };
    }

    const importBtn = this.modalEl.querySelector('#btn-profile-import');
    const fileInput = this.modalEl.querySelector('#profile-file-input');
    if (importBtn && fileInput) {
      importBtn.onclick = () => fileInput.click();
      fileInput.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const res = await StorageManager.importSaveFile(file);
          this.showMessage(`Successfully imported: ${res.stats.campaignLevels} levels, ${res.stats.storyChapters} story chapters`, 'var(--emerald)');
          this.refresh();
        } catch (err) {
          this.showMessage(`Import failed: ${err.message}`, 'var(--rose)');
        }
      };
    }

    const codexBtn = this.modalEl.querySelector('#btn-profile-open-codex');
    if (codexBtn) {
      codexBtn.onclick = () => {
        this.close();
        architectCodexModal.open();
      };
    }

    const resetBtn = this.modalEl.querySelector('#btn-profile-reset');
    const resetBox = this.modalEl.querySelector('#profile-reset-confirm-box');
    const cancelResetBtn = this.modalEl.querySelector('#btn-profile-cancel-reset');
    const confirmResetBtn = this.modalEl.querySelector('#btn-profile-confirm-reset');

    if (resetBtn && resetBox) {
      resetBtn.onclick = () => {
        resetBox.style.display = 'inline-flex';
        resetBtn.style.display = 'none';
      };
      if (cancelResetBtn) {
        cancelResetBtn.onclick = () => {
          resetBox.style.display = 'none';
          resetBtn.style.display = 'inline-block';
        };
      }
      if (confirmResetBtn) {
        confirmResetBtn.onclick = () => {
          StorageManager.clearAllProgress();
          resetBox.style.display = 'none';
          resetBtn.style.display = 'inline-block';
          this.showMessage('All progress has been reset', 'var(--gold)');
          this.refresh();
        };
      }
    }

    document.addEventListener('keydown', (e) => {
      if (this.isOpen && e.key === 'Escape') {
        this.close();
      }
    });
  }

  showMessage(msg, color = 'var(--text)') {
    const bar = this.modalEl?.querySelector('#profile-msg-bar');
    if (bar) {
      bar.textContent = msg;
      bar.style.color = color;
      clearTimeout(this._msgTimer);
      this._msgTimer = setTimeout(() => {
        if (bar.textContent === msg) bar.textContent = '';
      }, 4000);
    }
  }

  refresh() {
    if (!this.modalEl) return;
    const profile = StorageManager.getPlayerProfile();

    const rankIcon = this.modalEl.querySelector('#profile-rank-icon');
    const rankTitle = this.modalEl.querySelector('#profile-rank-title');
    const nameInput = this.modalEl.querySelector('#profile-name-input');
    const starsVal = this.modalEl.querySelector('#profile-stars-val');
    const campVal = this.modalEl.querySelector('#profile-campaign-val');
    const storiesVal = this.modalEl.querySelector('#profile-stories-val');
    const stepsVal = this.modalEl.querySelector('#profile-steps-val');
    const foliosVal = this.modalEl.querySelector('#profile-folios-val');

    if (rankIcon) rankIcon.textContent = profile.rankIcon;
    if (rankTitle) rankTitle.textContent = profile.rankTitle;
    if (nameInput) nameInput.value = profile.name;
    if (starsVal) starsVal.textContent = `★ ${profile.totalStars}`;
    if (campVal) campVal.textContent = `${profile.campaignLevels} / ${CAMPAIGN_LEVELS?.length || 40}`;
    if (storiesVal) storiesVal.textContent = String(profile.storyChapters);
    if (stepsVal) stepsVal.textContent = profile.totalSteps.toLocaleString();
    if (foliosVal) foliosVal.textContent = `${profile.totalFolios || 0} / 40`;

    // -------------------------------------------------------------
    // Character Visual Customization Controls (BL-95, BL-118, Issue #84)
    // -------------------------------------------------------------
    const custom = StorageManager.getPlayerCustomization();
    const currentOutfitId = profile.outfit || 'classic';
    const currentOutfit = EXPLORER_OUTFITS[currentOutfitId] || EXPLORER_OUTFITS.classic;

    const customBadge = this.modalEl.querySelector('#profile-customization-badge');
    if (customBadge) {
      const gLabel = CHARACTER_CUSTOMIZATION?.GENDER_META?.[custom.gender]?.label || 'Explorer';
      const archMeta = CHARACTER_CUSTOMIZATION?.ARCHETYPE_META?.[custom.archetype] || CHARACTER_CUSTOMIZATION?.ARCHETYPE_META?.adventurer;
      const archName = archMeta ? ` • ${archMeta.icon} ${archMeta.name}` : '';
      customBadge.textContent = `${gLabel.split(' / ')[0]} Explorer${archName}`;
    }

    // 0a. 8 Archetype Presets (Issue #84, BL-118)
    const archetypeGrid = this.modalEl.querySelector('#profile-archetype-grid');
    if (archetypeGrid && CHARACTER_CUSTOMIZATION?.ARCHETYPE_META) {
      archetypeGrid.innerHTML = '';
      Object.values(CHARACTER_CUSTOMIZATION.ARCHETYPE_META).forEach((meta) => {
        const isSelected = custom.archetype === meta.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn btn-xs archetype-select-btn ${isSelected ? 'btn-primary active' : 'btn-secondary'}`;
        btn.dataset.archetype = meta.id;
        btn.style.cssText = `
          padding: 0.35rem 0.25rem; font-size: 0.72rem; display: flex; flex-direction: column;
          align-items: center; justify-content: center; gap: 0.15rem; border-radius: 6px;
          ${isSelected ? 'border: 2px solid var(--gold, #fbbf24); box-shadow: 0 0 6px rgba(251, 191, 36, 0.4);' : ''}
        `;
        btn.innerHTML = `<span style="font-size: 1.1rem;">${meta.icon}</span><span style="font-weight: 700; font-size: 0.68rem;">${meta.name}</span>`;
        btn.title = `${meta.name}: ${meta.title} — ${meta.desc}`;
        btn.onclick = () => {
          StorageManager.setPlayerCustomization({
            archetype: meta.id,
            primaryColor: meta.defaultPrimary,
            secondaryColor: meta.defaultSecondary,
          });
          try { audioFX.playClick(); } catch (_) {}
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('player:customization_changed', { detail: { archetype: meta.id } }));
          }
          this.refresh();
        };
        archetypeGrid.appendChild(btn);
      });
    }

    // 0b. Primary Color Swatches
    const primaryGroup = this.modalEl.querySelector('#profile-primary-color-group');
    if (primaryGroup && CHARACTER_CUSTOMIZATION?.PALETTE_COLORS) {
      primaryGroup.innerHTML = '';
      Object.values(CHARACTER_CUSTOMIZATION.PALETTE_COLORS).forEach((swatch) => {
        const isSelected = (custom.primaryColor || '').toLowerCase() === swatch.color.toLowerCase();
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `primary-swatch-btn ${isSelected ? 'active' : ''}`;
        btn.dataset.color = swatch.color;
        btn.title = `Primary: ${swatch.name}`;
        btn.style.cssText = `
          width: 20px; height: 20px; border-radius: 50%; background: ${swatch.color};
          border: 2px solid ${isSelected ? 'var(--gold, #fbbf24)' : 'rgba(255,255,255,0.3)'};
          cursor: pointer; padding: 0; outline: none; transition: transform 0.15s ease;
          ${isSelected ? 'transform: scale(1.2); box-shadow: 0 0 6px rgba(251, 191, 36, 0.7);' : ''}
        `;
        btn.onclick = () => {
          StorageManager.setPlayerCustomization({ primaryColor: swatch.color });
          try { audioFX.playClick(); } catch (_) {}
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('player:customization_changed', { detail: { primaryColor: swatch.color } }));
          }
          this.refresh();
        };
        primaryGroup.appendChild(btn);
      });
    }

    // 0c. Secondary Color Swatches
    const secondaryGroup = this.modalEl.querySelector('#profile-secondary-color-group');
    if (secondaryGroup && CHARACTER_CUSTOMIZATION?.PALETTE_COLORS) {
      secondaryGroup.innerHTML = '';
      Object.values(CHARACTER_CUSTOMIZATION.PALETTE_COLORS).forEach((swatch) => {
        const isSelected = (custom.secondaryColor || '').toLowerCase() === swatch.color.toLowerCase();
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `secondary-swatch-btn ${isSelected ? 'active' : ''}`;
        btn.dataset.color = swatch.color;
        btn.title = `Secondary: ${swatch.name}`;
        btn.style.cssText = `
          width: 20px; height: 20px; border-radius: 50%; background: ${swatch.color};
          border: 2px solid ${isSelected ? 'var(--gold, #fbbf24)' : 'rgba(255,255,255,0.3)'};
          cursor: pointer; padding: 0; outline: none; transition: transform 0.15s ease;
          ${isSelected ? 'transform: scale(1.2); box-shadow: 0 0 6px rgba(251, 191, 36, 0.7);' : ''}
        `;
        btn.onclick = () => {
          StorageManager.setPlayerCustomization({ secondaryColor: swatch.color });
          try { audioFX.playClick(); } catch (_) {}
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('player:customization_changed', { detail: { secondaryColor: swatch.color } }));
          }
          this.refresh();
        };
        secondaryGroup.appendChild(btn);
      });
    }

    // 1. Gender / Silhouette Buttons
    const genderGroup = this.modalEl.querySelector('#profile-gender-group');
    if (genderGroup) {
      genderGroup.innerHTML = '';
      Object.values(CHARACTER_CUSTOMIZATION.GENDER_META).forEach((meta) => {
        const isSelected = custom.gender === meta.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn btn-sm gender-select-btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`;
        btn.dataset.gender = meta.id;
        btn.style.cssText = 'flex: 1; padding: 0.35rem 0.5rem; font-size: 0.78rem; display: flex; align-items: center; justify-content: center; gap: 0.25rem;';
        btn.innerHTML = `<span>${meta.icon}</span> <span>${meta.id.charAt(0).toUpperCase() + meta.id.slice(1)}</span>`;
        btn.onclick = () => {
          StorageManager.setPlayerCustomization({ gender: meta.id });
          try { audioFX.playClick(); } catch (_) {}
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('player:customization_changed', { detail: { gender: meta.id } }));
          }
          this.refresh();
        };
        genderGroup.appendChild(btn);
      });
    }

    // 2. Hair Style Buttons
    const hairStyleGroup = this.modalEl.querySelector('#profile-hairstyle-group');
    if (hairStyleGroup) {
      hairStyleGroup.innerHTML = '';
      Object.values(CHARACTER_CUSTOMIZATION.HAIR_STYLE_META).forEach((meta) => {
        const isSelected = custom.hairStyle === meta.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn btn-xs hairstyle-select-btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`;
        btn.dataset.hairStyle = meta.id;
        btn.style.cssText = `padding: 0.25rem 0.5rem; font-size: 0.75rem; border-radius: 6px; ${isSelected ? 'border-color: var(--accent);' : ''}`;
        btn.innerHTML = `${meta.icon} ${meta.id.charAt(0).toUpperCase() + meta.id.slice(1)}`;
        btn.onclick = () => {
          StorageManager.setPlayerCustomization({ hairStyle: meta.id });
          try { audioFX.playClick(); } catch (_) {}
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('player:customization_changed', { detail: { hairStyle: meta.id } }));
          }
          this.refresh();
        };
        hairStyleGroup.appendChild(btn);
      });
    }

    // 3. Hair Color Swatches
    const hairColorGroup = this.modalEl.querySelector('#profile-haircolor-group');
    if (hairColorGroup) {
      hairColorGroup.innerHTML = '';
      Object.values(CHARACTER_CUSTOMIZATION.HAIR_COLORS).forEach((hc) => {
        const isSelected = custom.hairColor === hc.id;
        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.className = 'hair-swatch-btn';
        swatch.title = hc.label;
        swatch.style.cssText = `
          width: 20px; height: 20px; border-radius: 50%; background: ${hc.color};
          border: 2px solid ${isSelected ? 'var(--gold, #fbbf24)' : 'rgba(255,255,255,0.3)'};
          cursor: pointer; padding: 0; outline: none; transition: transform 0.15s ease;
          ${isSelected ? 'transform: scale(1.2); box-shadow: 0 0 6px rgba(251, 191, 36, 0.6);' : ''}
        `;
        swatch.onclick = () => {
          StorageManager.setPlayerCustomization({ hairColor: hc.id });
          try { audioFX.playClick(); } catch (_) {}
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('player:customization_changed', { detail: { hairColor: hc.id } }));
          }
          this.refresh();
        };
        hairColorGroup.appendChild(swatch);
      });
    }

    // 4. Skin Tone Swatches
    const skinToneGroup = this.modalEl.querySelector('#profile-skintone-group');
    if (skinToneGroup) {
      skinToneGroup.innerHTML = '';
      Object.values(CHARACTER_CUSTOMIZATION.SKIN_TONES).forEach((st) => {
        const isSelected = custom.skinTone === st.id;
        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.className = 'skin-swatch-btn';
        swatch.title = st.label;
        swatch.style.cssText = `
          width: 20px; height: 20px; border-radius: 50%; background: ${st.color};
          border: 2px solid ${isSelected ? 'var(--gold, #fbbf24)' : 'rgba(255,255,255,0.3)'};
          cursor: pointer; padding: 0; outline: none; transition: transform 0.15s ease;
          ${isSelected ? 'transform: scale(1.2); box-shadow: 0 0 6px rgba(251, 191, 36, 0.6);' : ''}
        `;
        swatch.onclick = () => {
          StorageManager.setPlayerCustomization({ skinTone: st.id });
          try { audioFX.playClick(); } catch (_) {}
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('player:customization_changed', { detail: { skinTone: st.id } }));
          }
          this.refresh();
        };
        skinToneGroup.appendChild(swatch);
      });
    }

    // 5. Draw Avatar Preview Canvas
    try {
      const avatarCanvas = this.modalEl.querySelector('#profile-avatar-canvas');
      if (avatarCanvas && typeof avatarCanvas.getContext === 'function') {
        const actx = avatarCanvas.getContext('2d');
        if (actx) {
          actx.clearRect(0, 0, 80, 80);
          // Create preview player instance
          const previewPlayer = new Player(0, 0, 0, 48, [], currentOutfitId, custom);
          previewPlayer.facing = 'south';
          // Draw 2.5D explorer centered
          if (typeof previewPlayer.drawExplorerSprite === 'function') {
            previewPlayer.drawExplorerSprite(actx, 40, 44, 48, 0);
          } else if (typeof previewPlayer.renderAngledExplorer === 'function') {
            previewPlayer.renderAngledExplorer(actx, 40, 44, 48, 0);
          }
        }
      }
    } catch (err) {
      console.warn('[MazeGame:ProfileModal] Failed to render avatar preview:', err);
    }

    // Render Explorer Wardrobe Grid (BL-78)
    const outfitGrid = this.modalEl.querySelector('#profile-outfit-grid');
    const outfitBadge = this.modalEl.querySelector('#profile-outfit-badge');
    if (outfitBadge) outfitBadge.textContent = currentOutfit.name;

    if (outfitGrid) {
      outfitGrid.innerHTML = '';
      Object.values(EXPLORER_OUTFITS).forEach((outfit) => {
        const isSelected = outfit.id === currentOutfitId;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn btn-sm outfit-select-btn ${isSelected ? 'active' : ''}`;
        btn.dataset.outfitId = outfit.id;
        btn.style.cssText = `
          display: flex; flex-direction: column; align-items: flex-start; gap: 0.25rem;
          padding: 0.45rem 0.55rem; border-radius: var(--radius-sm);
          border: 1px solid ${isSelected ? 'var(--gold, #fbbf24)' : 'var(--card-border, rgba(255,255,255,0.1))'};
          background: ${isSelected ? 'rgba(251, 191, 36, 0.15)' : 'rgba(0, 0, 0, 0.25)'};
          color: var(--text); cursor: pointer; text-align: left; width: 100%; box-sizing: border-box;
          transition: border-color 0.15s ease, background 0.15s ease;
        `;
        btn.title = `${outfit.name}: ${outfit.desc}`;
        btn.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
            <span style="font-size: 1.15rem;">${outfit.icon}</span>
            <div style="display: flex; gap: 3px; align-items: center;">
              <span style="width: 7px; height: 7px; border-radius: 50%; background: ${outfit.shirt}; display: inline-block;"></span>
              <span style="width: 7px; height: 7px; border-radius: 50%; background: ${outfit.pants}; display: inline-block;"></span>
              <span style="width: 7px; height: 7px; border-radius: 50%; background: ${outfit.pack}; display: inline-block;"></span>
              ${isSelected ? '<span style="font-size: 0.75rem; color: var(--gold); font-weight: 800; margin-left: 2px;">✓</span>' : ''}
            </div>
          </div>
          <div style="font-size: 0.75rem; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; color: ${isSelected ? 'var(--gold)' : 'var(--text)'};">${outfit.name.split(' ')[0]}</div>
        `;
        btn.onclick = () => {
          StorageManager.setPlayerOutfit(outfit.id);
          try { audioFX.playClick(); } catch (_) {}
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('player:outfit_changed', { detail: { outfitId: outfit.id } }));
          }
          this.showMessage(`Equipped: ${outfit.name}`, 'var(--emerald)');
          this.refresh();
        };
        outfitGrid.appendChild(btn);
      });
    }

    // Trigger profile update event for app header badge
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('player-profile:updated', { detail: profile }));
    }
  }

  open() {
    this.ensureDom();
    try {
      this.refresh();
    } catch (err) {
      console.warn('[MazeGame:ProfileModal] Non-fatal refresh warning on open:', err);
    }
    if (this.modalEl) {
      this.modalEl.style.display = 'flex';
      this.modalEl.classList.add('active');
      if (typeof document !== 'undefined') {
        document.body.classList.add('modal-open');
      }
      this.isOpen = true;
    }
  }

  close() {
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
}
