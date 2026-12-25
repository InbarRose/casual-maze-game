/**
 * Casual Maze Game — GameLoop Sub-module: game-presenter
 * Extracted from js/engine/game-loop.js (BL-60, BL-192, ADR-0007).
 */

import { ELEVATION } from '../../core/constants.js';
import { globalEvents } from '../../core/events.js';

/**
 * GamePresenter — Decoupled Presentation Layer Contract (BL-60, ADR-0007)
 * Mediates notifications between GameLoop and UI callback consumers with safe guards.
 */
export class GamePresenter {
  constructor(callbacks = {}) {
    this.callbacks = callbacks || {};
  }

  updateCallbacks(callbacks = {}) {
    this.callbacks = callbacks || {};
  }

  emit(eventName, payload) {
    const fn = this.callbacks?.[eventName];
    if (typeof fn === 'function') {
      fn(payload);
      return true;
    }
    return false;
  }

  notifyStateUpdate(state) { return this.emit('onStateUpdate', state); }
  notifyInteractionAvailable(info) { return this.emit('onInteractionAvailable', info); }
  notifyVictory(stats) { return this.emit('onVictory', stats); }
  notifyJournalUpdate(entry) { return this.emit('onJournalUpdate', entry); }
  notifyActivity(event) { return this.emit('onActivity', event); }
  notifyDisambiguationChanged(state) { return this.emit('onDisambiguationChanged', state); }
}

/**
 * Record a discovered architect note or lore inscription into the level journal (BL-81)
 * @param {object} entry
 * @returns {Array<object>} Current level journal entries
 */
export function recordJournalEntry(loop, entry) {
  if (loop.stateManager) {
    return loop.stateManager.recordJournalEntry(entry, loop.player ? loop.player.stepsTaken : 0);
  }
  if (!loop.levelJournal) {
    loop.levelJournal = [];
  }
  const id = entry.id || `${entry.title || 'Note'}_${entry.text || ''}`;
  const exists = loop.levelJournal.some(e => (e.id && e.id === id) || (e.title === entry.title && e.text === entry.text));
  if (!exists) {
    const journalItem = {
      id,
      title: entry.title || "Architect's Note",
      author: entry.author || 'The Architect',
      text: entry.text || entry.message || '',
      decorType: entry.decorType || 'note',
      response: entry.response || '',
      facing: entry.facing || '',
      discoveredAtSteps: loop.player ? loop.player.stepsTaken : 0,
      discoveredAtTime: loop.elapsedTime || 0,
    };
    loop.levelJournal.push(journalItem);
    globalEvents.emit('journal:entry_added', journalItem);
  }
  return loop.levelJournal;
}

/**
 * Get all journal entries discovered in the current level (BL-81)
 * @returns {Array<object>}
 */
export function getJournalEntries(loop) {
  if (loop.stateManager) {
    return loop.stateManager.getJournalEntries();
  }
  return loop.levelJournal || [];
}

/**
 * Export telemetry / debug log as JSON string
 * @returns {string}
 */
export function getDebugLogJSON(loop) {
  return loop.logger.exportJSON();
}

/**
 * Download debug log file to client
 * @param {string} [customFilename]
 */
export function downloadDebugLog(loop, customFilename) {
  return loop.logger.download(customFilename);
}

/**
 * Export the current session as a structured Replay payload
 * @returns {object}
 */
export function getReplayPayload(loop) {
  return loop.logger.toReplayPayload();
}

/**
 * Download session replay JSON file to client
 * @param {string} [customFilename]
 * @returns {string|undefined}
 */
export function downloadReplay(loop, customFilename) {
  return loop.logger.downloadReplay(customFilename);
}

/**
 * Notify HUD / UI of state changes
 */
export function notifyUI(loop) {
  if (loop.uiCallbacks.onStateUpdate) {
    loop.uiCallbacks.onStateUpdate({
      levelTitle: loop.level.title,
      roomTitle: loop.currentRoom?.title || null,
      roomId: loop.activeRoomId || null,
      rotation: loop.camera ? loop.camera.getDiscreteRotation() : 0,
      compassHeading: loop.camera ? loop.camera.getCompassHeading() : 'N',
      help: loop.level.help || null,
      elevation: loop.player.elevation === ELEVATION.OVERHEAD ? 'Bridge (Elevation 1)' : 'Ground Floor',
      inventory: [...loop.player.inventory],
      allInventory: [...loop.player.inventory],
      keys: loop.entities.filter(e => e.type === 'key' && loop.player.inventory.includes(e.id)),
      journalFolios: loop.player ? (loop.player.getJournalFolios ? loop.player.getJournalFolios() : (loop.player.journalFolios || [])) : [],
      score: loop.player.score || 0,
      activeCheckpoint: loop.activeCheckpoint ? loop.activeCheckpoint.name : null,
      carriedItems: [...(loop.player.carriedItems || [])],
      carriedRiddleItem: loop.player.carriedRiddleItem ? {
        id: loop.player.carriedRiddleItem.id,
        name: loop.player.carriedRiddleItem.name,
        symbol: loop.player.carriedRiddleItem.symbol,
        itemType: loop.player.carriedRiddleItem.itemType,
        color: loop.player.carriedRiddleItem.color,
      } : null,
      steps: loop.player.stepsTaken,
      time: loop.elapsedTime,
      cameraMode: loop.camera.mode,
    });
  }
}

/**
 * Render frame
 */
export function render(loop, dt) {
  loop.renderer.render(
    loop.level,
    loop.player,
    loop.entities,
    loop.camera,
    loop.fog,
    dt,
    loop.clickTarget,
    loop.revealedSecrets
  );

  if (loop.minimap) {
    loop.minimap.render(loop.level, loop.player, loop.fog, dt, loop.revealedSecrets);
  }
}
