/**
 * Active Labyrinth Interaction Prompt & Multi-Target Disambiguation UI (BL-85, BL-91, BL-205, ADR-007)
 * Extracted from js/pages/maze-page.js.
 */

import { audioFX } from '../../ui/audio-fx.js';

function clearDisambiguationDom(disambigContainer, disambigDrawer, disambigList) {
  if (disambigContainer) {
    disambigContainer.classList.add('hidden');
    disambigContainer.innerHTML = '';
    delete disambigContainer.dataset.candidatesKey;
  }
  if (disambigDrawer) {
    disambigDrawer.classList.add('hidden');
  }
  if (disambigList) {
    disambigList.innerHTML = '';
    delete disambigList.dataset.candidatesKey;
  }
}

export function handleInteractionAvailable(
  interaction,
  targetOrPlayerPos,
  targetScreenPos,
  _playerScreenPos,
  allCandidates = [],
  isDisambiguating = false
) {
  const btnContextual = document.getElementById('hud-contextual-interact');
  const tileIndicator = document.getElementById('hud-tile-indicator');
  const tileCountBadge = document.getElementById('hud-tile-count');
  const disambigContainer = document.getElementById('hud-tile-indicators-container');
  const disambigDrawer = document.getElementById('hud-disambig-drawer');
  const disambigList = document.getElementById('hud-disambig-list');
  const iconEl = document.getElementById('hud-interact-icon');
  const labelEl = document.getElementById('hud-interact-label');
  const subtextEl = document.getElementById('hud-interact-subtext');
  const badgeEl = document.getElementById('hud-interact-badge');

  const candidates = (interaction && interaction.candidates && interaction.candidates.length > 0)
    ? interaction.candidates
    : allCandidates;
  const disambigActive = isDisambiguating || (interaction && interaction.isDisambiguating);

  if (interaction && candidates.length > 1) {
    if (disambigActive) {
      if (tileIndicator) tileIndicator.classList.add('hidden');
      if (tileCountBadge) tileCountBadge.classList.add('hidden');

      const candidatesKey = candidates
        .map((cand) => `${cand.index}:${cand.id || cand.entity?.id || cand.name}`)
        .join('|');

      if (disambigContainer) {
        const existingPills = disambigContainer.querySelectorAll('.hud-disambig-pill');
        if (disambigContainer.dataset.candidatesKey === candidatesKey && existingPills.length === candidates.length) {
          candidates.forEach((cand, idx) => {
            const pill = existingPills[idx];
            if (pill && cand.screenPos) {
              pill.style.left = `${cand.screenPos.x}px`;
              pill.style.top = `${cand.screenPos.y}px`;
            }
          });
        } else {
          disambigContainer.dataset.candidatesKey = candidatesKey;
          disambigContainer.innerHTML = '';
          candidates.forEach((cand) => {
            if (!cand.screenPos) return;
            const pill = document.createElement('button');
            pill.type = 'button';
            pill.className = 'hud-disambig-pill';
            pill.setAttribute('aria-label', `[${cand.index}] ${cand.name || cand.label}`);
            pill.title = `[${cand.index}] ${cand.name || cand.label}`;
            pill.style.left = `${cand.screenPos.x}px`;
            pill.style.top = `${cand.screenPos.y}px`;
            pill.innerHTML = `
              <span class="hud-disambig-pill-num">${cand.index}</span>
              <span class="hud-disambig-pill-icon">${cand.icon || '✨'}</span>
              <span class="hud-disambig-pill-label">${cand.name || cand.label}</span>
            `;
            pill.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (window.gameLoop) {
                window.gameLoop.handleManualInteract(cand.index);
                audioFX.playClick();
              }
            });
            pill.addEventListener('pointerdown', (e) => e.stopPropagation());
            disambigContainer.appendChild(pill);
          });
        }
        disambigContainer.classList.remove('hidden');
      }

      if (btnContextual) {
        if (iconEl) iconEl.textContent = '🔢';
        if (labelEl) labelEl.textContent = `Choose Action (${candidates.length} nearby)`;
        if (subtextEl) subtextEl.textContent = `Press [1..${candidates.length}] or [E] for #${candidates[0].index}`;
        if (badgeEl) badgeEl.textContent = `[1-${candidates.length}]`;
        btnContextual.classList.remove('hidden');
      }

      if (disambigDrawer && disambigList) {
        if (disambigList.dataset.candidatesKey !== candidatesKey) {
          disambigList.dataset.candidatesKey = candidatesKey;
          disambigList.innerHTML = '';
          candidates.forEach((cand) => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'hud-disambig-row';
            row.setAttribute('aria-label', `Select [${cand.index}] ${cand.name || cand.label}`);
            row.innerHTML = `
              <span class="hud-disambig-row-num">[${cand.index}]</span>
              <span class="hud-disambig-row-icon">${cand.icon || '✨'}</span>
              <span class="hud-disambig-row-text">${cand.name || cand.label}</span>
            `;
            row.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (window.gameLoop) {
                window.gameLoop.handleManualInteract(cand.index);
                audioFX.playClick();
              }
            });
            row.addEventListener('pointerdown', (e) => e.stopPropagation());
            disambigList.appendChild(row);
          });
        }
        disambigDrawer.classList.remove('hidden');
      }
      return;
    }

    // STAGE 1: Passive Walkby
    clearDisambiguationDom(disambigContainer, disambigDrawer, disambigList);
    const indicatorPos = targetScreenPos || targetOrPlayerPos;
    if (tileIndicator && indicatorPos) {
      tileIndicator.style.left = `${indicatorPos.x}px`;
      tileIndicator.style.top = `${indicatorPos.y}px`;
      tileIndicator.classList.remove('hidden');
    }
    if (tileCountBadge) {
      tileCountBadge.textContent = String(candidates.length);
      tileCountBadge.classList.remove('hidden');
    }
    if (btnContextual) {
      if (iconEl) iconEl.textContent = candidates[0].icon || '✨';
      if (labelEl) labelEl.textContent = `${candidates[0].name || candidates[0].label || 'Interact'} (${candidates.length})`;
      if (subtextEl) subtextEl.textContent = 'Press [E] to choose';
      if (badgeEl) badgeEl.textContent = `[E] • ${candidates.length}`;
      btnContextual.classList.remove('hidden');
    }
    return;
  }

  if (interaction) {
    clearDisambiguationDom(disambigContainer, disambigDrawer, disambigList);
    if (tileCountBadge) {
      tileCountBadge.classList.add('hidden');
      tileCountBadge.textContent = '';
    }
    const indicatorPos = targetScreenPos || targetOrPlayerPos;
    if (tileIndicator && indicatorPos) {
      tileIndicator.style.left = `${indicatorPos.x}px`;
      tileIndicator.style.top = `${indicatorPos.y}px`;
      tileIndicator.classList.remove('hidden');
    }
    if (btnContextual) {
      if (iconEl) iconEl.textContent = interaction.icon || '✨';
      if (labelEl) labelEl.textContent = interaction.label || 'Examine';
      if (subtextEl) subtextEl.textContent = `Press [${interaction.keyHint || 'E'}]`;
      if (badgeEl) badgeEl.textContent = `[${interaction.keyHint || 'E'}]`;
      btnContextual.classList.remove('hidden');
    }
    return;
  }

  // NO INTERACTION AVAILABLE
  if (tileIndicator) tileIndicator.classList.add('hidden');
  if (tileCountBadge) tileCountBadge.classList.add('hidden');
  if (btnContextual) btnContextual.classList.add('hidden');
  clearDisambiguationDom(disambigContainer, disambigDrawer, disambigList);
}

export function bindInteractionButtons() {
  const triggerInteractClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.gameLoop) return;
    if (typeof window.gameLoop.triggerInteract === 'function') {
      window.gameLoop.triggerInteract();
    } else {
      window.gameLoop.handleManualInteract();
    }
    audioFX.playClick();
  };

  for (const id of ['hud-tile-indicator', 'hud-contextual-interact']) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.addEventListener('click', triggerInteractClick);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
  }
}
