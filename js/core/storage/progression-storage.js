/**
 * Casual Maze Game — Storage Subsystem: progression-storage
 * Extracted from js/core/storage.js (BL-134, ADR-0007).
 */

import { STORAGE_KEYS } from './storage-keys.js';

/**
 * Save custom maze payload to SessionStorage
 * @param {object} mazeData
 */
export function saveCustomMaze(mazeData) {
  try {
    sessionStorage.setItem(STORAGE_KEYS.CUSTOM_MAZE, JSON.stringify(mazeData));
    console.info(`[MazeGame:Storage] Saved custom maze "${mazeData?.title || 'Custom'}" (${mazeData?.id}) to session storage`);
    return true;
  } catch (e) {
    console.error('[MazeGame:Storage] Failed to save custom maze to session storage:', e);
    return false;
  }
}

/**
 * Load custom maze payload from SessionStorage
 * @returns {object|null}
 */
export function loadCustomMaze() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.CUSTOM_MAZE) || sessionStorage.getItem('custom_maze_data');
    if (raw) {
      console.info('[MazeGame:Storage] Loaded custom maze from session storage');
    }
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.error('[MazeGame:Storage] Failed to parse custom maze from session storage:', e);
    return null;
  }
}

/**
 * Save campaign or story level completion
 * @param {string|number} levelId
 * @param {{ time: number, steps: number }} stats
 */
export function saveLevelCompletion(levelId, stats) {
  try {
    const idKey = String(levelId);
    const isTutorial = idKey.startsWith('tutorial_') || idKey.startsWith('tut_') || /^t\d+$/i.test(idKey);
    
    if (isTutorial) {
      const numMatch = idKey.match(/\d+/);
      const chNum = numMatch ? numMatch[0] : '1';
      saveStoryProgress('novice_initiation', chNum, stats);
      return saveTutorialProgress(idKey, stats);
    }

    if (idKey.startsWith('story_guardians_')) {
      const numMatch = idKey.match(/\d+/);
      const chNum = numMatch ? numMatch[0] : '1';
      return saveStoryProgress('relics_of_the_guardians', chNum, stats);
    }


    const progress = loadCampaignProgress();
    const existing = progress[idKey];
    const bestTime = Math.min(stats.time, existing?.bestTime ?? Infinity);
    const bestSteps = Math.min(stats.steps, existing?.bestSteps ?? Infinity);
    const existingMedals = existing?.medals || {};
    const parSteps = !!(stats.earnedParSteps || existingMedals.parSteps);
    const parTime = !!(stats.earnedParTime || existingMedals.parTime);
    const flawless = !!(stats.flawless || existingMedals.flawless);
    const secretSleuth = !!(
      stats.secretSleuth ||
      (stats.totalSecrets > 0 && stats.secretsFound >= stats.totalSecrets) ||
      existingMedals.secretSleuth
    );

    let tier = stats.tier || existingMedals.tier || 'bronze';
    if ((parSteps && parTime) || (secretSleuth && (parSteps || parTime))) {
      tier = 'gold';
    } else if (parSteps || parTime || secretSleuth || flawless) {
      tier = tier === 'gold' ? 'gold' : 'silver';
    }

    const bestSecrets = Math.max(stats.secretsFound || 0, existing?.bestSecrets || 0);
    const bestScore = Math.max(stats.performanceScore || 0, existing?.bestScore || 0);

    progress[idKey] = {
      completed: true,
      bestTime,
      bestSteps,
      bestSecrets,
      bestScore,
      medals: {
        completion: true,
        parSteps,
        parTime,
        flawless,
        secretSleuth,
        tier,
      },
      lastPlayed: Date.now(),
    };

    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progress));
    console.info(`[MazeGame:Storage] Saved completion record for Campaign Level "${idKey}"`, progress[idKey]);
    return true;
  } catch (e) {
    console.error(`[MazeGame:Storage] Failed to save campaign completion for "${levelId}":`, e);
    return false;
  }
}

/**
 * Load campaign progress
 * @returns {Record<string, { completed: boolean, bestTime: number, bestSteps: number }>}
 */
export function loadCampaignProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.error('[StorageManager] Failed to load campaign progress:', e);
    return {};
  }
}

/**
 * Save entire campaign progress map
 * @param {Record<string, object>} progress
 * @returns {boolean}
 */
export function saveCampaignProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progress));
    return true;
  } catch (e) {
    console.error('[StorageManager] Failed to save campaign progress map:', e);
    return false;
  }
}

/**
 * Calculate total earned stars for a list of chapter levels
 * @param {Array<{ id: string|number }>} levels
 * @param {Record<string, object>} [progress]
 * @returns {number}
 */
export function getChapterStars(levels, progress) {
  const prog = progress || loadCampaignProgress();
  let stars = 0;
  if (!Array.isArray(levels)) return stars;
  for (const lvl of levels) {
    const record = prog[String(lvl.id)];
    if (record?.completed) {
      stars += 1;
      if (record.medals?.parSteps) stars += 1;
      if (record.medals?.parTime) stars += 1;
    }
  }
  return stars;
}

/**
 * Save tutorial level completion
 * @param {string|number} levelId
 * @param {{ time: number, steps: number }} stats
 */
export function saveTutorialProgress(levelId, stats) {
  try {
    const progress = loadTutorialProgress();
    const idKey = String(levelId);
    const existing = progress[idKey];

    if (!existing || stats.time < existing.bestTime) {
      progress[idKey] = {
        completed: true,
        bestTime: Math.min(stats.time, existing ? existing.bestTime : Infinity),
        bestSteps: Math.min(stats.steps, existing ? existing.bestSteps : Infinity),
        lastPlayed: Date.now(),
      };
    }

    localStorage.setItem(STORAGE_KEYS.TUTORIAL_PROGRESS, JSON.stringify(progress));
    return true;
  } catch (e) {
    console.error('[StorageManager] Failed to save tutorial progress:', e);
    return false;
  }
}

/**
 * Alias for saveTutorialProgress
 * @param {string|number} levelId
 * @param {{ time: number, steps: number }} stats
 */
export function saveTutorialCompletion(levelId, stats) {
  return saveTutorialProgress(levelId, stats);
}

/**
 * Load tutorial progress
 * @returns {Record<string, { completed: boolean, bestTime: number, bestSteps: number }>}
 */
export function loadTutorialProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TUTORIAL_PROGRESS);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.error('[StorageManager] Failed to load tutorial progress:', e);
    return {};
  }
}

/**
 * Save story chapter completion
 * @param {string} storyId
 * @param {number|string} chapterNum
 * @param {{ time: number, steps: number }} stats
 * @returns {boolean}
 */
export function saveStoryProgress(storyId, chapterNum, stats) {
  try {
    const progress = loadStoryProgress();
    if (!progress[storyId]) {
      progress[storyId] = {};
    }
    const chKey = String(chapterNum);
    const existing = progress[storyId][chKey];

    progress[storyId][chKey] = {
      completed: true,
      bestTime: Math.min(stats.time, existing ? existing.bestTime : Infinity),
      bestSteps: Math.min(stats.steps, existing ? existing.bestSteps : Infinity),
      lastPlayed: Date.now(),
    };

    localStorage.setItem(STORAGE_KEYS.STORY_PROGRESS, JSON.stringify(progress));

    // Keep legacy tutorial storage synchronized for novice_initiation
    if (storyId === 'novice_initiation') {
      const tutId = `tutorial_${chKey}`;
      saveTutorialProgress(tutId, stats);
    }

    console.info(`[MazeGame:Storage] Saved story progress for "${storyId}" Chapter ${chKey}`, progress[storyId][chKey]);
    return true;
  } catch (e) {
    console.error('[StorageManager] Failed to save story progress:', e);
    return false;
  }
}

/**
 * Load story progress
 * @returns {Record<string, Record<string, { completed: boolean, bestTime: number, bestSteps: number, lastPlayed?: number }>>}
 */
export function loadStoryProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STORY_PROGRESS);
    const data = raw ? JSON.parse(raw) : {};

    // Seamlessly populate novice_initiation from legacy tutorial progress if absent
    const tutProgress = loadTutorialProgress();
    if (tutProgress && Object.keys(tutProgress).length > 0) {
      if (!data['novice_initiation']) {
        data['novice_initiation'] = {};
      }
      for (const [key, val] of Object.entries(tutProgress)) {
        const match = key.match(/\d+/);
        if (match && val && val.completed) {
          const chNum = match[0];
          if (!data['novice_initiation'][chNum]) {
            data['novice_initiation'][chNum] = { ...val };
          }
        }
      }
    }

    return data;
  } catch (e) {
    console.error('[StorageManager] Failed to load story progress:', e);
    return {};
  }
}

/**
 * Count completed chapters in a story
 * @param {string} storyId
 * @returns {number}
 */
export function getStoryCompletedCount(storyId) {
  const progress = loadStoryProgress();
  const storyData = progress[storyId];
  if (!storyData) return 0;
  return Object.values(storyData).filter(ch => ch && ch.completed).length;
}
