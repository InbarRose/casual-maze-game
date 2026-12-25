/**
 * Casual Maze Game — Storage Subsystem: codex-and-profile-storage
 * Extracted from js/core/storage.js (BL-134, ADR-0007).
 */

import { STORAGE_KEYS } from './storage-keys.js';
import { CHARACTER_CUSTOMIZATION, ARCHITECT_NOTEBOOK_ACHIEVEMENTS } from '../constants.js';
import { getSetting, setSetting } from './editor-and-settings-storage.js';
import { loadCampaignProgress, loadStoryProgress, loadTutorialProgress } from './progression-storage.js';

/**
 * Load the persistent Architect Codex containing all collected folios
 * @returns {Record<string, object>} Map of folio ID to folio metadata
 */
export function loadArchitectCodex() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(STORAGE_KEYS.ARCHITECT_CODEX);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.error('[MazeGame:Storage] Failed to parse Architect Codex from localStorage:', e);
    return {};
  }
}

/**
 * Save a newly discovered or collected Architect folio
 * @param {object} folio Folio payload with level & coordinate metadata
 * @returns {boolean} True if successfully saved
 */
export function saveArchitectFolio(folio) {
  if (!folio || !folio.id) return false;
  try {
    if (typeof localStorage === 'undefined') return false;
    const codex = loadArchitectCodex();
    const idKey = String(folio.id);
    const existing = codex[idKey] || {};

    codex[idKey] = {
      id: idKey,
      title: folio.title || "Architect's Field Journal",
      author: folio.author || "The Architect",
      text: folio.text || folio.message || "",
      style: folio.style || "lectern_stone",
      x: Number(folio.x) || 0,
      y: Number(folio.y) || 0,
      z: Number(folio.z ?? folio.elevation ?? 0),
      coordString: folio.coordString || `(${folio.x}, ${folio.y}, ${folio.z ?? 0})`,
      levelId: String(folio.levelId || existing.levelId || ''),
      levelTitle: folio.levelTitle || existing.levelTitle || '',
      chapter: folio.chapter || existing.chapter || 'chapter_1',
      zone: folio.zone || existing.zone || 'zone_1',
      discoveredAtDate: existing.discoveredAtDate || folio.discoveredAtDate || new Date().toISOString(),
      discoveredAtSteps: folio.discoveredAtSteps ?? existing.discoveredAtSteps ?? 0,
    };

    localStorage.setItem(STORAGE_KEYS.ARCHITECT_CODEX, JSON.stringify(codex));
    console.info(`[MazeGame:Storage] Saved Architect Folio "${codex[idKey].title}" at ${codex[idKey].coordString}`);
    return true;
  } catch (e) {
    console.error('[MazeGame:Storage] Failed to save Architect Folio to localStorage:', e);
    return false;
  }
}

/**
 * Check if a specific folio has been discovered
 * @param {string} id Folio ID
 * @returns {boolean}
 */
export function hasArchitectFolio(id) {
  if (!id) return false;
  const codex = loadArchitectCodex();
  return !!codex[String(id)];
}

/**
 * Get all discovered folios as an array
 * @returns {Array<object>}
 */
export function getArchitectFolios() {
  return Object.values(loadArchitectCodex());
}

/**
 * Compute comprehensive Codex statistics and unlocked achievements
 * @returns {{ totalCollected: number, byChapter: Record<string, number>, achievements: Array<object> }}
 */
export function getCodexStats() {
  const codex = loadArchitectCodex();
  const folios = Object.values(codex);
  const totalCollected = folios.length;

  const byChapter = {};
  for (const f of folios) {
    const ch = f.chapter || 'chapter_1';
    byChapter[ch] = (byChapter[ch] || 0) + 1;
  }

  const achievements = (ARCHITECT_NOTEBOOK_ACHIEVEMENTS || []).map((ach) => {
    let current = 0;
    if (ach.chapter) {
      current = byChapter[ach.chapter] || 0;
    } else {
      current = totalCollected;
    }
    return {
      ...ach,
      current,
      unlocked: current >= ach.target,
      progressPercent: Math.min(100, Math.round((current / ach.target) * 100)),
    };
  });

  return {
    totalCollected,
    byChapter,
    achievements,
  };
}

/* =========================================================
 * FULL GAME PROGRESS EXPORT & IMPORT (JSON BACKUP)
 * ========================================================= */

/**
 * Get player profile metadata and computed rank statistics
 * @returns {{ name: string, totalStars: number, campaignLevels: number, storyChapters: number, totalSteps: number, rankTitle: string, rankIcon: string }}
 */
export function getPlayerProfile() {
  const name = getSetting('player_name', 'Explorer');
  const campaign = loadCampaignProgress();
  const tutorial = loadTutorialProgress();
  const stories = loadStoryProgress();

  let totalStars = 0;
  let campaignLevels = 0;
  let totalSteps = 0;

  for (const lvl of Object.values(campaign)) {
    if (lvl && lvl.completed) {
      campaignLevels++;
      totalStars += 1;
      if (lvl.medals?.parSteps) totalStars += 1;
      if (lvl.medals?.parTime) totalStars += 1;
      if (lvl.medals?.flawless) totalStars += 1;
      if (lvl.medals?.secretSleuth) totalStars += 1;
      if (lvl.bestSteps && lvl.bestSteps !== Infinity) {
        totalSteps += lvl.bestSteps;
      }
    }
  }

  let storyChapters = 0;
  for (const s of Object.values(stories)) {
    if (s && typeof s === 'object') {
      for (const ch of Object.values(s)) {
        if (ch && ch.completed) {
          storyChapters++;
          totalStars += 1;
        }
      }
    }
  }

  for (const t of Object.values(tutorial)) {
    if (t && t.completed) {
      totalStars += 1;
    }
  }

  let rankTitle = 'Novice Pathfinder';
  let rankIcon = '🧭';

  if (totalStars >= 50) {
    rankTitle = 'Grand Labyrinth Sovereign';
    rankIcon = '👑';
  } else if (totalStars >= 25) {
    rankTitle = 'Master Architect';
    rankIcon = '🏛️';
  } else if (totalStars >= 12) {
    rankTitle = 'Dungeon Cartographer';
    rankIcon = '📜';
  } else if (totalStars >= 4) {
    rankTitle = 'Labyrinth Scout';
    rankIcon = '🗺️';
  }

  const outfit = getPlayerOutfit();
  const customization = getPlayerCustomization();

  const codex = loadArchitectCodex();
  const totalFolios = Object.keys(codex).length;

  return {
    name,
    outfit,
    customization,
    totalStars,
    campaignLevels,
    storyChapters,
    totalSteps,
    totalFolios,
    rankTitle,
    rankIcon,
  };
}

/**
 * Get player outfit identifier (BL-78)
 * @returns {string}
 */
export function getPlayerOutfit() {
  return getSetting('player_outfit', 'classic');
}

/**
 * Set and persist player outfit identifier (BL-78)
 * @param {string} outfitId
 * @returns {boolean}
 */
export function setPlayerOutfit(outfitId) {
  const valid = ['classic', 'emerald', 'arctic', 'desert', 'obsidian', 'alchemist'];
  const chosen = valid.includes(outfitId) ? outfitId : 'classic';
  return setSetting('player_outfit', chosen);
}

/**
 * Get player visual customization options (BL-95, ADR-0014)
 * @returns {{ gender: string, hairStyle: string, hairColor: string, skinTone: string }}
 */
export function getPlayerCustomization() {
  const defaults = CHARACTER_CUSTOMIZATION?.DEFAULTS || {
    archetype: 'adventurer',
    primaryColor: '#d97706',
    secondaryColor: '#78350f',
    gender: 'male',
    hairStyle: 'short',
    hairColor: 'brunette',
    skinTone: 'fair',
  };
  const saved = getSetting('player_customization', null);
  if (!saved || typeof saved !== 'object') {
    return { ...defaults };
  }
  return {
    archetype: saved.archetype || defaults.archetype,
    primaryColor: saved.primaryColor || defaults.primaryColor,
    secondaryColor: saved.secondaryColor || defaults.secondaryColor,
    gender: saved.gender || defaults.gender,
    hairStyle: saved.hairStyle || defaults.hairStyle,
    hairColor: saved.hairColor || defaults.hairColor,
    skinTone: saved.skinTone || defaults.skinTone,
  };
}

/**
 * Set and persist player visual customization options (BL-95, ADR-0014)
 * @param {object} customization
 * @returns {boolean}
 */
export function setPlayerCustomization(customization) {
  const current = getPlayerCustomization();
  const updated = {
    ...current,
    ...(customization || {}),
  };
  return setSetting('player_customization', updated);
}

/**
 * Set and persist player display name
 * @param {string} name
 */
export function setPlayerName(name) {
  const clean = String(name || 'Explorer').trim().slice(0, 24);
  return setSetting('player_name', clean || 'Explorer');
}
