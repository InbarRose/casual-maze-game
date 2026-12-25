/**
 * Casual Maze Game — Storage Subsystem: backup-and-migration
 * Extracted from js/core/storage.js (BL-134, ADR-0007).
 */

import { STORAGE_KEYS } from './storage-keys.js';
import { ENGINE_VERSION, SAVE_PROFILE_SCHEMA_VERSION } from '../version.js';
import { loadCampaignProgress, loadStoryProgress, loadTutorialProgress, saveCampaignProgress } from './progression-storage.js';
import { getPlayerProfile, loadArchitectCodex, setPlayerName } from './codex-and-profile-storage.js';
import { getSavedProjectsMap, loadSettings, saveSettings } from './editor-and-settings-storage.js';

/**
 * Export all game progress, tutorial completions, saved editor projects, and settings (BL-76)
 * @returns {object} Full save profile object with rich metadata
 */
export function exportSaveProfile() {
  const campaign = loadCampaignProgress();
  const tutorial = loadTutorialProgress();
  const stories = loadStoryProgress();
  const profile = getPlayerProfile();
  const projects = getSavedProjectsMap();
  const settings = loadSettings();

  // Calculate summary statistics
  let totalStars = 0;
  let completedLevels = 0;
  for (const rec of Object.values(campaign)) {
    if (rec?.completed) {
      completedLevels++;
      const m = rec.medals || {};
      totalStars += (m.completion ? 1 : 0) + (m.parSteps ? 1 : 0) + (m.parTime ? 1 : 0) + (m.secretSleuth ? 1 : 0) + (m.flawless ? 1 : 0);
    }
  }

  return {
    schemaVersion: SAVE_PROFILE_SCHEMA_VERSION || '1.1.0',
    game: 'casual-maze-game',
    exportedAt: new Date().toISOString(),
    metadata: {
      engineVersion: ENGINE_VERSION,
      timestamp: Date.now(),
      exportedDateFormatted: new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      playerName: profile?.name || 'Explorer',
      prestigeRank: profile?.rank || 'Initiate',
      totalStars,
      completedLevels,
      totalProjects: Object.keys(projects).length,
    },
    profile,
    architectCodex: loadArchitectCodex(),
    progress: {
      campaign,
      tutorial,
      stories,
    },
    projects,
    settings,
  };
}

export const EMERGENCY_SNAPSHOT_KEY = 'casual_maze_emergency_snapshot';

/**
 * Create an emergency rollback snapshot of current data before destructive actions (BL-76)
 * @param {string} [reason='pre_restore']
 * @returns {boolean}
 */
export function createEmergencySnapshot(reason = 'pre_restore') {
  try {
    if (typeof localStorage === 'undefined') return false;
    const snapshot = {
      reason,
      timestamp: Date.now(),
      createdAt: new Date().toISOString(),
      backup: {
        campaign: loadCampaignProgress(),
        tutorial: loadTutorialProgress(),
        stories: loadStoryProgress(),
        codex: loadArchitectCodex(),
        projects: getSavedProjectsMap(),
        settings: loadSettings(),
        profile: getPlayerProfile(),
      },
    };
    localStorage.setItem(EMERGENCY_SNAPSHOT_KEY, JSON.stringify(snapshot));
    console.info(`[MazeGame:Storage] Created emergency snapshot (${reason})`);
    return true;
  } catch (e) {
    console.warn('[MazeGame:Storage] Failed to create emergency snapshot:', e);
    return false;
  }
}

/**
 * Check if an emergency rollback snapshot exists (BL-76)
 * @returns {object|null}
 */
export function getEmergencySnapshot() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(EMERGENCY_SNAPSHOT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Rollback to the emergency snapshot (BL-76)
 * @returns {{ success: boolean, stats: object }}
 */
export function rollbackEmergencySnapshot() {
  const snapshot = getEmergencySnapshot();
  if (!snapshot || !snapshot.backup) {
    throw new Error('No emergency snapshot available to rollback.');
  }
  const result = importSaveProfile(snapshot.backup);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(EMERGENCY_SNAPSHOT_KEY);
    }
  } catch {}
  return result;
}

/**
 * Alias for exportSaveProfile adhering to backup domain terminology
 * @returns {object}
 */
export function exportFullBackup() {
  return exportSaveProfile();
}

/**
 * Import and restore a save profile into local storage (BL-76)
 * @param {object|string} rawSaveData
 * @returns {{ success: boolean, stats: { campaignLevels: number, tutorialLevels: number, storyChapters: number, projects: number } }}
 */
export function importSaveProfile(rawSaveData) {
  try {
    let data = rawSaveData;
    if (typeof data === 'string') {
      data = JSON.parse(data);
    }

    if (!data || typeof data !== 'object') {
      throw new Error('Invalid save file format. Expected a JSON object.');
    }

    // Auto-create snapshot before modifying state
    createEmergencySnapshot('pre_restore');

    // Restore Campaign Progress
    const campaign = data.progress?.campaign || data.campaign || {};
    if (typeof campaign === 'object') {
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(campaign));
    }

    // Restore Tutorial Progress
    const tutorial = data.progress?.tutorial || data.tutorial || {};
    if (typeof tutorial === 'object') {
      localStorage.setItem(STORAGE_KEYS.TUTORIAL_PROGRESS, JSON.stringify(tutorial));
    }

    // Restore Stories Progress
    const stories = data.progress?.stories || data.stories || {};
    if (typeof stories === 'object') {
      localStorage.setItem(STORAGE_KEYS.STORY_PROGRESS, JSON.stringify(stories));
    }

    // Restore Projects
    const projects = data.projects || {};
    if (typeof projects === 'object') {
      localStorage.setItem(STORAGE_KEYS.SAVED_PROJECTS, JSON.stringify(projects));
    }

    // Restore Settings
    const settings = data.settings || {};
    if (typeof settings === 'object') {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    }

    // Restore Architect Codex (BL-176)
    const codex = data.architectCodex || data.progress?.architectCodex || data.codex || {};
    if (typeof codex === 'object') {
      localStorage.setItem(STORAGE_KEYS.ARCHITECT_CODEX, JSON.stringify(codex));
    }

    // Restore Player Identity (Codename)
    const playerProfile = data.profile || data.playerProfile;
    if (playerProfile && typeof playerProfile === 'object' && playerProfile.name) {
      setPlayerName(playerProfile.name);
    }

    const campaignCount = Object.keys(campaign).length;
    const tutorialCount = Object.keys(tutorial).length;
    let storyCount = 0;
    for (const s of Object.values(stories)) {
      if (s && typeof s === 'object') {
        storyCount += Object.keys(s).length;
      }
    }
    const projectCount = Object.keys(projects).length;

    return {
      success: true,
      stats: {
        campaignLevels: campaignCount,
        tutorialLevels: tutorialCount,
        storyChapters: storyCount,
        projects: projectCount,
      },
    };
  } catch (e) {
    console.error('[StorageManager] Failed to import save profile:', e);
    throw new Error(`Failed to import save data: ${e.message}`);
  }
}

/**
 * Alias for importSaveProfile adhering to backup domain terminology
 * @param {object|string} rawSaveData
 * @returns {{ success: boolean, stats: object }}
 */
export function importFullBackup(rawSaveData) {
  return importSaveProfile(rawSaveData);
}

/**
 * Alias for downloadSaveFile adhering to backup domain terminology
 * @param {string} [customFilename]
 * @returns {string}
 */
export function downloadFullBackupFile(customFilename) {
  return downloadSaveFile(customFilename);
}

/**
 * Trigger browser file download of the current save state
 * @param {string} [customFilename]
 * @returns {string} Download filename
 */
export function downloadSaveFile(customFilename) {
  const profile = exportSaveProfile();
  const jsonString = JSON.stringify(profile, null, 2);
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = customFilename || `casual_maze_save_${dateStr}.json`;

  if (typeof document !== 'undefined') {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return filename;
}

/**
 * Load and parse a save profile file from a browser File instance
 * @param {File} file
 * @returns {Promise<{ success: boolean, stats: object }>}
 */
export function importSaveFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error('No file provided'));
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const result = importSaveProfile(e.target.result);
        resolve(result);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read save file'));
    reader.readAsText(file);
  });
}

/**
 * Copy the full save state JSON to clipboard
 * @returns {Promise<string>}
 */
export async function copySaveProfileToClipboard() {
  const profile = exportSaveProfile();
  const jsonString = JSON.stringify(profile, null, 2);
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(jsonString);
    return jsonString;
  }
  throw new Error('Clipboard API unavailable');
}

/**
 * Migrate legacy storage keys and data structures to latest schema
 * @returns {{ migrated: boolean, version: string, details: string[] }}
 */
export function migrateSaveData() {
  const details = [];
  let migrated = false;

  try {
    // 1. Migrate legacy campaign progress missing modern medal or secrets schema
    const campaign = loadCampaignProgress();
    let campaignUpdated = false;
    for (const [id, record] of Object.entries(campaign)) {
      if (record && typeof record === 'object') {
        if (!record.medals) {
          record.medals = {
            completion: !!record.completed,
            parSteps: !!record.parSteps,
            parTime: !!record.parTime,
            flawless: false,
            secretSleuth: false,
            tier: record.tier || 'bronze',
          };
          campaignUpdated = true;
        }
        if (record.bestSecrets === undefined) {
          record.bestSecrets = 0;
          campaignUpdated = true;
        }
        if (record.bestScore === undefined) {
          record.bestScore = 0;
          campaignUpdated = true;
        }
      }
    }
    if (campaignUpdated) {
      saveCampaignProgress(campaign);
      details.push('Normalized campaign level records with medals, secrets, and scores');
      migrated = true;
    }

    // 2. Migrate legacy sound toggle to settings object
    try {
      const legacyMute = localStorage.getItem('casual_maze_sound_muted');
      if (legacyMute !== null) {
        const settings = loadSettings();
        if (settings.muted === undefined) {
          settings.muted = legacyMute === 'true';
          saveSettings(settings);
          details.push('Migrated legacy sound mute state to settings object');
          migrated = true;
        }
      }
    } catch (_) {}

    // 3. Set version stamp
    try {
      localStorage.setItem(STORAGE_KEYS.VERSION, SAVE_PROFILE_SCHEMA_VERSION);
    } catch (_) {}

    return { migrated, version: SAVE_PROFILE_SCHEMA_VERSION, details };
  } catch (err) {
    console.warn('[MazeGame:Storage] Migration warning:', err);
    return { migrated: false, version: '1.0.0', details: [err.message] };
  }
}

/**
 * Export comprehensive diagnostic bundle for GitHub issue reporting or debugging
 * @param {object} [context={}] Runtime game context (level, player, moves, errors)
 * @returns {{ json: object, markdown: string, githubUrl: string }}
 */
export function exportDiagnosticBugBundle(context = {}) {
  const profile = getPlayerProfile();
  const settings = loadSettings();
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const scr = typeof window !== 'undefined' && window.screen ? window.screen : null;

  const bundle = {
    timestamp: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
    schemaVersion: SAVE_PROFILE_SCHEMA_VERSION,
    client: {
      userAgent: nav?.userAgent || 'Node.js/Headless',
      language: nav?.language || 'en-US',
      platform: nav?.platform || 'Unknown',
      viewport: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'N/A',
      screen: scr ? `${scr.width}x${scr.height}` : 'N/A',
      devicePixelRatio: typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1,
      touchSupport: typeof window !== 'undefined' && ('ontouchstart' in window || (nav && nav.maxTouchPoints > 0)),
    },
    playerProfile: {
      name: profile.name,
      rank: `${profile.rankIcon} ${profile.rankTitle}`,
      totalStars: profile.totalStars,
      conqueredCampaignLevels: profile.campaignLevels,
    },
    settings: {
      theme: settings.theme || 'default',
      masterVolume: settings.masterVolume ?? 1.0,
      muted: !!settings.muted,
      perspective: settings.perspective || '2.5d',
      highContrast: !!settings.highContrast,
      hotkeysEnabled: settings.hotkeysEnabled ?? true,
      keybindingPreset: settings.keybinding_preset || 'wasd_arrows',
      mouseMoveMode: settings.mouse_move_mode || 'click_path',
    },
    activeLevel: {
      id: String(context.activeLevel?.id || context.levelId || context.level?.id || 'unknown'),
      title: context.activeLevel?.title || context.levelTitle || context.level?.title || 'Unknown Labyrinth',
      chapter: context.chapterNumber || context.level?.chapterNumber || null,
      dimensions: context.level?.dimensions ? `${context.level.dimensions.width}x${context.level.dimensions.height}` : null,
    },
    playerState: {
      position: context.player ? { x: context.player.x, y: context.player.y, elevation: context.player.elevation ?? 0 } : null,
      facing: context.player?.facing || null,
      stepsTaken: context.steps ?? context.player?.stepsTaken ?? 0,
      elapsedTimeFormatted: context.elapsedTimeFormatted || null,
      inventory: context.inventory || (context.player?.inventory?.map(i => i.id || i)) || [],
      carriedItems: context.carriedItems || [],
    },
    recentTelemetry: (context.recentActions || context.telemetry || []).slice(-20),
    recentErrors: (context.errors || []).slice(-10),
  };

  const markdown = [
    '### Bug Report Diagnostic Bundle',
    `- **Engine Version**: \`v${bundle.engineVersion}\``,
    `- **Active Level**: ${bundle.activeLevel.title} (\`${bundle.activeLevel.id}\`)`,
    `- **Player Coordinates**: ${bundle.playerState.position ? `(${bundle.playerState.position.x}, ${bundle.playerState.position.y}, Z=${bundle.playerState.position.elevation})` : 'N/A'} | Steps: ${bundle.playerState.stepsTaken}`,
    `- **Client / Platform**: ${bundle.client.userAgent}`,
    `- **Viewport**: ${bundle.client.viewport} (DPR: ${bundle.client.devicePixelRatio}) | Touch: ${bundle.client.touchSupport}`,
    '',
    '<details><summary><b>Full Diagnostic JSON Payload</b></summary>',
    '',
    '```json',
    JSON.stringify(bundle, null, 2),
    '```',
    '</details>',
  ].join('\n');

  const issueTitle = `[Bug] Issue in Level "${bundle.activeLevel.title}" (${bundle.activeLevel.id})`;
  const issueBody = encodeURIComponent(
    `## Bug Description\n<!-- Please describe what happened and what you expected to happen -->\n\n## Reproduction Steps\n1. Play level "${bundle.activeLevel.id}"\n2. \n\n${markdown}`
  );
  const githubUrl = `https://github.com/InbarRose/casual-maze-game/issues/new?title=${encodeURIComponent(issueTitle)}&body=${issueBody}&labels=bug`;

  return {
    json: bundle,
    markdown,
    githubUrl,
    githubIssueUrl: githubUrl,
  };
}

/**
 * Reset all campaign, tutorial, and story progress (Destructive action)
 * @returns {boolean}
 */
export function resetAllProgress() {
  try {
    createEmergencySnapshot('pre_reset');
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.PROGRESS);
      localStorage.removeItem(STORAGE_KEYS.TUTORIAL_PROGRESS);
      localStorage.removeItem(STORAGE_KEYS.STORY_PROGRESS);
      localStorage.removeItem(STORAGE_KEYS.ARCHITECT_CODEX);
    }
    console.info('[MazeGame:Storage] Reset all campaign, tutorial, and story progress.');
    return true;
  } catch (e) {
    console.error('[MazeGame:Storage] Failed to reset progress:', e);
    return false;
  }
}
