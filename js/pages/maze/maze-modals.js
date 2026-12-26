/**
 * Active Labyrinth Modal, Lore Card, Journal, Pedestal & Victory Confetti Controller (ADR-007)
 * Extracted from js/pages/maze-page.js (DISC-03).
 */

import { StorageManager } from '../../core/storage.js';
import { globalEvents } from '../../core/events.js';
import { getKeyColorblindShape } from '../../core/constants.js';
import { getFeedbackModal } from '../../ui/app-header.js';
import { audioFX } from '../../ui/audio-fx.js';
import { hasBranchingDialogue, createDialogueSession } from '../../ui/dialogue-tree.js';

function renderDialogueChoices(containerParent, anchorEl, data, bodyEl, responseEl) {
  if (!containerParent) return;
  let choicesBox = containerParent.querySelector('.dialogue-choices');
  if (choicesBox) choicesBox.remove();
  if (!hasBranchingDialogue(data)) return;

  const session = createDialogueSession(data);
  choicesBox = document.createElement('div');
  choicesBox.className = 'dialogue-choices';
  choicesBox.style.cssText = 'display:flex;flex-direction:column;gap:0.4rem;margin-top:0.65rem;';

  const renderStep = () => {
    choicesBox.innerHTML = '';
    const node = session.getCurrentNode();
    if (node && bodyEl) bodyEl.textContent = node.text || bodyEl.textContent;
    const choices = session.getChoices();
    if (choices.length === 0) {
      choicesBox.remove();
      return;
    }
    choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-secondary btn-sm dialogue-choice-btn';
      btn.style.cssText = 'text-align:left;justify-content:flex-start;font-size:0.8rem;';
      btn.textContent = `▸ ${choice.label}`;
      btn.addEventListener('click', () => {
        const res = session.selectChoice(idx);
        if (responseEl && res.responseText) {
          responseEl.textContent = `"${res.responseText}"`;
          responseEl.style.display = 'block';
        }
        renderStep();
      });
      choicesBox.appendChild(btn);
    });
  };

  if (anchorEl && anchorEl.parentNode) {
    anchorEl.parentNode.insertBefore(choicesBox, anchorEl.nextSibling);
  } else {
    containerParent.appendChild(choicesBox);
  }
  renderStep();
}

export function createMazeModalsController(ctx) {
  // Inspection Dialog Elements & Logic
  const inspectModal = document.getElementById('inspect-modal');
  const inspectIconEl = document.getElementById('inspect-icon');
  const inspectTitleEl = document.getElementById('inspect-title');
  const inspectMetaEl = document.getElementById('inspect-meta');
  const inspectTextEl = document.getElementById('inspect-text');
  const inspectResponseEl = document.getElementById('inspect-response');
  const btnCloseInspect = document.getElementById('btn-close-inspect');
  
  function openInspectModal(data) {
    if (!inspectModal) return;
    const iconMap = { note: '📝', painting: '🖼️', fresco: '🏛️', carving: '🗿', tapestry: '🚩' };
    if (inspectIconEl) inspectIconEl.textContent = iconMap[data.decorType] || '🖼️';
    if (inspectTitleEl) inspectTitleEl.textContent = data.title || 'Wall Observation';
    if (inspectMetaEl) inspectMetaEl.textContent = `Facing ${data.facing || 'wall'} • ${data.author || 'Artisan'}`;
    if (inspectTextEl) inspectTextEl.textContent = data.text || '';
    if (inspectResponseEl) inspectResponseEl.textContent = data.response ? `"${data.response}"` : '';
    renderDialogueChoices(inspectModal, inspectResponseEl || inspectTextEl, data, inspectTextEl, inspectResponseEl);
    inspectModal.classList.add('active');
    ctx.setViewObscured(true, 'inspect_modal');
  }
  
  function closeInspectModal() {
    if (inspectModal) {
      inspectModal.classList.remove('active');
      ctx.setViewObscured(false, 'inspect_modal');
    }
  }
  
  if (btnCloseInspect) btnCloseInspect.addEventListener('click', closeInspectModal);
  
  // Lore / Note Inspection Side Card Logic (BL-42)
  const hudLoreCard = document.getElementById('hud-lore-card');
  const hudLoreIcon = document.getElementById('hud-lore-icon');
  const hudLoreTitle = document.getElementById('hud-lore-title');
  const hudLoreAuthor = document.getElementById('hud-lore-author');
  const hudLoreBody = document.getElementById('hud-lore-body');
  const hudLoreResponse = document.getElementById('hud-lore-response');
  const btnCloseLore = document.getElementById('hud-lore-close');
  let loreCardOpenedAtSteps = -1;
  
  function openLoreCard(data) {
    if (!hudLoreCard) return;
    const iconMap = { note: '📝', painting: '🖼️', fresco: '🏛️', carving: '🗿', tapestry: '🚩', signpost: '📜' };
    if (hudLoreIcon) hudLoreIcon.textContent = iconMap[data.decorType] || '📜';
    if (hudLoreTitle) hudLoreTitle.textContent = data.title || 'Observation';
    if (hudLoreAuthor) {
      if (data.author) {
        hudLoreAuthor.textContent = `— ${data.author}${data.facing ? ' (Facing ' + data.facing + ')' : ''}`;
        hudLoreAuthor.style.display = 'block';
      } else if (data.facing) {
        hudLoreAuthor.textContent = `Facing ${data.facing}`;
        hudLoreAuthor.style.display = 'block';
      } else {
        hudLoreAuthor.style.display = 'none';
      }
    }
    if (hudLoreBody) hudLoreBody.textContent = data.text || data.message || '';
    if (hudLoreResponse) {
      if (data.response) {
        hudLoreResponse.textContent = `"${data.response}"`;
        hudLoreResponse.style.display = 'block';
      } else {
        hudLoreResponse.style.display = 'none';
      }
    }
    renderDialogueChoices(hudLoreCard, hudLoreResponse || hudLoreBody, data, hudLoreBody, hudLoreResponse);
    loreCardOpenedAtSteps = window.gameLoop ? (window.gameLoop.steps ?? window.gameLoop.player?.stepsTaken ?? 0) : 0;
    hudLoreCard.classList.remove('hidden');
  }
  
  function closeLoreCard() {
    if (hudLoreCard) {
      hudLoreCard.classList.add('hidden');
    }
  }
  
  if (btnCloseLore) btnCloseLore.addEventListener('click', closeLoreCard);
  
  // Level Lore Journal & Inventory Modal Controller (BL-81, BL-188)
  const hudJournalBtn = document.getElementById('hud-journal-btn');
  const hudJournalCount = document.getElementById('hud-journal-count');
  const journalModal = document.getElementById('journal-modal');
  const journalEntriesList = document.getElementById('journal-entries-list');
  const journalTotalCount = document.getElementById('journal-total-count');
  const journalNavCount = document.getElementById('journal-nav-count');
  const journalReaderEmpty = document.getElementById('journal-reader-empty');
  const journalReaderContent = document.getElementById('journal-reader-content');
  const journalReaderIcon = document.getElementById('journal-reader-icon');
  const journalReaderTitle = document.getElementById('journal-reader-title');
  const journalReaderAuthor = document.getElementById('journal-reader-author');
  const journalReaderBody = document.getElementById('journal-reader-body');
  const journalReaderResponse = document.getElementById('journal-reader-response');
  const journalReaderDiscoveredMeta = document.getElementById('journal-reader-discovered-meta');
  const btnCloseJournal = document.getElementById('btn-close-journal');
  const btnDoneJournal = document.getElementById('btn-done-journal');
  let selectedJournalIndex = -1;
  let activeInventoryModalTab = 'journal';
  
  function updateJournalBadge() {
    const entries = window.gameLoop ? window.gameLoop.getJournalEntries() : [];
    if (hudJournalCount) hudJournalCount.textContent = entries.length;
    if (journalTotalCount) journalTotalCount.textContent = entries.length;
    if (journalNavCount) journalNavCount.textContent = entries.length;
  }
  
  function switchInventoryModalTab(tabName) {
    activeInventoryModalTab = tabName;
    const tabBtns = document.querySelectorAll('.journal-tab-btn');
    tabBtns.forEach(btn => {
      const isCurrent = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isCurrent);
      if (isCurrent) {
        btn.style.background = 'rgba(56, 189, 248, 0.2)';
        btn.style.color = '#38bdf8';
        btn.style.borderColor = 'rgba(56, 189, 248, 0.4)';
      } else {
        btn.style.background = 'rgba(255, 255, 255, 0.06)';
        btn.style.color = 'var(--text, #f8fafc)';
        btn.style.borderColor = 'rgba(255, 255, 255, 0.1)';
      }
    });
  
    const paneInv = document.getElementById('journal-tab-pane-inventory');
    const paneJrn = document.getElementById('journal-tab-pane-journal');
    const paneRel = document.getElementById('journal-tab-pane-relics');
    const modalIcon = document.getElementById('journal-modal-main-icon');
    const modalTitle = document.getElementById('journal-modal-title');
    const modalSubtitle = document.getElementById('journal-modal-subtitle');
  
    if (paneInv) paneInv.style.display = tabName === 'inventory' ? 'flex' : 'none';
    if (paneJrn) paneJrn.style.display = tabName === 'journal' ? 'grid' : 'none';
    if (paneRel) paneRel.style.display = tabName === 'relics' ? 'flex' : 'none';
  
    if (tabName === 'inventory') {
      if (modalIcon) modalIcon.textContent = '🎒';
      if (modalTitle) modalTitle.textContent = 'Explorer Inventory';
      if (modalSubtitle) modalSubtitle.textContent = 'Active Keys & Carried Gear';
      renderInventoryModalPane();
    } else if (tabName === 'journal') {
      if (modalIcon) modalIcon.textContent = '📖';
      if (modalTitle) modalTitle.textContent = "Architect's Journal";
      if (modalSubtitle) modalSubtitle.textContent = 'Notes & Inscriptions Collected';
      renderJournalModal();
    } else if (tabName === 'relics') {
      if (modalIcon) modalIcon.textContent = '👑';
      if (modalTitle) modalTitle.textContent = 'Relics & Story Codex';
      if (modalSubtitle) modalSubtitle.textContent = 'Ancient Relics & Chapter Trophies';
      renderRelicsModalPane();
    }
  }
  
  function renderInventoryModalPane() {
    const activeKeysContainer = document.getElementById('inventory-modal-active-keys');
    const carriedContainer = document.getElementById('inventory-modal-carried-items');
    const archivedContainer = document.getElementById('inventory-modal-archived-items');
    const archiveSection = document.getElementById('inventory-modal-archive-section');
    if (!activeKeysContainer) return;
  
    const player = window.gameLoop?.player;
    const allInv = player?.inventory || [];
    const carried = player?.carriedItems || [];
    const riddleItem = player?.carriedRiddleItem;
    const levelEntities = ctx.currentLevel?.entities || [];
  
    // Active keys matching current level
    const activeKeys = allInv
      .filter(id => levelEntities.some(e => e.id === id && e.type === 'key'))
      .map(id => levelEntities.find(e => e.id === id) || { id, name: 'Key', color: '#fbbf24' });
  
    // Inactive keys from other levels/chapters
    const archivedKeyIds = allInv.filter(id => !levelEntities.some(e => e.id === id && e.type === 'key'));
  
    activeKeysContainer.innerHTML = '';
    if (activeKeys.length > 0) {
      activeKeys.forEach(key => {
        const shapeInfo = getKeyColorblindShape(key.color || key.name || key.id);
        const badge = document.createElement('div');
        badge.style.display = 'flex';
        badge.style.alignItems = 'center';
        badge.style.gap = '0.5rem';
        badge.style.background = 'rgba(255, 255, 255, 0.05)';
        badge.style.border = `1px solid ${key.color || '#fbbf24'}`;
        badge.style.borderRadius = '6px';
        badge.style.padding = '0.5rem 0.8rem';
        badge.innerHTML = `
          <span style="font-size: 1.25rem;">🔑</span>
          <div>
            <div style="font-weight: 700; font-size: 0.85rem; color: ${key.color || '#fbbf24'};">${key.name || 'Labyrinth Key'}</div>
            <div style="font-size: 0.72rem; color: var(--text-muted);">${shapeInfo.symbol} ${shapeInfo.label} Glyph • Active</div>
          </div>
        `;
        activeKeysContainer.appendChild(badge);
      });
    } else {
      activeKeysContainer.innerHTML = '<span class="journal-empty-state" style="padding: 0.4rem 0;">No active keys held for this chamber.</span>';
    }
  
    // Carried tools
    carriedContainer.innerHTML = '';
    const allCarried = [...carried];
    if (riddleItem) allCarried.push(riddleItem);
  
    if (allCarried.length > 0) {
      allCarried.forEach(item => {
        const badge = document.createElement('div');
        badge.style.display = 'flex';
        badge.style.alignItems = 'center';
        badge.style.gap = '0.5rem';
        badge.style.background = 'rgba(255, 255, 255, 0.05)';
        badge.style.border = '1px solid rgba(249, 115, 22, 0.4)';
        badge.style.borderRadius = '6px';
        badge.style.padding = '0.5rem 0.8rem';
        const icon = item.symbol || (item.itemType === 'torch' ? '🔥' : '👑');
        badge.innerHTML = `
          <span style="font-size: 1.25rem;">${icon}</span>
          <div>
            <div style="font-weight: 700; font-size: 0.85rem; color: #f97316;">${item.name || 'Utility Gear'}</div>
            <div style="font-size: 0.72rem; color: var(--text-muted);">Ready to use</div>
          </div>
        `;
        carriedContainer.appendChild(badge);
      });
    } else {
      carriedContainer.innerHTML = '<span class="journal-empty-state" style="padding: 0.4rem 0;">No utility tools currently carried.</span>';
    }
  
    // Archived keys
    if (archivedContainer && archiveSection) {
      if (archivedKeyIds.length > 0) {
        archiveSection.style.display = 'block';
        archivedContainer.innerHTML = '';
        archivedKeyIds.forEach(id => {
          const pill = document.createElement('span');
          pill.style.background = 'rgba(255, 255, 255, 0.04)';
          pill.style.border = '1px solid rgba(255, 255, 255, 0.1)';
          pill.style.borderRadius = '4px';
          pill.style.padding = '0.2rem 0.5rem';
          pill.textContent = `🗝️ ${id} (Inactive)`;
          archivedContainer.appendChild(pill);
        });
      } else {
        archiveSection.style.display = 'none';
      }
    }
  }
  
  function renderRelicsModalPane() {
    const listEl = document.getElementById('inventory-modal-relics-list');
    if (!listEl) return;
    const player = window.gameLoop?.player;
    const carriedRiddle = player?.carriedRiddleItem;
    listEl.innerHTML = '';
  
    if (carriedRiddle) {
      const card = document.createElement('div');
      card.style.background = 'rgba(251, 191, 36, 0.08)';
      card.style.border = '1px solid rgba(251, 191, 36, 0.35)';
      card.style.borderRadius = '8px';
      card.style.padding = '0.85rem';
      card.style.display = 'flex';
      card.style.alignItems = 'center';
      card.style.gap = '0.75rem';
      card.innerHTML = `
        <span style="font-size: 1.8rem;">${carriedRiddle.symbol || '🦅'}</span>
        <div>
          <div style="font-weight: 700; font-size: 0.9rem; color: #fbbf24;">${carriedRiddle.name || 'Riddle Relic'}</div>
          <div style="font-size: 0.75rem; color: var(--text-muted);">Offering for Chamber Pedestal</div>
        </div>
      `;
      listEl.appendChild(card);
    } else {
      listEl.innerHTML = '<div class="journal-empty-state" style="grid-column: 1 / -1; padding: 2rem 1rem;">No ancient relics or story trophies in possession yet.</div>';
    }
  }
  
  function renderJournalModal() {
    if (!journalEntriesList) return;
    const entries = window.gameLoop ? window.gameLoop.getJournalEntries() : [];
    updateJournalBadge();
    journalEntriesList.innerHTML = '';
  
    if (entries.length === 0) {
      journalEntriesList.innerHTML = '<div class="journal-empty-state">No architect notes or inscriptions discovered yet in this level.</div>';
      if (journalReaderEmpty) journalReaderEmpty.style.display = 'block';
      if (journalReaderContent) journalReaderContent.classList.add('hidden');
      selectedJournalIndex = -1;
      return;
    }
  
    entries.forEach((entry, idx) => {
      const itemBtn = document.createElement('button');
      itemBtn.type = 'button';
      itemBtn.className = `journal-entry-item ${idx === selectedJournalIndex ? 'active' : ''}`;
      const icon = entry.decorType === 'note' ? '📝' : (entry.decorType === 'painting' ? '🖼️' : (entry.decorType === 'fresco' ? '🏛️' : '📜'));
      itemBtn.innerHTML = `
        <span class="journal-entry-icon">${icon}</span>
        <div class="journal-entry-info">
          <span class="journal-entry-title">${entry.title || "Architect's Note"}</span>
          <span class="journal-entry-sub">— ${entry.author || 'The Architect'}</span>
        </div>
      `;
      itemBtn.addEventListener('click', () => {
        selectedJournalIndex = idx;
        displayJournalEntry(entry);
        renderJournalModal();
        audioFX.playClick();
      });
      journalEntriesList.appendChild(itemBtn);
    });
  
    if (selectedJournalIndex >= 0 && entries[selectedJournalIndex]) {
      displayJournalEntry(entries[selectedJournalIndex]);
    } else if (entries.length > 0) {
      selectedJournalIndex = 0;
      displayJournalEntry(entries[0]);
      const first = journalEntriesList.querySelector('.journal-entry-item');
      if (first) first.classList.add('active');
    }
  }
  
  function displayJournalEntry(entry) {
    if (!journalReaderContent) return;
    if (journalReaderEmpty) journalReaderEmpty.style.display = 'none';
    journalReaderContent.classList.remove('hidden');
  
    const iconMap = { note: '📝', painting: '🖼️', fresco: '🏛️', carving: '🗿', tapestry: '🚩', signpost: '📜' };
    if (journalReaderIcon) journalReaderIcon.textContent = iconMap[entry.decorType] || '📜';
    if (journalReaderTitle) journalReaderTitle.textContent = entry.title || 'Observation';
    if (journalReaderAuthor) {
      journalReaderAuthor.textContent = `— ${entry.author || 'The Architect'}${entry.facing ? ` (Facing ${entry.facing})` : ''}`;
    }
    if (journalReaderBody) journalReaderBody.textContent = entry.text || entry.message || '';
    if (journalReaderResponse) {
      if (entry.response) {
        journalReaderResponse.textContent = `"${entry.response}"`;
        journalReaderResponse.classList.remove('hidden');
      } else {
        journalReaderResponse.classList.add('hidden');
      }
    }
    if (journalReaderDiscoveredMeta) {
      journalReaderDiscoveredMeta.textContent = `Discovered at step ${entry.discoveredAtSteps ?? 0} • ${ctx.formatTime(entry.discoveredAtTime ?? 0)}`;
    }
  }
  
  function openInventoryModal(defaultTab = 'inventory') {
    if (!journalModal) return;
    audioFX.playModalOpen();
    updateJournalBadge();
    switchInventoryModalTab(defaultTab);
    journalModal.style.display = 'flex';
    journalModal.classList.add('active');
    ctx.setViewObscured(true, 'journal_modal');
  }
  
  function openJournalModal() {
    openInventoryModal('journal');
  }
  
  function closeJournalModal() {
    if (!journalModal) return;
    audioFX.playModalClose();
    journalModal.style.display = 'none';
    journalModal.classList.remove('active');
    ctx.setViewObscured(false, 'journal_modal');
  }
  
  function toggleJournalModal(defaultTab = 'journal') {
    if (journalModal && (journalModal.classList.contains('active') || journalModal.style.display === 'flex')) {
      closeJournalModal();
    } else {
      openInventoryModal(defaultTab);
    }
  }
  
  document.querySelectorAll('.journal-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      switchInventoryModalTab(tab);
      audioFX.playTabClick();
    });
  });
  
  if (ctx.inventoryCardEl) {
    ctx.inventoryCardEl.addEventListener('click', () => openInventoryModal('inventory'));
    ctx.inventoryCardEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openInventoryModal('inventory');
      }
    });
  }
  
  const hudJournalPillEl = document.getElementById('hud-journal-pill');
  if (hudJournalPillEl) {
    hudJournalPillEl.addEventListener('click', (e) => {
      e.stopPropagation();
      openInventoryModal('journal');
    });
  }
  
  if (hudJournalBtn) hudJournalBtn.addEventListener('click', toggleJournalModal);
  if (btnCloseJournal) btnCloseJournal.addEventListener('click', closeJournalModal);
  if (btnDoneJournal) btnDoneJournal.addEventListener('click', closeJournalModal);
  if (journalModal) {
    journalModal.addEventListener('click', (e) => {
      if (e.target === journalModal) closeJournalModal();
    });
  }
  
  globalEvents.on('journal:entry_added', () => {
    updateJournalBadge();
    if (journalModal && journalModal.classList.contains('active')) {
      renderJournalModal();
    }
  });
  
  // Pedestal Riddle Dialog Elements & Logic
  const pedestalModal = document.getElementById('pedestal-modal');
  const pedestalModalTitle = document.getElementById('pedestal-modal-title');
  const pedestalModalStatus = document.getElementById('pedestal-modal-status');
  const pedestalModalHint = document.getElementById('pedestal-modal-hint');
  const btnClosePedestal = document.getElementById('btn-pedestal-close');
  
  function openPedestalModal(data) {
    if (!pedestalModal) return;
    if (pedestalModalTitle) pedestalModalTitle.textContent = data.pedestalName || 'Ancient Pedestal';
    if (pedestalModalHint) pedestalModalHint.textContent = `"${data.riddleHint || 'A quiet plinth awaiting a relic.'}"`;
    if (pedestalModalStatus) {
      if (data.socketedItem) {
        pedestalModalStatus.textContent = `Holding: ${data.socketedItem.symbol || ''} ${data.socketedItem.name || 'Relic'}`;
      } else {
        pedestalModalStatus.textContent = 'Empty socket awaiting an offering';
      }
    }
    pedestalModal.classList.add('active');
    ctx.setViewObscured(true, 'pedestal_modal');
  }
  
  function closePedestalModal() {
    if (pedestalModal) {
      pedestalModal.classList.remove('active');
      ctx.setViewObscured(false, 'pedestal_modal');
    }
  }
  
  if (btnClosePedestal) btnClosePedestal.addEventListener('click', closePedestalModal);
  
  // Restart Confirmation Dialog Elements & Logic
  const restartConfirmModal = document.getElementById('restart-confirm-modal');
  const btnConfirmRestart = document.getElementById('btn-confirm-restart');
  const btnCancelRestart = document.getElementById('btn-cancel-restart');
  
  function promptRestartConfirmation() {
    if (restartConfirmModal) {
      restartConfirmModal.classList.add('active');
      ctx.setViewObscured(true, 'restart_modal');
    }
  }
  
  function cancelRestart() {
    if (restartConfirmModal) {
      restartConfirmModal.classList.remove('active');
      ctx.setViewObscured(false, 'restart_modal');
    }
  }
  
  function confirmRestart() {
    cancelRestart();
    ctx.resetLastRenderedKeyIds();
    if (window.gameLoop) {
      window.gameLoop.restartLevel();
    }
    ctx.showToast('Level restarted!', 'info');
  }
  
  if (btnConfirmRestart) btnConfirmRestart.addEventListener('click', confirmRestart);
  if (btnCancelRestart) btnCancelRestart.addEventListener('click', cancelRestart);
  
  // Diagnostic Bug Bundle Exporter & GitHub Routing (BL-34)
  function reportDiagnosticIssue() {
    audioFX.playClick();
    const bundle = StorageManager.exportDiagnosticBugBundle({
      levelId: ctx.currentLevel?.id,
      levelTitle: ctx.currentLevel?.title,
      mode: ctx.isCustomMode ? 'custom' : (ctx.isStoryMode ? 'story' : (ctx.isTutorial ? 'tutorial' : 'campaign')),
      history: typeof ctx.getGameActivityHistory() !== 'undefined' ? ctx.getGameActivityHistory().slice(0, 15) : [],
    });
    if (bundle && bundle.githubIssueUrl) {
      window.open(bundle.githubIssueUrl, '_blank');
      ctx.showToast('Bug diagnostics generated for GitHub report!', 'info');
    } else {
      window.open('https://github.com/InbarRose/casual-maze-game/issues/new?template=bug_report.yml', '_blank');
    }
  }
  
  // Prestige Victory Confetti Particle Cannon (BL-38)
  let confettiAnimId = null;
  function launchVictoryConfetti() {
    const canvas = document.getElementById('victory-confetti-canvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
  
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
  
    const colors = ['#f59e0b', '#ec4899', '#3b82f6', '#10b981', '#8b5cf6', '#ef4444', '#eab308'];
    const particles = [];
    const particleCount = 70;
  
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: width * 0.5 + (Math.random() - 0.5) * 120,
        y: height * 0.42,
        vx: (Math.random() - 0.5) * 14,
        vy: -Math.random() * 11 - 5,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 10,
        gravity: 0.28,
        wobble: Math.random() * 10,
        wobbleSpeed: Math.random() * 0.1 + 0.05,
        opacity: 1,
      });
    }
  
    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
    const startTime = performance.now();
  
    function updateConfetti(now) {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);
  
      let activeCount = 0;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.98;
        p.rotation += p.rotSpeed;
        p.wobble += p.wobbleSpeed;
  
        if (elapsed > 1800) {
          p.opacity = Math.max(0, p.opacity - 0.02);
        }
  
        if (p.opacity > 0 && p.y < height + 60) {
          activeCount++;
          ctx.save();
          ctx.translate(p.x + Math.sin(p.wobble) * 3, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.opacity;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }
  
      if (activeCount > 0 && elapsed < 3500) {
        confettiAnimId = requestAnimationFrame(updateConfetti);
      } else {
        ctx.clearRect(0, 0, width, height);
        confettiAnimId = null;
      }
    }
  
    confettiAnimId = requestAnimationFrame(updateConfetti);
  }
  
  function stopVictoryConfetti() {
    if (confettiAnimId) {
      cancelAnimationFrame(confettiAnimId);
      confettiAnimId = null;
    }
    const canvas = document.getElementById('victory-confetti-canvas');
    if (canvas && canvas.getContext) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  return {
    inspectModal,
    hudLoreCard,
    hudJournalCount,
    journalModal,
    pedestalModal,
    restartConfirmModal,
    getLoreCardOpenedAtSteps: () => loreCardOpenedAtSteps,
    openInspectModal,
    closeInspectModal,
    openLoreCard,
    closeLoreCard,
    updateJournalBadge,
    openInventoryModal,
    openJournalModal,
    closeJournalModal,
    toggleJournalModal,
    openPedestalModal,
    closePedestalModal,
    promptRestartConfirmation,
    cancelRestart,
    confirmRestart,
    reportDiagnosticIssue,
    launchVictoryConfetti,
    stopVictoryConfetti,
  };
}
