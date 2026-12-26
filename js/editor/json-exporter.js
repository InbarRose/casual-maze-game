/**
 * Level Editor JSON Exporter & Importer
 */

import { LevelLoader } from '../levels/level-loader.js';
import {
  createLevelBundle,
  parseLevelBundle,
  exportBundleToFile as _exportBundleToFile,
} from './bundle-codec.js';

export class JsonExporter {
  /**
   * Export level to a downloadable .json file
   * @param {object} levelData
   */
  static exportToFile(levelData) {
    const normalized = LevelLoader.normalizeLevel(levelData);
    const jsonStr = JSON.stringify(normalized, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const filename = `${normalized.id || 'custom_maze'}_v${normalized.version || 1}.json`;
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return filename;
  }

  /**
   * Export level (single-room or multi-room) as a .cmg.json universal bundle (BL-144)
   * @param {object} levelData
   * @param {object} [meta]
   * @returns {string}
   */
  static exportBundleToFile(levelData, meta = {}) {
    return _exportBundleToFile(levelData, meta);
  }

  /**
   * Build a serializable .cmg.json bundle object with checksum
   * @param {object} levelData
   * @param {object} [meta]
   * @returns {object}
   */
  static createBundle(levelData, meta = {}) {
    return createLevelBundle(levelData, meta);
  }

  /**
   * Copy canonical JSON to clipboard
   * @param {object} levelData
   * @returns {Promise<boolean>}
   */
  static async copyToClipboard(levelData) {
    try {
      const normalized = LevelLoader.normalizeLevel(levelData);
      const jsonStr = JSON.stringify(normalized, null, 2);
      await navigator.clipboard.writeText(jsonStr);
      return true;
    } catch (err) {
      console.error('[JsonExporter] Clipboard write failed:', err);
      return false;
    }
  }

  /**
   * Import level or .cmg.json bundle data from a File object (returns normalized level)
   * @param {File} file
   * @returns {Promise<object>}
   */
  static async importFromFile(file) {
    const { level } = await this.importBundleFromFile(file);
    return level;
  }

  /**
   * Import level or .cmg.json bundle data from a File object with bundle metadata
   * @param {File} file
   * @returns {Promise<{ level: object, isBundle: boolean, bundleMeta: object|null }>}
   */
  static importBundleFromFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        return reject(new Error('No file provided'));
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          resolve(parseLevelBundle(e.target.result));
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  /**
   * Import level or .cmg.json bundle data from text string (returns normalized level)
   * @param {string} text
   * @returns {object}
   */
  static importFromText(text) {
    return parseLevelBundle(text).level;
  }

  /**
   * Import level or .cmg.json bundle data from text string with bundle metadata
   * @param {string} text
   * @returns {{ level: object, isBundle: boolean, bundleMeta: object|null }}
   */
  static importBundleFromText(text) {
    return parseLevelBundle(text);
  }
}
