/**
 * Hub & Level Select Page Controller
 * Extracted from index.html (BL-192, ADR-0007).
 */

import { StorageManager } from '../core/storage.js';
import { CAMPAIGN_LEVELS, ALL_LEVELS } from '../levels/default-levels.js';
import { SECRET_BONUS_LEVELS, isSecretLevelUnlocked } from '../levels/secret-levels.js';
import { audioFX } from '../ui/audio-fx.js';
import { initAppHeader, getSettingsModal } from '../ui/app-header.js';
import { HeroAmbientCanvas } from '../ui/hero-ambient-canvas.js';
import { DynamicMenuController } from '../ui/dynamic-menu-controller.js';

// Mount Universal Global App Header and Footer
initAppHeader({ activeTab: 'hub' });

// Initialize & Run Ambient Hero Gameplay Simulation Backdrop
const heroAmbientCanvas = new HeroAmbientCanvas('hero-ambient-canvas', {
  cellSize: 36,
  moteCount: 30,
  speed: 1.0,
  enableParallax: true,
});
heroAmbientCanvas.start();

// Global Error & Promise Rejection Handlers
window.addEventListener('error', (event) => {
  console.error('[MazeGame:HubGlobalError]', event.error || event.message, {
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
  });
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[MazeGame:HubUnhandledRejection]', event.reason);
});

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function renderAllProgress() {
  // 1. Load Story Progress
  const storyProgress = StorageManager.loadStoryProgress();
  const tutorialProgress = StorageManager.loadTutorialProgress();
  const campaignProgress = StorageManager.loadCampaignProgress();

  // Render Novice Initiation Story Pills
  let noviceCompleted = 0;
  const novicePills = document.querySelectorAll('#story-novice-list .level-pill');
  novicePills.forEach((pill, idx) => {
    const oldStatus = pill.querySelector('.level-status');
    if (oldStatus) oldStatus.remove();
    pill.classList.remove('completed');

    const chNum = idx + 1;
    const tutId = `tutorial_${chNum}`;
    const record = storyProgress?.novice_initiation?.[String(chNum)] ||
                   tutorialProgress[tutId] ||
                   tutorialProgress[String(chNum)];

    if (record && record.completed) {
      noviceCompleted++;
      pill.classList.add('completed');
      const statusSpan = document.createElement('span');
      statusSpan.className = 'level-status';
      statusSpan.textContent = `★ ${record.bestTime ? (record.bestTime / 1000).toFixed(1) + 's' : 'Done'}`;
      pill.appendChild(statusSpan);
    }
  });
  const noviceStatus = document.getElementById('story-novice-status');
  if (noviceStatus) {
    if (noviceCompleted === 6) {
      noviceStatus.style.background = 'rgba(52, 211, 153, 0.2)';
      noviceStatus.style.color = '#34d399';
      noviceStatus.textContent = `🏆 6 / 6 Completed!`;
    } else {
      noviceStatus.textContent = `★ ${noviceCompleted} / 6 Chapters`;
    }
  }

  // Render Guardians Story Pills
  let guardiansCompleted = 0;
  const guardiansPills = document.querySelectorAll('#story-guardians-list .level-pill');
  guardiansPills.forEach((pill, idx) => {
    const oldStatus = pill.querySelector('.level-status');
    if (oldStatus) oldStatus.remove();
    pill.classList.remove('completed');

    const chNum = idx + 1;
    const record = storyProgress?.relics_of_the_guardians?.[String(chNum)];

    if (record && record.completed) {
      guardiansCompleted++;
      pill.classList.add('completed');
      const statusSpan = document.createElement('span');
      statusSpan.className = 'level-status';
      statusSpan.textContent = `★ ${record.bestTime ? (record.bestTime / 1000).toFixed(1) + 's' : 'Done'}`;
      pill.appendChild(statusSpan);
    }
  });
  const guardiansStatus = document.getElementById('story-guardians-status');
  if (guardiansStatus) {
    if (guardiansCompleted === 3) {
      guardiansStatus.style.background = 'rgba(251, 191, 36, 0.2)';
      guardiansStatus.style.color = '#fbbf24';
      guardiansStatus.textContent = `🏆 3 / 3 Completed!`;
    } else {
      guardiansStatus.textContent = `★ ${guardiansCompleted} / 3 Chapters`;
    }
  }

  // Render Citadel Story Pills
  let citadelCompleted = 0;
  const citadelPills = document.querySelectorAll('#story-citadel-list .level-pill');
  citadelPills.forEach(pill => {
    const oldStatus = pill.querySelector('.level-status');
    if (oldStatus) oldStatus.remove();
    pill.classList.remove('completed');

    const levelId = pill.getAttribute('data-id');
    const record = campaignProgress[levelId];
    if (record && record.completed) {
      citadelCompleted++;
      pill.classList.add('completed');
      const statusSpan = document.createElement('span');
      statusSpan.className = 'level-status';
      statusSpan.textContent = `★ ${record.bestTime ? (record.bestTime / 1000).toFixed(1) + 's' : 'Done'}`;
      pill.appendChild(statusSpan);
    }
  });
  const citadelStatus = document.getElementById('story-citadel-status');
  if (citadelStatus) {
    if (citadelCompleted >= 1) {
      citadelStatus.style.background = 'rgba(168, 85, 247, 0.2)';
      citadelStatus.style.color = '#c084fc';
      citadelStatus.textContent = `🏆 Mastered!`;
    } else {
      citadelStatus.textContent = `★ 0 / 1 Mastered`;
    }
  }

  // Render Sunken Vaults Story Pills
  let sunkenVaultsCompleted = 0;
  const sunkenPills = document.querySelectorAll('#story-sunken-vaults-list .level-pill');
  sunkenPills.forEach((pill, idx) => {
    const oldStatus = pill.querySelector('.level-status');
    if (oldStatus) oldStatus.remove();
    pill.classList.remove('completed');

    const chNum = idx + 1;
    const record = storyProgress?.sunken_vaults_of_the_deep?.[String(chNum)];
    if (record && record.completed) {
      sunkenVaultsCompleted++;
      pill.classList.add('completed');
      const statusSpan = document.createElement('span');
      statusSpan.className = 'level-status';
      statusSpan.textContent = `★ ${record.bestTime ? (record.bestTime / 1000).toFixed(1) + 's' : 'Done'}`;
      pill.appendChild(statusSpan);
    }
  });
  const sunkenStatus = document.getElementById('story-sunken-vaults-status');
  if (sunkenStatus) {
    if (sunkenVaultsCompleted === 3) {
      sunkenStatus.style.background = 'rgba(56, 189, 248, 0.2)';
      sunkenStatus.style.color = '#38bdf8';
      sunkenStatus.textContent = '🏆 3 / 3 Mastered!';
    } else {
      sunkenStatus.textContent = `★ ${sunkenVaultsCompleted} / 3 Mastered`;
    }
  }

  // Render Unlockable Secret Bonus Vaults (BL-198)
  const secretListEl = document.getElementById('secret-bonus-vaults-list');
  const secretStatusEl = document.getElementById('secret-vaults-status');
  if (secretListEl) {
    const completedCampaign = Object.values(campaignProgress).filter(r => r && r.completed).length;
    const secretsFound = Object.values(campaignProgress).reduce((sum, r) => sum + Number(r?.bestSecrets || 0), 0);
    let unlockedCount = 0;
    secretListEl.innerHTML = '';
    for (const vault of SECRET_BONUS_LEVELS) {
      const unlocked = isSecretLevelUnlocked(vault, { completedCampaign, secretsFound });
      if (unlocked) unlockedCount++;
      const el = document.createElement(unlocked ? 'a' : 'div');
      el.className = `level-pill${unlocked ? '' : ' locked'}`;
      el.setAttribute('data-secret-id', vault.id);
      if (unlocked) {
        el.href = `maze.html?id=${vault.id}`;
        el.innerHTML = `<span class="level-number">🗝️ Bonus</span><span class="level-name">${vault.title}</span>`;
      } else {
        const c = vault.unlockCondition;
        el.style.opacity = '0.55';
        el.style.cursor = 'not-allowed';
        el.innerHTML = `<span class="level-number">🔒 Locked</span><span class="level-name">${vault.title}</span><span class="level-status">${c.minCampaignCompleted} clears or ${c.minSecrets} secret${c.minSecrets > 1 ? 's' : ''}</span>`;
      }
      secretListEl.appendChild(el);
    }
    if (secretStatusEl) {
      secretStatusEl.textContent = unlockedCount === SECRET_BONUS_LEVELS.length
        ? `🏆 ${unlockedCount} / ${SECRET_BONUS_LEVELS.length} Unlocked!`
        : `🔒 ${unlockedCount} / ${SECRET_BONUS_LEVELS.length} Unlocked`;
    }
  }

  // 2. Load Campaign / Chapter Progress & Medals
  let totalStars = noviceCompleted + guardiansCompleted + sunkenVaultsCompleted + citadelCompleted;

  const updateChapterCounter = (zoneListId, counterElId, maxStars) => {
    const pills = document.querySelectorAll(`${zoneListId} .level-pill`);
    let chapterStars = 0;
    pills.forEach(pill => {
      const oldStatus = pill.querySelector('.level-status');
      if (oldStatus) oldStatus.remove();
      pill.classList.remove('completed');

      const levelId = pill.getAttribute('data-id');
      const record = campaignProgress[levelId];
      if (record && record.completed) {
        pill.classList.add('completed');
        chapterStars += 1;
        totalStars += 1;

        let medalIcons = '★';
        if (record.medals?.parSteps) {
          chapterStars += 1;
          totalStars += 1;
          medalIcons += ' 👟';
        }
        if (record.medals?.parTime) {
          chapterStars += 1;
          totalStars += 1;
          medalIcons += ' ⏱️';
        }

        const statusSpan = document.createElement('span');
        statusSpan.className = 'level-status';
        statusSpan.textContent = `${medalIcons} ${record.bestTime ? (record.bestTime / 1000).toFixed(1) + 's' : 'Done'}`;
        pill.appendChild(statusSpan);
      }
    });

    const counterEl = document.getElementById(counterElId);
    if (counterEl) {
      counterEl.textContent = `★ ${chapterStars} / ${maxStars}`;
    }
  };

  const totalCampaignLevels = CAMPAIGN_LEVELS.length;
  const totalChapters = Math.ceil(totalCampaignLevels / 4);
  const totalPlatformLevels = new Set(ALL_LEVELS.map(l => String(l.id))).size;

  for (let ch = 1; ch <= totalChapters; ch++) {
    updateChapterCounter(`#chapter-${ch}-list`, `chapter-${ch}-stars`, 12);
  }

  // Compute Campaign conquest tally and furthest unlocked level
  let totalCompletedCampaign = 0;
  let furthestUnlockedLevel = 1;
  for (let i = 1; i <= totalCampaignLevels; i++) {
    if (campaignProgress[String(i)]?.completed) {
      totalCompletedCampaign++;
      furthestUnlockedLevel = Math.min(totalCampaignLevels, i + 1);
    }
  }

  const heroCampaignBadge = document.getElementById('hero-campaign-badge');
  if (heroCampaignBadge) {
    heroCampaignBadge.textContent = `🏰 ${totalCompletedCampaign} / ${totalCampaignLevels} Levels Conquered`;
  }

  const badgeCampaignCount = document.getElementById('badge-campaign-count');
  if (badgeCampaignCount) {
    badgeCampaignCount.textContent = `${totalChapters} Chapters • ${totalCompletedCampaign} / ${totalCampaignLevels} Levels`;
  }

  const diagDesc = document.querySelector('#story-sunken-vaults-card')?.closest('.hub-container')?.querySelector('a[href="test.html"]')?.closest('.card')?.querySelector('.card-desc');
  if (diagDesc) {
    diagDesc.textContent = `Watch optimal walkthroughs of all ${totalPlatformLevels} levels, replay exported runs, run 150+ test suites in your browser, and inspect diagnostics.`;
  }

  const btnHeroPlay = document.getElementById('btn-hero-play');
  if (btnHeroPlay) {
    if (totalCompletedCampaign > 0) {
      btnHeroPlay.textContent = `▶ Resume Campaign (Level ${furthestUnlockedLevel})`;
    } else {
      btnHeroPlay.textContent = '▶ Play Campaign (Level 1)';
    }
    btnHeroPlay.href = `maze.html?id=${furthestUnlockedLevel}`;
  }

  const heroStarsBadge = document.getElementById('hero-stars-badge');
  if (heroStarsBadge) {
    heroStarsBadge.textContent = `★ ${totalStars} Stars Earned`;
  }
}

// Mode Switcher Tabs
const modeTabs = document.querySelectorAll('.mode-tab');
const storiesContainer = document.getElementById('stories-section-container');
const campaignContainer = document.getElementById('campaign-section-container');
const architectContainer = document.getElementById('architect-section-container');

function switchMode(mode, playSound = true) {
  modeTabs.forEach(tab => {
    tab.classList.toggle('active', tab.dataset.mode === mode);
  });
  if (storiesContainer) storiesContainer.style.display = mode === 'stories' ? 'block' : 'none';
  if (campaignContainer) campaignContainer.style.display = mode === 'campaign' ? 'block' : 'none';
  if (architectContainer) architectContainer.style.display = mode === 'architect' ? 'block' : 'none';
  if (playSound) audioFX.playClick();
}

modeTabs.forEach(tab => {
  tab.addEventListener('click', () => switchMode(tab.dataset.mode));
});

const modeTabsNav = document.getElementById('mode-tabs');
if (modeTabsNav) {
  new DynamicMenuController(modeTabsNav, {
    axis: 'x',
    enablePaging: true,
    enableDragScroll: true,
  });
}

document.getElementById('btn-hero-stories')?.addEventListener('click', () => {
  switchMode('stories');
  storiesContainer?.scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('btn-hero-campaign')?.addEventListener('click', () => {
  switchMode('campaign');
  campaignContainer?.scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('btn-hero-architect')?.addEventListener('click', () => {
  switchMode('architect');
  architectContainer?.scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('btn-hero-settings')?.addEventListener('click', () => {
  audioFX.playClick();
  getSettingsModal().open();
});

// Check initial mode from URL or hash
const urlParams = new URLSearchParams(window.location.search);
const modeParam = urlParams.get('mode') || window.location.hash.replace('#', '');
if (modeParam === 'stories' || modeParam === 'architect' || modeParam === 'campaign') {
  switchMode(modeParam, false);
}

// Initial render
renderAllProgress();


// Save Game Progress
const handleSaveGameProgress = () => {
  const filename = StorageManager.downloadSaveFile();
  showToast(`📥 Saved backup ${filename} to Downloads folder!`, 'success');
};

document.getElementById('btn-hero-save-progress')?.addEventListener('click', handleSaveGameProgress);
document.getElementById('btn-export-save')?.addEventListener('click', handleSaveGameProgress);
document.getElementById('btn-copy-save')?.addEventListener('click', async () => {
  audioFX.playClick();
  try {
    await StorageManager.copySaveProfileToClipboard();
    showToast('Save state JSON copied to clipboard! Ready to paste into GitHub.', 'success');
  } catch (err) {
    showToast('Failed to copy save state: ' + err.message, 'error');
  }
});

// Import Save Progress
const saveFileInput = document.getElementById('save-file-input');
saveFileInput?.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const res = await StorageManager.importSaveFile(file);
    renderAllProgress();
    showToast(`Save restored! (${res.stats.campaignLevels} campaign levels, ${res.stats.tutorialLevels} tutorials, ${res.stats.projects} projects)`, 'success');
  } catch (err) {
    alert(err.message);
  }
  saveFileInput.value = '';
});

// Custom Maze File Upload
window.handleFileUpload = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  processMazeFile(file);
};

const dropzone = document.getElementById('dropzone');
dropzone?.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('dragover');
});
dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
dropzone?.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  if (e.dataTransfer.files.length > 0) {
    processMazeFile(e.dataTransfer.files[0]);
  }
});

function processMazeFile(file) {
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const json = JSON.parse(event.target.result);
      if (!json.dimensions || !json.layers || !json.layers.ground) {
        throw new Error('Missing required schema fields (dimensions, layers.ground)');
      }
      StorageManager.saveCustomMaze(json);
      window.location.href = 'maze.html?mode=custom';
    } catch (err) {
      alert('Invalid maze file format: ' + (err.message || 'Please check the JSON.'));
    }
  };
  reader.readAsText(file);
}

// Attach procedural sound effects to interactive elements
audioFX.attachToInteractiveElements(document);

// Hub readiness signal for tests and integrations
window.__hubReady = true;
