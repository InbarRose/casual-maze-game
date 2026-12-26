/**
 * Active Labyrinth Activity Log Modal, Live Action Feed, Toasts & Perspective UI (ADR-007)
 * Extracted from js/pages/maze-page.js (DISC-03).
 */

import { StorageManager } from '../../core/storage.js';
import { globalEvents } from '../../core/events.js';
import { audioFX } from '../../ui/audio-fx.js';
import { overlayManager, OVERLAY_CATEGORIES, OVERLAY_PRIORITIES } from '../../ui/overlay-manager.js';
import { BlueprintTooltipController } from '../../ui/blueprint-tooltip.js';

export function createMazeHudAndFeedController(ctx) {
  // Activity Log & Telemetry Modal Elements
  const activityModal = document.getElementById('activity-log-modal');
  const activityModalList = document.getElementById('activity-modal-list');
  const btnActivityLog = document.getElementById('btn-activity-log');
  const btnQuickDownloadLog = document.getElementById('btn-quick-download-log');
  const btnCloseLogModal = document.getElementById('btn-close-log-modal');
  const btnModalDismissLog = document.getElementById('btn-modal-dismiss-log');
  const btnModalDownloadLog = document.getElementById('btn-modal-download-log');
  const btnModalCopyLog = document.getElementById('btn-modal-copy-log');
  const logModalLevelName = document.getElementById('log-modal-level-name');
  const logModalTime = document.getElementById('log-modal-time');
  const logModalSteps = document.getElementById('log-modal-steps');
  const logModalKeys = document.getElementById('log-modal-keys');
  const logCountAll = document.getElementById('log-count-all');
  const filterButtons = document.querySelectorAll('.activity-filter-bar .filter-btn');
  
  let currentLogFilter = 'all';
  const gameActivityHistory = [];
  
  function renderActivityModalList() {
    if (!activityModalList) return;
    activityModalList.innerHTML = '';
  
    const filtered = gameActivityHistory.filter(item => {
      if (currentLogFilter === 'all') return true;
      if (currentLogFilter === 'lore') return item.category === 'lore';
      if (currentLogFilter === 'key-door') return item.category === 'key' || item.category === 'door' || item.category === 'item';
      if (currentLogFilter === 'lever') return item.category === 'lever' || item.category === 'mech';
      if (currentLogFilter === 'warning') return item.category === 'warning';
      return true;
    });
  
    if (filtered.length === 0) {
      activityModalList.innerHTML = '<div class="activity-empty-state">No matching events in log.</div>';
      return;
    }
  
    for (const entry of filtered) {
      const row = document.createElement('div');
      row.className = `log-entry-row ${entry.category || 'info'}`;
      row.innerHTML = `
        <span class="log-time">${entry.timeStr}</span>
        <span style="font-size: 1rem; line-height: 1;">${entry.icon}</span>
        <div style="flex: 1;">${entry.message}</div>
      `;
      activityModalList.appendChild(row);
    }
  }
  
  function openActivityLogModal() {
    if (!activityModal) return;
    if (logModalLevelName) logModalLevelName.textContent = ctx.currentLevel.title || 'Labyrinth';
    if (logModalTime && window.gameLoop) logModalTime.textContent = ctx.formatTime(window.gameLoop.elapsedTime);
    if (logModalSteps && window.gameLoop) logModalSteps.textContent = window.gameLoop.player.stepsTaken;
    if (logModalKeys && window.gameLoop) logModalKeys.textContent = window.gameLoop.player.inventory.length;
    if (logCountAll) logCountAll.textContent = gameActivityHistory.length;
  
    renderActivityModalList();
    activityModal.classList.add('active');
    ctx.setViewObscured(true, 'activity_modal');
  }
  
  function closeActivityLogModal() {
    if (activityModal) {
      activityModal.classList.remove('active');
      ctx.setViewObscured(false, 'activity_modal');
    }
  }
  
  function toggleActivityLogModal() {
    if (activityModal && activityModal.classList.contains('active')) {
      closeActivityLogModal();
    } else {
      openActivityLogModal();
    }
  }
  
  // Filter Buttons
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentLogFilter = btn.dataset.filter || 'all';
      renderActivityModalList();
    });
  });
  
  if (btnActivityLog) btnActivityLog.addEventListener('click', toggleActivityLogModal);
  if (btnCloseLogModal) btnCloseLogModal.addEventListener('click', closeActivityLogModal);
  if (btnModalDismissLog) btnModalDismissLog.addEventListener('click', closeActivityLogModal);
  
  if (btnQuickDownloadLog) {
    btnQuickDownloadLog.addEventListener('click', () => {
      const fn = ctx.getGameLoop().downloadDebugLog();
      showToast(`📥 Saved debug log ${fn || ''} to Downloads!`, 'success');
    });
  }
  
  if (btnModalDownloadLog) {
    btnModalDownloadLog.addEventListener('click', () => {
      const fn = ctx.getGameLoop().downloadDebugLog();
      showToast(`📥 Saved debug log ${fn || ''} to Downloads!`, 'success');
    });
  }
  
  if (btnModalCopyLog) {
    btnModalCopyLog.addEventListener('click', async () => {
      try {
        const json = ctx.getGameLoop().getDebugLogJSON();
        await navigator.clipboard.writeText(json);
        showToast('Debug log JSON copied to clipboard!', 'success');
      } catch (err) {
        showToast('Failed to copy to clipboard', 'error');
      }
    });
  }
  
  document.getElementById('btn-modal-watch-replay')?.addEventListener('click', () => {
    audioFX.playClick();
    if (window.gameLoop) {
      const replay = window.gameLoop.getReplayPayload();
      sessionStorage.setItem('casual_maze_last_replay', JSON.stringify(replay));
      window.open('test.html?mode=replay&source=last_run&autoplay=1', '_blank');
    }
  });
  
  document.getElementById('btn-modal-report-issue')?.addEventListener('click', ctx.reportDiagnosticIssue);
  

  // Real-Time In-Game Action Activity Feed & Category Filter Controls (BL-81, BL-94)
  const activityFeedEl = document.getElementById('game-activity-feed');
  const activityFeedItemsEl = document.getElementById('activity-feed-items');
  const btnFeedToggle = document.getElementById('btn-feed-toggle');
  const btnFeedHistory = document.getElementById('btn-feed-history');
  const activityFeedTitle = document.getElementById('activity-feed-title');
  const feedPills = document.querySelectorAll('.activity-filter-pills .feed-pill');
  let currentFeedCategory = 'all';
  
  function setFeedFilter(filter) {
    currentFeedCategory = filter;
    feedPills.forEach(pill => {
      pill.classList.toggle('active', pill.dataset.filter === filter);
    });
    if (activityFeedItemsEl) {
      for (const child of activityFeedItemsEl.children) {
        const itemCat = child.dataset.category || 'info';
        const matches = currentFeedCategory === 'all' ||
          (currentFeedCategory === 'lore' && itemCat === 'lore') ||
          (currentFeedCategory === 'mech' && (itemCat === 'mech' || itemCat === 'lever' || itemCat === 'door')) ||
          (currentFeedCategory === 'item' && (itemCat === 'item' || itemCat === 'key'));
        child.style.display = matches ? 'flex' : 'none';
      }
    }
  }
  
  feedPills.forEach(pill => {
    pill.addEventListener('click', (e) => {
      e.stopPropagation();
      setFeedFilter(pill.dataset.filter);
      audioFX.playTabClick();
    });
  });
  
  const btnHudFeedPill = document.getElementById('btn-hud-feed-pill');
  if (btnHudFeedPill && activityFeedEl) {
    btnHudFeedPill.addEventListener('click', (e) => {
      e.stopPropagation();
      audioFX.playClick();
      overlayManager.toggleActivityFeed();
    });
  }
  
  if (btnFeedToggle && activityFeedEl) {
    btnFeedToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      audioFX.playClick();
      overlayManager.toggleActivityFeed();
    });
  }
  
  if (btnFeedHistory) {
    btnFeedHistory.addEventListener('click', (e) => {
      e.stopPropagation();
      audioFX.playClick();
      openActivityLogModal();
    });
  }
  
  if (activityFeedTitle) {
    activityFeedTitle.addEventListener('click', (e) => {
      e.stopPropagation();
      audioFX.playClick();
      openActivityLogModal();
    });
  }
  
  // Draggable & Movable Activity Feed Bar (BL-116)
  const feedHeader = document.getElementById('activity-feed-header');
  if (activityFeedEl && feedHeader) {
    let isDraggingFeed = false;
    let feedStartX = 0, feedStartY = 0;
    let feedInitLeft = 0, feedInitTop = 0;
  
    const onFeedDragStart = (clientX, clientY) => {
      if (activityFeedEl.classList.contains('minimized')) return;
      isDraggingFeed = true;
      feedStartX = clientX;
      feedStartY = clientY;
      const rect = activityFeedEl.getBoundingClientRect();
      feedInitLeft = rect.left;
      feedInitTop = rect.top;
      activityFeedEl.classList.add('is-dragging');
      activityFeedEl.style.bottom = 'auto';
      activityFeedEl.style.left = `${feedInitLeft}px`;
      activityFeedEl.style.top = `${feedInitTop}px`;
    };
  
    const onFeedDragMove = (clientX, clientY) => {
      if (!isDraggingFeed) return;
      const dx = clientX - feedStartX;
      const dy = clientY - feedStartY;
      const maxW = window.innerWidth - (activityFeedEl.offsetWidth || 280);
      const maxH = window.innerHeight - (activityFeedEl.offsetHeight || 80);
      const newLeft = Math.max(6, Math.min(maxW - 6, feedInitLeft + dx));
      const newTop = Math.max(6, Math.min(maxH - 6, feedInitTop + dy));
      activityFeedEl.style.left = `${Math.round(newLeft)}px`;
      activityFeedEl.style.top = `${Math.round(newTop)}px`;
    };
  
    const onFeedDragEnd = () => {
      if (!isDraggingFeed) return;
      isDraggingFeed = false;
      activityFeedEl.classList.remove('is-dragging');
      overlayManager.detectAndResolveConflicts();
    };
  
    feedHeader.addEventListener('mousedown', (e) => {
      if (e.target.closest('.feed-pill') || e.target.closest('.feed-toggle-btn') || e.target.closest('.feed-history-btn')) return;
      e.preventDefault();
      onFeedDragStart(e.clientX, e.clientY);
      const onMouseMove = (ev) => onFeedDragMove(ev.clientX, ev.clientY);
      const onMouseUp = () => {
        onFeedDragEnd();
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
      };
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    });
  
    feedHeader.addEventListener('touchstart', (e) => {
      if (e.target.closest('.feed-pill') || e.target.closest('.feed-toggle-btn') || e.target.closest('.feed-history-btn')) return;
      const t = e.touches[0];
      onFeedDragStart(t.clientX, t.clientY);
    }, { passive: true });
  
    feedHeader.addEventListener('touchmove', (e) => {
      if (!isDraggingFeed) return;
      if (e.cancelable) e.preventDefault();
      const t = e.touches[0];
      onFeedDragMove(t.clientX, t.clientY);
    }, { passive: false });
  
    feedHeader.addEventListener('touchend', onFeedDragEnd, { passive: true });
    feedHeader.addEventListener('touchcancel', onFeedDragEnd, { passive: true });
  }
  
  function addActivityLog(message, type = 'info', icon = 'ℹ️', category = 'info') {
    const timeMs = window.gameLoop ? window.gameLoop.elapsedTime : 0;
    const timeStr = ctx.formatTime(timeMs);
  
    // Record to full activity history
    gameActivityHistory.unshift({
      time: timeMs,
      timeStr,
      message,
      type,
      icon,
      category,
    });
  
    if (logCountAll) logCountAll.textContent = gameActivityHistory.length;
    if (activityModal && activityModal.classList.contains('active')) {
      renderActivityModalList();
    }
  
    // Action Activity Feed item
    const targetContainer = activityFeedItemsEl || activityFeedEl;
    if (targetContainer) {
      const item = document.createElement('div');
      item.className = `activity-log-item ${type}`;
      item.dataset.category = category;
      item.title = 'Click to open full Activity Log History';
      item.style.cursor = 'pointer';
      item.innerHTML = `<span class="activity-log-icon">${icon}</span> <span class="activity-log-text">${message}</span>`;
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        audioFX.playClick();
        openActivityLogModal();
      });
  
      const matches = currentFeedCategory === 'all' ||
        (currentFeedCategory === 'lore' && category === 'lore') ||
        (currentFeedCategory === 'mech' && (category === 'mech' || category === 'lever' || category === 'door')) ||
        (currentFeedCategory === 'item' && (category === 'item' || category === 'key'));
      if (!matches) {
        item.style.display = 'none';
      }
  
      targetContainer.appendChild(item);
      while (targetContainer.children && targetContainer.children.length > 5) {
        if (typeof targetContainer.removeChild === 'function' && targetContainer.firstChild) {
          targetContainer.removeChild(targetContainer.firstChild);
        } else if (targetContainer.firstChild && typeof targetContainer.firstChild.remove === 'function') {
          targetContainer.firstChild.remove();
        } else {
          break;
        }
      }
  
      setTimeout(() => {
        item.style.opacity = '0';
        item.style.transform = 'translateY(-8px)';
        setTimeout(() => item.remove(), 400);
      }, 5500);
    }
  }
  
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
  
  globalEvents.on('key:collected', (data) => {
    audioFX.playKeyPickup();
    const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
    showToast(`Acquired ${data.name || 'Key'}${coords}!`, 'success');
    addActivityLog(`Collected <strong>${data.name || 'Key'}</strong>${coords} (Holding: ${data.inventoryCount || 1})`, 'key-event', '🗝️', 'key');
  });
  
  globalEvents.on('door:unlocked', (data) => {
    audioFX.playDoorUnlock();
    const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
    showToast(`Gate unlocked${coords}!`, 'success');
    addActivityLog(`Unlocked <strong>${data.doorName || 'Gate'}</strong>${coords}`, 'door-event', '🔓', 'door');
  });
  
  globalEvents.on('door:locked', (data) => {
    audioFX.playHazardHit();
    const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
    addActivityLog(`<strong>${data.doorName || 'Gate'}</strong>${coords} is locked! Requires <strong>${data.requiredKeyName || 'Key'}</strong>`, 'locked-warn', '🔒', 'warning');
  });
  
  globalEvents.on('lever:toggled', (data) => {
    audioFX.playLeverToggle(data.state);
    const stateName = data.state ? 'ON' : 'OFF';
    const type = data.state ? 'lever-on' : 'lever-off';
    const icon = data.state ? '⚡' : '🔌';
    const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
    let targetDesc = '';
    if (Array.isArray(data.targets) && data.targets.length > 0) {
      const t0 = data.targets[0];
      targetDesc = ` — Passage ${data.state ? 'opened' : 'closed'} at (${t0.x}, ${t0.y})`;
    }
    showToast(`${data.name || 'Switch'} toggled ${stateName}!`, data.state ? 'success' : 'info');
    addActivityLog(`<strong>${data.name || 'Switch'}</strong>${coords} toggled ${stateName}${targetDesc}`, type, icon, 'lever');
  });
  
  const btnPerspective = document.getElementById('btn-perspective');
  const blueprintTooltip = new BlueprintTooltipController({
    canvas: document.getElementById('game-canvas'),
    getGameLoop: ctx.getGameLoop,
  });
  function updatePerspectiveButton(mode) {
    if (mode !== 'topdown') blueprintTooltip.hide();
    if (!btnPerspective) return;
    const isAngled = mode === 'angled';
    btnPerspective.innerHTML = isAngled
      ? `📐 <span class="hide-mobile">2.5D View [V]</span>`
      : `🗺️ <span class="hide-mobile">Top-Down [V]</span>`;
    btnPerspective.title = isAngled
      ? 'Current: Angled 2.5D Perspective (Press V to switch to Top-Down)'
      : 'Current: Classic Top-Down Perspective (Press V to switch to Angled 2.5D)';
    if (isAngled) {
      btnPerspective.classList.add('btn-primary');
      btnPerspective.classList.remove('btn-secondary');
    } else {
      btnPerspective.classList.remove('btn-primary');
      btnPerspective.classList.add('btn-secondary');
    }
  }
  

  return {
    activityModal,
    btnHudFeedPill,
    btnPerspective,
    getGameActivityHistory: () => gameActivityHistory,
    renderActivityModalList,
    openActivityLogModal,
    closeActivityLogModal,
    toggleActivityLogModal,
    addActivityLog,
    showToast,
    updatePerspectiveButton,
  };
}
