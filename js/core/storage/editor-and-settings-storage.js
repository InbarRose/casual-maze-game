/**
 * Casual Maze Game — Storage Subsystem: editor-and-settings-storage
 * Extracted from js/core/storage.js (BL-134, ADR-0007).
 */

import { STORAGE_KEYS } from './storage-keys.js';

/**
 * Save editor auto-save level
 * @param {object} mazeData
 */
export function saveEditorDraft(mazeData) {
  try {
    const draft = {
      ...mazeData,
      _lastSaved: Date.now(),
    };
    localStorage.setItem(STORAGE_KEYS.EDITOR_AUTOSAVE, JSON.stringify(draft));
    return true;
  } catch (e) {
    console.error('[StorageManager] Failed to save editor draft:', e);
    return false;
  }
}

/**
 * Load editor draft
 * @returns {object|null}
 */
export function loadEditorDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EDITOR_AUTOSAVE);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.error('[StorageManager] Failed to load editor draft:', e);
    return null;
  }
}

/**
 * Clear editor draft
 */
export function clearEditorDraft() {
  try {
    localStorage.removeItem(STORAGE_KEYS.EDITOR_AUTOSAVE);
  } catch (e) {
    console.error('[StorageManager] Failed to clear editor draft:', e);
  }
}

/**
 * Save a named project to local storage
 * @param {object} mazeData
 * @returns {string} project ID
 */
export function saveProject(mazeData) {
  try {
    const projects = getSavedProjectsMap();
    const id = String(mazeData.id || `project_${Date.now()}`);
    const project = {
      ...mazeData,
      id,
      updatedAt: Date.now(),
    };
    projects[id] = project;
    localStorage.setItem(STORAGE_KEYS.SAVED_PROJECTS, JSON.stringify(projects));
    return id;
  } catch (e) {
    console.error('[StorageManager] Failed to save project:', e);
    return null;
  }
}

/**
 * Internal helper to load raw projects map
 * @returns {Record<string, object>}
 */
export function getSavedProjectsMap() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SAVED_PROJECTS);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.error('[StorageManager] Failed to read saved projects map:', e);
    return {};
  }
}

/**
 * List all saved custom projects sorted by most recently modified
 * @returns {Array<{ id: string, title: string, author: string, dimensions: object, updatedAt: number }>}
 */
export function listProjects() {
  const map = getSavedProjectsMap();
  return Object.values(map)
    .map(p => ({
      id: p.id,
      title: p.title || 'Untitled Labyrinth',
      author: p.author || 'Architect',
      dimensions: p.dimensions || { width: 21, height: 21 },
      updatedAt: p.updatedAt || 0,
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/**
 * Load a specific saved project by ID
 * @param {string} id
 * @returns {object|null}
 */
export function loadProject(id) {
  const map = getSavedProjectsMap();
  return map[id] ? JSON.parse(JSON.stringify(map[id])) : null;
}

/**
 * Delete a saved project by ID
 * @param {string} id
 * @returns {boolean}
 */
export function deleteProject(id) {
  try {
    const map = getSavedProjectsMap();
    if (map[id]) {
      delete map[id];
      localStorage.setItem(STORAGE_KEYS.SAVED_PROJECTS, JSON.stringify(map));
      return true;
    }
    return false;
  } catch (e) {
    console.error('[StorageManager] Failed to delete project:', e);
    return false;
  }
}

/**
 * Save user settings
 * @param {object} settings
 */
export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (e) {
    console.error('[StorageManager] Failed to save settings:', e);
  }
}

/**
 * Load user settings
 * @returns {object}
 */
export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return {};
    const settings = JSON.parse(raw);
    if (settings && 'viewport_zoom' in settings) {
      delete settings.viewport_zoom;
      try {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
      } catch (_) {}
    }
    return settings;
  } catch (e) {
    return {};
  }
}

/**
 * Get a specific setting value
 * @param {string} key
 * @param {*} [defaultValue=null]
 * @returns {*}
 */
export function getSetting(key, defaultValue = null) {
  if (key === 'viewport_zoom') return 1.0;
  const settings = loadSettings();
  return settings[key] !== undefined ? settings[key] : defaultValue;
}

/**
 * Set a specific setting value and persist
 * @param {string} key
 * @param {*} value
 * @returns {*}
 */
export function setSetting(key, value) {
  if (key === 'viewport_zoom') return value; // Zoom is in-memory only and never persisted (BL-122)
  const settings = loadSettings();
  settings[key] = value;
  saveSettings(settings);
  return value;
}

/* =========================================================
 * THE ARCHITECT'S CODEX & COLLECTIBLE FOLIOS (BL-176, ADR-0050)
 * ========================================================= */
