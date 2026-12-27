/**
 * Active Labyrinth Pause Menu, Direct HUD Modals & Victory Drawer Controller (BL-109, BL-115, BL-205, ADR-007)
 * Extracted from js/pages/maze-page.js.
 */

import { StorageManager } from '../../core/storage.js';
import { audioFX } from '../../ui/audio-fx.js';
import { GameMenu } from '../../ui/game-menu.js';
import { getSettingsModal, getProfileModal, getArchitectCodexModal } from '../../ui/app-header.js';

export function createMazePauseAndVictoryController(ctx) {
  const {
    currentLevel,
    formatTime,
    setViewObscured,
    getGameLoop,
    openActivityLogModal,
    promptRestartConfirmation,
    showToast,
    stopVictoryConfetti,
    reportDiagnosticIssue,
    onResetRenderedKeys,
    activityModal,
    victoryModal,
    restartConfirmModal,
    inspectModal,
    pedestalModal,
    tutorialHintCard,
    btnFreePan,
    btnRestart,
    btnReplay,
    btnDownloadLog,
  } = ctx;

  const pauseModalEl = document.getElementById('game-pause-modal');
  const btnOpenMenu = document.getElementById('btn-open-menu');
  const btnPauseClose = document.getElementById('btn-pause-close');

  const handleSaveGameProgress = () => {
    const filename = StorageManager.downloadSaveFile();
    showToast(`📥 Saved backup ${filename} to Downloads folder!`, 'success');
  };

  const gameMenu = new GameMenu({
    modalEl: pauseModalEl,
    onResume: () => {
      audioFX.playModalClose();
      setViewObscured(false, 'pause_menu');
      if (window.gameLoop && !window.gameLoop.isRunning) {
        window.gameLoop.start();
      }
    },
    onRestart: () => {
      audioFX.playClick();
      promptRestartConfirmation();
    },
    onTogglePerspective: () => {
      audioFX.playClick();
      if (window.gameLoop) window.gameLoop.togglePerspective();
    },
    onToggleFreePan: () => {
      audioFX.playClick();
      if (window.gameLoop) window.gameLoop.toggleFreePan();
    },
    onOpenLog: () => {
      audioFX.playModalOpen();
      openActivityLogModal();
    },
    onOpenHint: () => {
      audioFX.playModalOpen();
      if (tutorialHintCard) {
        tutorialHintCard.style.display = 'block';
        tutorialHintCard.classList.remove('minimized');
      }
    },
    onWatchWalkthrough: () => {
      audioFX.playClick();
      window.open(`test.html?mode=replay&level=${currentLevel.id}&autoplay=1`, '_blank');
    },
    onReportIssue: () => {
      audioFX.playClick();
      window.open('https://github.com/InbarRose/casual-maze-game/issues/new?template=bug_report.yml', '_blank');
    },
    onSaveProgress: () => {
      audioFX.playClick();
      handleSaveGameProgress();
    },
    onToggleSound: () => {
      const isMuted = audioFX.toggleMute();
      if (!isMuted) audioFX.playClick();
      showToast(isMuted ? 'Sound FX Muted' : 'Sound FX Enabled', 'info');
      return isMuted;
    },
    onToggleHotkeys: () => {
      if (!window.gameLoop) return true;
      const next = !window.gameLoop.areHotkeysEnabled();
      window.gameLoop.setHotkeysEnabled(next);
      audioFX.playClick();
      showToast(next ? '⌨️ Hotkeys: ON [Full]' : '⌨️ Simple Keyboard Mode [Movement & Space only]', 'info');
      return next;
    },
    onQuit: () => {
      audioFX.playClick();
      window.location.href = 'index.html';
    },
    isOtherModalOpen: () => {
      const settingsEl = document.getElementById('settings-modal');
      const profileEl = document.getElementById('profile-modal');
      const feedbackEl = document.getElementById('feedback-modal');
      const guideEl = document.getElementById('guide-modal');
      return (
        (activityModal && activityModal.classList.contains('active')) ||
        (victoryModal && victoryModal.classList.contains('active')) ||
        (restartConfirmModal && restartConfirmModal.classList.contains('active')) ||
        (inspectModal && inspectModal.classList.contains('active')) ||
        (pedestalModal && pedestalModal.classList.contains('active')) ||
        (settingsEl && settingsEl.classList.contains('active')) ||
        (profileEl && profileEl.classList.contains('active')) ||
        (feedbackEl && feedbackEl.classList.contains('active')) ||
        (guideEl && guideEl.classList.contains('active'))
      );
    },
  });

  function buildPauseStats() {
    return {
      title: currentLevel.title || 'Labyrinth',
      timeStr: formatTime(window.gameLoop ? window.gameLoop.elapsedTime : 0),
      steps: window.gameLoop?.player?.stepsTaken || 0,
      keysHeld: window.gameLoop?.player?.inventory?.length || 0,
    };
  }

  function openPauseMenu() {
    if (window.gameLoop && window.gameLoop.isRunning) window.gameLoop.stop();
    if (window.gameLoop) gameMenu.setGameLoop(window.gameLoop);
    setViewObscured(true, 'pause_menu');
    gameMenu.pause(buildPauseStats());
    gameMenu.updateSoundButtonLabel(audioFX.isMuted());
    if (window.gameLoop?.renderer) {
      gameMenu.updatePerspectiveButtonLabel(window.gameLoop.renderer.perspective);
    }
  }

  function promptQuitConfirmation() {
    const hasProgress = window.gameLoop && (
      (window.gameLoop.player?.stepsTaken || 0) > 0 ||
      (window.gameLoop.player?.inventory?.length || 0) > 0
    );
    if (!hasProgress) {
      window.location.href = 'index.html';
      return;
    }
    if (window.gameLoop.isRunning) window.gameLoop.stop();
    setViewObscured(true, 'pause_menu');
    gameMenu.promptQuit(buildPauseStats());
    gameMenu.updateSoundButtonLabel(audioFX.isMuted());
    if (window.gameLoop?.renderer) {
      gameMenu.updatePerspectiveButtonLabel(window.gameLoop.renderer.perspective);
    }
  }

  const hudBtnHub = document.getElementById('hud-btn-hub');
  if (hudBtnHub) {
    hudBtnHub.addEventListener('click', (e) => {
      if (window.gameLoop && ((window.gameLoop.player?.stepsTaken || 0) > 0 || (window.gameLoop.player?.inventory?.length || 0) > 0)) {
        e.preventDefault();
        audioFX.playModalOpen();
        promptQuitConfirmation();
      }
    });
  }

  const hudBtnCodex = document.getElementById('hud-btn-codex');
  const hudBtnSettings = document.getElementById('hud-btn-settings');
  const hudBtnProfile = document.getElementById('hud-btn-profile');
  const hudProfileAvatar = document.getElementById('hud-profile-avatar');
  const hudProfileName = document.getElementById('hud-profile-name');

  const updateHudProfile = (profile) => {
    const p = profile || StorageManager.getPlayerProfile();
    if (hudProfileAvatar) hudProfileAvatar.textContent = p.rankIcon || '🧭';
    if (hudProfileName) hudProfileName.textContent = p.name || 'Explorer';
  };
  updateHudProfile();
  window.addEventListener('player-profile:updated', (e) => updateHudProfile(e.detail));

  hudBtnCodex?.addEventListener('click', () => {
    audioFX.playModalOpen();
    setViewObscured(true, 'codex_modal');
    getArchitectCodexModal().open();
  });
  hudBtnSettings?.addEventListener('click', () => {
    audioFX.playModalOpen();
    setViewObscured(true, 'settings_modal');
    getSettingsModal().open();
  });
  hudBtnProfile?.addEventListener('click', () => {
    audioFX.playModalOpen();
    setViewObscured(true, 'profile_modal');
    getProfileModal().open();
  });
  btnOpenMenu?.addEventListener('click', () => {
    audioFX.playModalOpen();
    openPauseMenu();
  });
  btnPauseClose?.addEventListener('click', () => gameMenu.resume());

  document.getElementById('btn-rotate-left')?.addEventListener('click', () => {
    audioFX.playClick();
    getGameLoop()?.rotateLeft();
  });
  document.getElementById('btn-rotate-right')?.addEventListener('click', () => {
    audioFX.playClick();
    getGameLoop()?.rotateRight();
  });
  btnFreePan?.addEventListener('click', () => {
    audioFX.playClick();
    getGameLoop()?.toggleFreePan();
  });
  btnRestart?.addEventListener('click', () => {
    audioFX.playClick();
    promptRestartConfirmation();
  });
  btnReplay?.addEventListener('click', () => {
    audioFX.playClick();
    stopVictoryConfetti();
    onResetRenderedKeys?.();
    const vDrawer = document.getElementById('victory-more-drawer');
    const vMore = document.getElementById('btn-vic-more');
    if (vDrawer) vDrawer.style.display = 'none';
    if (vMore) {
      vMore.classList.remove('active');
      vMore.innerHTML = '<span>More</span> <span id="vic-more-chevron">▾</span>';
    }
    victoryModal.classList.remove('active');
    setViewObscured(false, 'victory_modal');
    getGameLoop()?.restartLevel();
  });
  btnDownloadLog?.addEventListener('click', () => {
    const fn = getGameLoop()?.downloadDebugLog();
    showToast(`📥 Saved debug log ${fn || ''} to Downloads!`, 'success');
  });
  document.getElementById('btn-vic-watch-replay')?.addEventListener('click', () => {
    audioFX.playClick();
    if (window.gameLoop) {
      const replay = window.gameLoop.getReplayPayload();
      sessionStorage.setItem('casual_maze_last_replay', JSON.stringify(replay));
      window.open('test.html?mode=replay&source=last_run&autoplay=1', '_blank');
    }
  });
  document.getElementById('btn-vic-report-issue')?.addEventListener('click', reportDiagnosticIssue);

  const btnVicMore = document.getElementById('btn-vic-more');
  const victoryMoreDrawer = document.getElementById('victory-more-drawer');
  btnVicMore?.addEventListener('click', () => {
    audioFX.playClick();
    if (!victoryMoreDrawer) return;
    const isHidden = victoryMoreDrawer.style.display === 'none';
    victoryMoreDrawer.style.display = isHidden ? 'block' : 'none';
    btnVicMore.classList.toggle('active', isHidden);
    btnVicMore.innerHTML = isHidden
      ? '<span>Less</span> <span id="vic-more-chevron">▴</span>'
      : '<span>More</span> <span id="vic-more-chevron">▾</span>';
  });

  document.getElementById('btn-vic-quick-retry')?.addEventListener('click', () => btnReplay?.click());
  document.getElementById('btn-vic-quick-watch')?.addEventListener('click', () => document.getElementById('btn-vic-watch-replay')?.click());
  document.getElementById('btn-vic-quick-report')?.addEventListener('click', () => document.getElementById('btn-vic-report-issue')?.click());
  document.getElementById('btn-hud-save-progress')?.addEventListener('click', handleSaveGameProgress);
  document.getElementById('btn-save-progress')?.addEventListener('click', handleSaveGameProgress);

  return { gameMenu, openPauseMenu, promptQuitConfirmation, handleSaveGameProgress };
}
