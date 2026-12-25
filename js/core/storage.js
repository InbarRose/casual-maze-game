/**
 * Casual Maze Game — StorageManager Facade
 * Delegates to cohesive single-responsibility storage modules (BL-134, ADR-0007).
 */

import {
  saveCustomMaze,
  loadCustomMaze,
  saveLevelCompletion,
  loadCampaignProgress,
  saveCampaignProgress,
  getChapterStars,
  saveTutorialProgress,
  saveTutorialCompletion,
  loadTutorialProgress,
  saveStoryProgress,
  loadStoryProgress,
  getStoryCompletedCount,
} from './storage/progression-storage.js';

import {
  saveEditorDraft,
  loadEditorDraft,
  clearEditorDraft,
  saveProject,
  getSavedProjectsMap,
  listProjects,
  loadProject,
  deleteProject,
  saveSettings,
  loadSettings,
  getSetting,
  setSetting,
} from './storage/editor-and-settings-storage.js';

import {
  loadArchitectCodex,
  saveArchitectFolio,
  hasArchitectFolio,
  getArchitectFolios,
  getCodexStats,
  getPlayerProfile,
  getPlayerOutfit,
  setPlayerOutfit,
  getPlayerCustomization,
  setPlayerCustomization,
  setPlayerName,
} from './storage/codex-and-profile-storage.js';

import {
  exportSaveProfile,
  createEmergencySnapshot,
  getEmergencySnapshot,
  rollbackEmergencySnapshot,
  exportFullBackup,
  importSaveProfile,
  importFullBackup,
  downloadFullBackupFile,
  downloadSaveFile,
  importSaveFile,
  copySaveProfileToClipboard,
  migrateSaveData,
  exportDiagnosticBugBundle,
  resetAllProgress,
  EMERGENCY_SNAPSHOT_KEY,
} from './storage/backup-and-migration.js';

export class StorageManager {
  static EMERGENCY_SNAPSHOT_KEY = EMERGENCY_SNAPSHOT_KEY;
  static saveCustomMaze(mazeData) { return saveCustomMaze(mazeData); }
  static loadCustomMaze() { return loadCustomMaze(); }
  static saveLevelCompletion(levelId, stats) { return saveLevelCompletion(levelId, stats); }
  static loadCampaignProgress() { return loadCampaignProgress(); }
  static saveCampaignProgress(progress) { return saveCampaignProgress(progress); }
  static getChapterStars(levels, progress) { return getChapterStars(levels, progress); }
  static saveTutorialProgress(levelId, stats) { return saveTutorialProgress(levelId, stats); }
  static saveTutorialCompletion(levelId, stats) { return saveTutorialCompletion(levelId, stats); }
  static loadTutorialProgress() { return loadTutorialProgress(); }
  static saveStoryProgress(storyId, chapterNum, stats) { return saveStoryProgress(storyId, chapterNum, stats); }
  static loadStoryProgress() { return loadStoryProgress(); }
  static getStoryCompletedCount(storyId) { return getStoryCompletedCount(storyId); }
  static saveEditorDraft(mazeData) { return saveEditorDraft(mazeData); }
  static loadEditorDraft() { return loadEditorDraft(); }
  static clearEditorDraft() { return clearEditorDraft(); }
  static saveProject(mazeData) { return saveProject(mazeData); }
  static getSavedProjectsMap() { return getSavedProjectsMap(); }
  static listProjects() { return listProjects(); }
  static loadProject(id) { return loadProject(id); }
  static deleteProject(id) { return deleteProject(id); }
  static saveSettings(settings) { return saveSettings(settings); }
  static loadSettings() { return loadSettings(); }
  static getSetting(key, defaultValue = null) { return getSetting(key, defaultValue); }
  static setSetting(key, value) { return setSetting(key, value); }
  static loadArchitectCodex() { return loadArchitectCodex(); }
  static saveArchitectFolio(folio) { return saveArchitectFolio(folio); }
  static hasArchitectFolio(id) { return hasArchitectFolio(id); }
  static getArchitectFolios() { return getArchitectFolios(); }
  static getCodexStats() { return getCodexStats(); }
  static exportSaveProfile() { return exportSaveProfile(); }
  static createEmergencySnapshot(reason = 'pre_restore') { return createEmergencySnapshot(reason); }
  static getEmergencySnapshot() { return getEmergencySnapshot(); }
  static rollbackEmergencySnapshot() { return rollbackEmergencySnapshot(); }
  static exportFullBackup() { return exportFullBackup(); }
  static importSaveProfile(rawSaveData) { return importSaveProfile(rawSaveData); }
  static importFullBackup(rawSaveData) { return importFullBackup(rawSaveData); }
  static downloadFullBackupFile(customFilename) { return downloadFullBackupFile(customFilename); }
  static downloadSaveFile(customFilename) { return downloadSaveFile(customFilename); }
  static importSaveFile(file) { return importSaveFile(file); }
  static copySaveProfileToClipboard() { return copySaveProfileToClipboard(); }
  static migrateSaveData() { return migrateSaveData(); }
  static exportDiagnosticBugBundle(context = {}) { return exportDiagnosticBugBundle(context); }
  static getPlayerProfile() { return getPlayerProfile(); }
  static getPlayerOutfit() { return getPlayerOutfit(); }
  static setPlayerOutfit(outfitId) { return setPlayerOutfit(outfitId); }
  static getPlayerCustomization() { return getPlayerCustomization(); }
  static setPlayerCustomization(customization) { return setPlayerCustomization(customization); }
  static setPlayerName(name) { return setPlayerName(name); }
  static resetAllProgress() { return resetAllProgress(); }
}
