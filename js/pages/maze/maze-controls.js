/**
 * Active Labyrinth Virtual Controls, Draggables, HUD Collapse, Dropdowns, Zoom & Touch Mode (ADR-007)
 * Extracted from js/pages/maze-page.js (DISC-03).
 */

import { StorageManager } from '../../core/storage.js';
import { globalEvents } from '../../core/events.js';
import { audioFX } from '../../ui/audio-fx.js';
import { getFeedbackModal } from '../../ui/app-header.js';
import { overlayManager } from '../../ui/overlay-manager.js';

export function initMazeControls(ctx) {
  // Mobile Virtual Controls Binding & Auto-Repeat
  function bindVirtualButton(btnId, keyCode) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
  
    let repeatTimer = null;
    let initialTimer = null;
  
    const clearTimers = () => {
      if (initialTimer) { clearTimeout(initialTimer); initialTimer = null; }
      if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
    };
  
    const triggerDown = (e) => {
      if (e && e.cancelable) e.preventDefault();
      window.dispatchEvent(new KeyboardEvent('keydown', { code: keyCode, bubbles: true }));
  
      clearTimers();
  
      // Directional movement auto-repeats on continuous touch/hold
      if (keyCode.startsWith('Arrow')) {
        initialTimer = setTimeout(() => {
          repeatTimer = setInterval(() => {
            window.dispatchEvent(new KeyboardEvent('keydown', { code: keyCode, bubbles: true }));
          }, 115);
        }, 220);
      }
    };
  
    const triggerUp = (e) => {
      if (e && e.cancelable) e.preventDefault();
      clearTimers();
      window.dispatchEvent(new KeyboardEvent('keyup', { code: keyCode, bubbles: true }));
    };
  
    btn.addEventListener('touchstart', triggerDown, { passive: false });
    btn.addEventListener('touchend', triggerUp, { passive: false });
    btn.addEventListener('touchcancel', triggerUp, { passive: false });
    btn.addEventListener('mousedown', triggerDown);
    btn.addEventListener('mouseup', triggerUp);
    btn.addEventListener('mouseleave', triggerUp);
  }
  
  bindVirtualButton('vbtn-up', 'ArrowUp');
  bindVirtualButton('vbtn-down', 'ArrowDown');
  bindVirtualButton('vbtn-left', 'ArrowLeft');
  bindVirtualButton('vbtn-right', 'ArrowRight');
  bindVirtualButton('vbtn-act', 'KeyE');
  bindVirtualButton('vbtn-rot-l', 'KeyQ');
  bindVirtualButton('vbtn-rot-r', 'KeyC');
  
  // Mobile More Controls Drawer Wiring (BL-122)
  const mobileMoreDrawer = document.getElementById('mobile-more-drawer');
  const btnVMore = document.getElementById('vbtn-more');
  const btnCloseMobileMore = document.getElementById('btn-close-mobile-more');
  
  function toggleMobileMore(show) {
    if (!mobileMoreDrawer) return;
    const shouldShow = typeof show === 'boolean' ? show : mobileMoreDrawer.classList.contains('hidden');
    mobileMoreDrawer.classList.toggle('hidden', !shouldShow);
  }
  
  if (btnVMore) {
    btnVMore.addEventListener('click', (e) => {
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      audioFX.playClick();
      toggleMobileMore();
    });
  }
  
  if (btnCloseMobileMore) {
    btnCloseMobileMore.addEventListener('click', (e) => {
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      audioFX.playClick();
      toggleMobileMore(false);
    });
  }
  
  document.getElementById('mbtn-zoom-out')?.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    audioFX.playClick();
    ctx.getGameLoop()?.zoomOut();
  });
  document.getElementById('mbtn-zoom-reset')?.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    audioFX.playClick();
    ctx.getGameLoop()?.resetZoom();
  });
  document.getElementById('mbtn-zoom-in')?.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    audioFX.playClick();
    ctx.getGameLoop()?.zoomIn();
  });
  document.getElementById('mbtn-minimap')?.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    document.getElementById('btn-topbar-minimap')?.click();
  });
  document.getElementById('mbtn-feed')?.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    document.getElementById('btn-hud-feed-pill')?.click();
  });
  document.getElementById('mbtn-touch-mode')?.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    document.getElementById('btn-touch-mode-toggle')?.click();
  });
  document.getElementById('mbtn-minimal-view')?.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    document.getElementById('btn-hud-collapse')?.click();
  });
  document.getElementById('mbtn-journal')?.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    document.getElementById('hud-journal-btn')?.click();
  });
  document.getElementById('mbtn-pause')?.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    document.getElementById('btn-open-menu')?.click();
  });
  
  document.addEventListener('click', (e) => {
    if (mobileMoreDrawer && !mobileMoreDrawer.classList.contains('hidden')) {
      if (!e.target?.closest?.('#mobile-more-drawer') && !e.target?.closest?.('#vbtn-more')) {
        toggleMobileMore(false);
      }
    }
  });
  
  
  // Movable & Dockable Mobile Virtual Controls
  function initDraggableControls() {
    const controls = document.getElementById('virtual-controls');
    const handle = document.getElementById('dpad-drag-handle');
    const dockBtn = document.getElementById('btn-dock-toggle');
    const minBtn = document.getElementById('btn-dpad-minimize');
    if (!controls || !handle) return;
  
    const DOCKS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
  
    function applyDock(dock) {
      if (!controls) return;
      if (controls.style) {
        controls.style.left = '';
        controls.style.top = '';
        controls.style.right = '';
        controls.style.bottom = '';
      }
      if (!controls.dataset) controls.dataset = {};
      controls.dataset.dock = dock;
      if (typeof controls.setAttribute === 'function') {
        controls.setAttribute('data-dock', dock);
      }
    }
  
    function setFreePos(x, y) {
      if (!controls) return;
      if (!controls.dataset) controls.dataset = {};
      controls.dataset.dock = 'custom';
      if (typeof controls.setAttribute === 'function') {
        controls.setAttribute('data-dock', 'custom');
      }
      if (controls.style) {
        controls.style.left = `${x}px`;
        controls.style.top = `${y}px`;
        controls.style.right = 'auto';
        controls.style.bottom = 'auto';
      }
    }
  
    // Restore saved controls dock/position or default to top-left
    try {
      const saved = localStorage.getItem('maze_controls_position');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.dock) {
          applyDock(parsed.dock);
        } else if (parsed.left !== undefined && parsed.top !== undefined) {
          setFreePos(parsed.left, parsed.top);
        }
      } else {
        applyDock('top-left');
      }
    } catch (err) {
      applyDock('top-left');
    }
  
    // Repositioning drag logic
    let isDragging = false;
    let startX = 0, startY = 0;
    let initLeft = 0, initTop = 0;
  
    const onDragStart = (clientX, clientY) => {
      isDragging = true;
      startX = clientX;
      startY = clientY;
      const rect = controls.getBoundingClientRect ? controls.getBoundingClientRect() : { left: 16, top: 68 };
      initLeft = rect.left || 16;
      initTop = rect.top || 68;
      if (controls.classList?.add) controls.classList.add('is-dragging');
    };
  
    const onDragMove = (clientX, clientY) => {
      if (!isDragging) return;
      const dx = clientX - startX;
      const dy = clientY - startY;
      let newLeft = initLeft + dx;
      let newTop = initTop + dy;
  
      const padW = controls.offsetWidth || 160;
      const padH = controls.offsetHeight || 180;
      const maxW = (window.innerWidth || 800) - padW - 8;
      const maxH = (window.innerHeight || 600) - padH - 8;
  
      newLeft = Math.max(8, Math.min(maxW, newLeft));
      newTop = Math.max(8, Math.min(maxH, newTop));
  
      setFreePos(newLeft, newTop);
    };
  
    const onDragEnd = () => {
      if (!isDragging) return;
      isDragging = false;
      if (controls.classList?.remove) controls.classList.remove('is-dragging');
      const rect = controls.getBoundingClientRect ? controls.getBoundingClientRect() : { left: initLeft, top: initTop };
      try {
        localStorage.setItem('maze_controls_position', JSON.stringify({ left: Math.round(rect.left || initLeft), top: Math.round(rect.top || initTop) }));
      } catch (e) {}
      overlayManager.detectAndResolveConflicts();
    };
  
    handle.addEventListener('mousedown', (e) => {
      if (e.target.closest?.('.dpad-tool-btn')) return;
      e.preventDefault();
      onDragStart(e.clientX, e.clientY);
      const onMouseMove = (ev) => onDragMove(ev.clientX, ev.clientY);
      const onMouseUp = () => {
        onDragEnd();
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
      };
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    });
  
    handle.addEventListener('touchstart', (e) => {
      if (e.target.closest?.('.dpad-tool-btn')) return;
      const touch = e.touches[0];
      onDragStart(touch.clientX, touch.clientY);
    }, { passive: true });
  
    handle.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      if (e.cancelable) e.preventDefault();
      const touch = e.touches[0];
      onDragMove(touch.clientX, touch.clientY);
    }, { passive: false });
  
    handle.addEventListener('touchend', onDragEnd, { passive: true });
    handle.addEventListener('touchcancel', onDragEnd, { passive: true });
  
    dockBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const currentDock = (controls.dataset && controls.dataset.dock) || (typeof controls.getAttribute === 'function' ? controls.getAttribute('data-dock') : null) || 'top-left';
      const nextDock = DOCKS[(DOCKS.indexOf(currentDock) + 1) % DOCKS.length];
      applyDock(nextDock);
      try {
        localStorage.setItem('maze_controls_position', JSON.stringify({ dock: nextDock }));
      } catch (e) {}
      overlayManager.detectAndResolveConflicts();
    });
  
    minBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      controls.classList.toggle('minimized');
      const isMin = controls.classList.contains('minimized');
      minBtn.textContent = isMin ? '▲' : '_';
    });
  
    // Collapsible Minimap Radar & Top Bar Integration (BL-67, BL-117)
    const minimapContainer = document.getElementById('minimap-container');
    const minMinimapBtn = document.getElementById('btn-minimap-minimize');
    const btnTopbarMinimap = document.getElementById('btn-topbar-minimap');
  
    if (minimapContainer) {
      if (minMinimapBtn) {
        minMinimapBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          audioFX.playClick();
          const isMin = overlayManager.toggleMinimap();
          try {
            localStorage.setItem('maze_minimap_minimized', isMin ? 'true' : 'false');
          } catch (err) {}
        });
      }
  
      if (btnTopbarMinimap) {
        btnTopbarMinimap.addEventListener('click', (e) => {
          e.stopPropagation();
          audioFX.playClick();
          const isMin = overlayManager.toggleMinimap();
          try {
            localStorage.setItem('maze_minimap_minimized', isMin ? 'true' : 'false');
          } catch (err) {}
        });
      }
  
      minimapContainer.addEventListener('click', (e) => {
        if (minimapContainer.classList.contains('is-minimized')) {
          audioFX.playClick();
          const isMin = overlayManager.toggleMinimap(false);
          try {
            localStorage.setItem('maze_minimap_minimized', 'false');
          } catch (err) {}
        }
      });
  
      try {
        if (localStorage.getItem('maze_minimap_minimized') === 'true') {
          overlayManager.toggleMinimap(true);
        }
      } catch (err) {}
    }
  }
  
  initDraggableControls();
  
  // Responsive HUD Collapse Controller & Minimal Mode Exit (BL-92, BL-120, Issue #82)
  const gameHudTop = document.querySelector('.game-hud-top');
  const btnHudCollapse = document.getElementById('btn-hud-collapse');
  const btnExitMinimal = document.getElementById('btn-exit-minimal-mode');
  const hudBtnBug = document.getElementById('hud-btn-bug');
  
  if (hudBtnBug) {
    hudBtnBug.addEventListener('click', (e) => {
      e.stopPropagation();
      audioFX.playClick();
      const feedbackModal = getFeedbackModal();
      if (feedbackModal) feedbackModal.open();
    });
  }
  
  if (gameHudTop && btnHudCollapse) {
    function applyHudCollapsed(collapsed) {
      gameHudTop.classList.toggle('hud-collapsed', collapsed);
      btnHudCollapse.title = collapsed ? 'Expand HUD Bar [H]' : 'Collapse HUD Bar [H]';
      if (btnExitMinimal) {
        btnExitMinimal.classList.toggle('hidden', !collapsed);
      }
      try {
        localStorage.setItem('maze_hud_collapsed', collapsed ? 'true' : 'false');
      } catch (err) {}
    }
  
    btnHudCollapse.addEventListener('click', (e) => {
      e.stopPropagation();
      audioFX.playClick();
      applyHudCollapsed(!gameHudTop.classList.contains('hud-collapsed'));
    });
  
    if (btnExitMinimal) {
      btnExitMinimal.addEventListener('click', (e) => {
        e.stopPropagation();
        audioFX.playClick();
        applyHudCollapsed(false);
        if (window.gameLoop && window.gameLoop.mouseMoveMode === 'drag_only') {
          window.gameLoop.mouseMoveMode = 'both';
          const btnTouch = document.getElementById('btn-touch-mode-toggle');
          if (btnTouch) {
            btnTouch.innerHTML = '👆 <span class="hide-mobile" id="touch-mode-label">Tap Move</span>';
            btnTouch.classList.add('active');
          }
        }
      });
    }
  
    try {
      if (localStorage.getItem('maze_hud_collapsed') === 'true') {
        applyHudCollapsed(true);
      }
    } catch (err) {}
  }
  
  // Single-Button Menu Dropdowns Manager (BL-121, ADR-0031)
  function initHudDropdowns() {
    const dropdownWraps = document.querySelectorAll('.hud-dropdown-wrap');
    dropdownWraps.forEach(wrap => {
      const trigger = wrap.querySelector('.hud-dropdown-trigger');
      const menu = wrap.querySelector('.hud-dropdown-menu');
      if (!trigger || !menu) return;
  
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = menu.classList.contains('active');
        // Close other active dropdowns
        document.querySelectorAll('.hud-dropdown-menu.active').forEach(m => {
          if (m !== menu) {
            m.classList.remove('active');
            const t = m.closest('.hud-dropdown-wrap')?.querySelector('.hud-dropdown-trigger');
            if (t) t.setAttribute('aria-expanded', 'false');
          }
        });
        menu.classList.toggle('active', !isOpen);
        trigger.setAttribute('aria-expanded', String(!isOpen));
        audioFX.playClick();
      });
    });
  
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.hud-dropdown-wrap')) {
        document.querySelectorAll('.hud-dropdown-menu.active').forEach(m => {
          m.classList.remove('active');
          const t = m.closest('.hud-dropdown-wrap')?.querySelector('.hud-dropdown-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        });
      }
    });
  
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.hud-dropdown-menu.active').forEach(m => {
          m.classList.remove('active');
          const t = m.closest('.hud-dropdown-wrap')?.querySelector('.hud-dropdown-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        });
      }
    });
  }
  
  initHudDropdowns();
  
  // Check persisted controls hint visibility
  try {
    if (localStorage.getItem('maze_controls_hint_hidden') === 'true') {
      const hintBar = document.querySelector('.controls-hint-bar');
      if (hintBar) hintBar.classList.add('hidden');
    }
  } catch (_) {}
  
  
  // Viewport Zoom UI Wiring (BL-87)
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const hudZoomBadge = document.getElementById('hud-zoom-badge');
  
  function updateZoomBadge(zoom) {
    if (hudZoomBadge) {
      hudZoomBadge.textContent = `${Math.round((zoom || 1.0) * 100)}%`;
    }
  }
  
  if (window.gameLoop?.camera) {
    updateZoomBadge(window.gameLoop.camera.zoom);
  }
  
  btnZoomIn?.addEventListener('click', () => {
    audioFX.playClick();
    if (window.gameLoop) {
      window.gameLoop.zoomIn();
    }
  });
  
  btnZoomOut?.addEventListener('click', () => {
    audioFX.playClick();
    if (window.gameLoop) {
      window.gameLoop.zoomOut();
    }
  });
  
  hudZoomBadge?.addEventListener('click', () => {
    audioFX.playClick();
    if (window.gameLoop) {
      window.gameLoop.resetZoom();
    }
  });
  
  globalEvents.on('camera:zoom_changed', ({ zoom }) => {
    updateZoomBadge(zoom);
  });
  
  // Mobile Touch Navigation Mode UI Wiring (BL-116)
  const btnTouchModeToggle = document.getElementById('btn-touch-mode-toggle');
  function updateTouchModeUI(mode) {
    const isTap = mode !== 'drag_only';
    if (btnTouchModeToggle) {
      btnTouchModeToggle.title = isTap
        ? 'Mode: Tap to Move (Pathfinding BFS) — Click to switch to Hold & Drag Steer'
        : 'Mode: Hold & Drag Steer — Click to switch to Tap to Move (Pathfinding BFS)';
      btnTouchModeToggle.innerHTML = isTap
        ? '👆 <span class="hide-mobile" id="touch-mode-label">Tap Move</span>'
        : '🕹️ <span class="hide-mobile" id="touch-mode-label">Hold Steer</span>';
      btnTouchModeToggle.classList.toggle('active', isTap);
    }
  }
  
  if (window.gameLoop) {
    updateTouchModeUI(window.gameLoop.mouseMoveMode);
  }
  
  btnTouchModeToggle?.addEventListener('click', () => {
    audioFX.playClick();
    if (window.gameLoop) {
      const next = window.gameLoop.toggleTouchNavigationMode();
      updateTouchModeUI(next);
    }
  });
  
  globalEvents.on('settings:controls_changed', ({ mouseMoveMode }) => {
    if (mouseMoveMode) updateTouchModeUI(mouseMoveMode);
  });
  
  if (window.gameLoop?.renderer) {
    ctx.updatePerspectiveButton(window.gameLoop.renderer.perspective);
  }
  
  ctx.btnPerspective?.addEventListener('click', () => {
    audioFX.playClick();
    if (window.gameLoop) {
      window.gameLoop.togglePerspective();
    }
  });
  
  globalEvents.on('perspective:toggled', ({ mode }) => {
    ctx.updatePerspectiveButton(mode);
    const modeName = mode === 'angled' ? 'Angled 2.5D Sprite View' : 'Classic Top-Down View';
    ctx.showToast(`Perspective: ${modeName}`, 'info');
    ctx.addActivityLog(`View perspective switched to <strong>${modeName}</strong>`, 'info', '📐', 'info');
  });
  
  globalEvents.on('teleport:warped', (data) => {
    audioFX.playTeleport();
    ctx.showToast(`Dimensional warp through ${data.name || 'Teleporter'}!`, 'success');
    ctx.addActivityLog(`Warped through <strong>${data.name || 'Teleporter'}</strong> to (${data.to.x}, ${data.to.y}, ${data.to.z ?? 0})`, 'success', '🌀', 'mech');
  });
  
  globalEvents.on('player:hazard_hit', (data) => {
    audioFX.playHazardHit();
    ctx.showToast(`Struck by ${data.name || 'Hazard'}! Returning to spawn.`, 'warning');
    ctx.addActivityLog(`Struck by <strong>${data.name || 'Hazard'}</strong> at (${data.x}, ${data.y})! Respawned.`, 'warning', '⚠️', 'warning');
  });
  
  globalEvents.on('puzzle:solved', (data) => {
    audioFX.playVictory();
    ctx.showToast(`Mystic seal unlocked: ${data.name || 'Gate'}!`, 'success');
    ctx.addActivityLog(`Solved mystic seal for <strong>${data.name || 'Gate'}</strong>!`, 'success', '✨', 'mech');
  });
  
  globalEvents.on('signpost:read', (data) => {
    ctx.addActivityLog(`Read <strong>${data.title}</strong>: "${data.text}" <em>— ${data.author}</em>`, 'info', '📜', 'lore');
  });
  
  globalEvents.on('folio:collected', (data) => {
    audioFX.playVictory();
    ctx.showToast(`Collected Architect's Folio: ${data.title}!`, 'success');
    ctx.addActivityLog(`Collected <strong>${data.title}</strong> at <code>${data.coordString}</code>! Added to Codex.`, 'success', '📖', 'lore');
  });
  
  globalEvents.on('wall_decor:inspected', (data) => {
    const icon = data.decorType === 'note' ? '📝' : (data.decorType === 'painting' ? '🖼️' : (data.decorType === 'tapestry' ? '🚩' : (data.decorType === 'runic_plate' ? '🪙' : '🗿')));
    ctx.addActivityLog(`Examined <strong>${data.title}</strong>: "${data.text || data.message || ''}"`, 'info', icon, 'lore');
  });
  

  return {
    btnHudCollapse,
  };
}
