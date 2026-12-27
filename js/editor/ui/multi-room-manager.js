/**
 * Multi-Room Story Authoring Manager — BL-49, GAP-01, ADR-0066
 * Pure canonical helpers + lightweight sidebar UI bindings enabling
 * interconnected multi-room levels compatible with LevelLoader & GameLoop.
 */

import { TILES } from '../../core/constants.js';
import { DIAGNOSTIC_CODES, DiagnosticError } from '../../core/diagnostics.js';
import { LevelLoader } from '../../levels/level-loader.js';

function deepClone(val) {
  return JSON.parse(JSON.stringify(val));
}

function buildEmptyRoom(id, title, width = 13, height = 13, theme = 'dungeon') {
  const ground = LevelLoader.normalizeGrid([], width, height, TILES.FLOOR);
  const overhead = LevelLoader.normalizeGrid([], width, height, 0);
  return {
    id,
    title,
    theme,
    backgroundArt: null,
    dimensions: { width, height },
    spawn: { x: 1, y: 1, elevation: 0, style: 'stairs_down' },
    exits: [{
      id: `exit_${id}`,
      x: width - 2,
      y: height - 2,
      elevation: 0,
      style: 'portal',
    }],
    layers: { ground, overhead },
    entities: [],
  };
}

export class MultiRoomManager {
  static normalizeRoomId(raw) {
    const slug = String(raw ?? '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return slug || 'room';
  }

  static isMultiRoom(level) {
    return Boolean(level?.rooms && Object.keys(level.rooms).length > 0);
  }

  /**
   * Ensure the level has a canonical `rooms` map and `initialRoom`.
   * Single-room levels are promoted cleanly into `{ main: ... }`.
   * @param {object} level
   * @returns {string} active initialRoom id
   */
  static ensureRooms(level) {
    if (!level.rooms || typeof level.rooms !== 'object' || Object.keys(level.rooms).length === 0) {
      const exits = Array.isArray(level.exits) && level.exits.length > 0
        ? deepClone(level.exits)
        : (level.exit ? [deepClone(level.exit)] : []);
      level.rooms = {
        main: {
          id: 'main',
          title: level.title || 'Main Chamber',
          theme: level.config?.theme || 'dungeon',
          backgroundArt: level.backgroundArt || null,
          dimensions: deepClone(level.dimensions || { width: 15, height: 15 }),
          spawn: deepClone(level.spawn || { x: 1, y: 1, elevation: 0, style: 'stairs_down' }),
          exits,
          layers: deepClone(level.layers || { ground: [], overhead: [] }),
          entities: deepClone(level.entities || []),
        },
      };
      level.initialRoom = 'main';
    } else if (!level.initialRoom || !level.rooms[level.initialRoom]) {
      level.initialRoom = Object.keys(level.rooms)[0];
    }
    return level.initialRoom;
  }

  /**
   * Snapshot top-level editor working state back into `level.rooms[roomId]`.
   */
  static snapshotActiveRoom(level, roomId) {
    if (!this.isMultiRoom(level)) return;
    const targetId = roomId && level.rooms[roomId] ? roomId : level.initialRoom;
    if (!targetId || !level.rooms[targetId]) return;

    const existing = level.rooms[targetId];
    const exits = Array.isArray(level.exits) && level.exits.length > 0
      ? deepClone(level.exits)
      : (level.exit ? [deepClone(level.exit)] : []);

    level.rooms[targetId] = {
      ...existing,
      id: targetId,
      theme: level.config?.theme || existing.theme || 'dungeon',
      dimensions: deepClone(level.dimensions),
      spawn: deepClone(level.spawn),
      exits,
      layers: deepClone(level.layers),
      entities: deepClone(level.entities || []),
    };
  }

  /**
   * Load a room's state into the level's top-level editor fields.
   */
  static applyRoomToTopLevel(level, roomId) {
    const room = level.rooms?.[roomId];
    if (!room) {
      throw new DiagnosticError(
        DIAGNOSTIC_CODES.ROOM_NOT_FOUND,
        `Room "${roomId}" does not exist.`,
        { remediation: 'Select an existing room ID from MultiRoomManager.listRooms(level).', context: { roomId } }
      );
    }

    level.dimensions = deepClone(room.dimensions);
    level.spawn = deepClone({
      ...room.spawn,
      z: room.spawn?.z ?? room.spawn?.elevation ?? 0,
      elevation: room.spawn?.elevation ?? room.spawn?.z ?? 0,
    });
    level.exits = deepClone(Array.isArray(room.exits) ? room.exits : []);
    level.exit = level.exits[0]
      ? deepClone(level.exits[0])
      : { x: room.dimensions.width - 2, y: room.dimensions.height - 2, elevation: 0, style: 'portal' };
    level.layers = deepClone(room.layers);
    level.entities = deepClone(room.entities || []);
    if (!level.config) level.config = {};
    if (room.theme) level.config.theme = room.theme;
  }

  static listRooms(level) {
    if (!this.isMultiRoom(level)) {
      return [{
        id: 'main',
        title: level?.title || 'Main Chamber',
        width: level?.dimensions?.width || 0,
        height: level?.dimensions?.height || 0,
        entityCount: Array.isArray(level?.entities) ? level.entities.length : 0,
        exitCount: Array.isArray(level?.exits) ? level.exits.length : (level?.exit ? 1 : 0),
        isInitial: true,
      }];
    }
    return Object.entries(level.rooms).map(([id, room]) => ({
      id,
      title: room.title || id,
      width: room.dimensions?.width || 0,
      height: room.dimensions?.height || 0,
      entityCount: Array.isArray(room.entities) ? room.entities.length : 0,
      exitCount: Array.isArray(room.exits) ? room.exits.length : 0,
      isInitial: level.initialRoom === id,
    }));
  }

  static addRoom(level, activeRoomId, options = {}) {
    const initial = this.ensureRooms(level);
    this.snapshotActiveRoom(level, activeRoomId || initial);

    const existingIds = new Set(Object.keys(level.rooms));
    const baseId = this.normalizeRoomId(options.id || options.title || `room_${existingIds.size + 1}`);
    let roomId = baseId;
    let suffix = 2;
    while (existingIds.has(roomId)) {
      roomId = `${baseId}_${suffix++}`;
    }

    const title = options.title?.trim() || `Room ${existingIds.size + 1}`;
    const width = Math.max(9, Math.min(60, Number(options.width) || level.dimensions?.width || 13));
    const height = Math.max(9, Math.min(60, Number(options.height) || level.dimensions?.height || 13));
    const theme = options.theme || level.config?.theme || 'dungeon';

    const room = buildEmptyRoom(roomId, title, width, height, theme);
    level.rooms[roomId] = room;

    if (options.activate !== false) {
      this.applyRoomToTopLevel(level, roomId);
    }

    return { activeRoomId: options.activate !== false ? roomId : (activeRoomId || initial), room };
  }

  static switchRoom(level, fromRoomId, toRoomId) {
    this.ensureRooms(level);
    if (!level.rooms[toRoomId]) {
      throw new DiagnosticError(
        DIAGNOSTIC_CODES.ROOM_NOT_FOUND,
        `Cannot switch to unknown room "${toRoomId}".`,
        { remediation: 'Add the room first or select an existing room from the Story Rooms dropdown.', context: { roomId: toRoomId } }
      );
    }
    this.snapshotActiveRoom(level, fromRoomId);
    this.applyRoomToTopLevel(level, toRoomId);
    return toRoomId;
  }

  static renameRoom(level, roomId, newTitle) {
    this.ensureRooms(level);
    if (!level.rooms[roomId]) {
      throw new DiagnosticError(
        DIAGNOSTIC_CODES.ROOM_NOT_FOUND,
        `Room "${roomId}" does not exist.`,
        { remediation: 'Select an existing room ID before renaming.', context: { roomId } }
      );
    }
    const clean = String(newTitle ?? '').trim();
    if (clean) level.rooms[roomId].title = clean;
    return level.rooms[roomId].title;
  }

  static deleteRoom(level, roomId, activeRoomId) {
    this.ensureRooms(level);
    const ids = Object.keys(level.rooms);
    if (ids.length <= 1) {
      return {
        deleted: false,
        activeRoomId: activeRoomId || ids[0],
        code: DIAGNOSTIC_CODES.ROOM_DELETE_LAST,
        reason: 'Cannot delete the last remaining room.',
        remediation: 'Add another room before deleting this one.',
      };
    }
    if (!level.rooms[roomId]) {
      return {
        deleted: false,
        activeRoomId: activeRoomId || ids[0],
        code: DIAGNOSTIC_CODES.ROOM_NOT_FOUND,
        reason: `Room "${roomId}" not found.`,
        remediation: 'Select an existing room ID before deleting.',
      };
    }

    delete level.rooms[roomId];

    // Clear dangling targetRoom links in remaining rooms
    for (const room of Object.values(level.rooms)) {
      if (Array.isArray(room.exits)) {
        for (const ex of room.exits) {
          if (ex.targetRoom === roomId) {
            delete ex.targetRoom;
            delete ex.targetSpawn;
          }
        }
      }
    }

    const remainingIds = Object.keys(level.rooms);
    if (level.initialRoom === roomId) {
      level.initialRoom = remainingIds[0];
    }

    const nextActive = activeRoomId === roomId ? remainingIds[0] : (level.rooms[activeRoomId] ? activeRoomId : remainingIds[0]);
    this.applyRoomToTopLevel(level, nextActive);
    return { deleted: true, activeRoomId: nextActive, reason: null };
  }

  /**
   * Link an exit of `fromRoomId` to `toRoomId` (and optionally create a return link).
   */
  static linkRooms(level, fromRoomId, toRoomId, options = {}) {
    this.ensureRooms(level);
    const src = level.rooms[fromRoomId];
    const dst = level.rooms[toRoomId];
    if (!src || !dst) {
      throw new DiagnosticError(
        DIAGNOSTIC_CODES.ROOM_NOT_FOUND,
        'Both source and target rooms must exist.',
        { remediation: 'Verify both room IDs exist in level.rooms before linking.', context: { fromRoomId, toRoomId } }
      );
    }
    if (fromRoomId === toRoomId) {
      throw new DiagnosticError(
        DIAGNOSTIC_CODES.ROOM_SELF_LINK,
        'Cannot link a room to itself.',
        { remediation: 'Choose a distinct destination room ID when creating an exit link.', context: { fromRoomId, toRoomId } }
      );
    }

    const targetSpawn = options.targetSpawn
      ? deepClone(options.targetSpawn)
      : { x: dst.spawn.x, y: dst.spawn.y, elevation: dst.spawn.elevation ?? 0 };

    src.exits = Array.isArray(src.exits) ? src.exits : [];
    const existing = src.exits.find(e => e.targetRoom === toRoomId) || src.exits[0];
    if (existing) {
      existing.targetRoom = toRoomId;
      existing.targetSpawn = targetSpawn;
      existing.label = options.label || `To ${dst.title}`;
    } else {
      src.exits.push({
        id: `link_${fromRoomId}_to_${toRoomId}`,
        x: src.dimensions.width - 2,
        y: src.dimensions.height - 2,
        elevation: 0,
        style: 'portal',
        label: options.label || `To ${dst.title}`,
        targetRoom: toRoomId,
        targetSpawn,
      });
    }

    if (options.bidirectional) {
      dst.exits = Array.isArray(dst.exits) ? dst.exits : [];
      const backExisting = dst.exits.find(e => e.targetRoom === fromRoomId);
      const backSpawn = { x: src.spawn.x, y: src.spawn.y, elevation: src.spawn.elevation ?? 0 };
      if (backExisting) {
        backExisting.targetSpawn = backSpawn;
      } else {
        dst.exits.push({
          id: `link_${toRoomId}_to_${fromRoomId}`,
          x: dst.spawn.x,
          y: dst.spawn.y,
          elevation: dst.spawn.elevation ?? 0,
          style: 'stairs_down',
          label: `Return to ${src.title}`,
          targetRoom: fromRoomId,
          targetSpawn: backSpawn,
        });
      }
    }

    return src.exits;
  }
}

export function refreshRoomsBar(ui) {
  const select = document.getElementById('editor-room-select');
  const countBadge = document.getElementById('editor-room-count');
  const delBtn = document.getElementById('btn-delete-room');
  const linkBtn = document.getElementById('btn-link-room');
  if (!select) return;

  const rooms = MultiRoomManager.listRooms(ui.level);
  const activeId = ui.activeRoomId || ui.level.initialRoom || rooms[0]?.id || 'main';
  select.innerHTML = '';
  for (const r of rooms) {
    const opt = document.createElement('option');
    opt.value = r.id;
    opt.textContent = `${r.isInitial ? '★ ' : ''}${r.title} (${r.width}×${r.height})`;
    opt.selected = r.id === activeId;
    select.appendChild(opt);
  }
  if (countBadge) countBadge.textContent = `${rooms.length} room${rooms.length === 1 ? '' : 's'}`;
  if (delBtn) delBtn.disabled = rooms.length <= 1;
  if (linkBtn) linkBtn.disabled = rooms.length <= 1;
}

export function bindMultiRoomControls(ui) {
  if (!ui.activeRoomId && MultiRoomManager.isMultiRoom(ui.level)) {
    ui.activeRoomId = ui.level.initialRoom || Object.keys(ui.level.rooms)[0];
  }
  refreshRoomsBar(ui);

  const syncEditorAfterRoomChange = () => {
    ui.editorCanvas.setLevel(ui.level);
    ui.editorCanvas.centerInViewport();
    const quickTheme = document.getElementById('quick-theme-select');
    if (quickTheme && ui.level.config?.theme) quickTheme.value = ui.level.config.theme;
    ui.pushHistory();
    ui.autoSave();
    ui.updateValidationState();
    ui.updateStatusBarTelemetry();
    refreshRoomsBar(ui);
  };

  document.getElementById('editor-room-select')?.addEventListener('change', (e) => {
    const nextId = e.target.value;
    if (!nextId || nextId === ui.activeRoomId) return;
    try {
      ui.activeRoomId = MultiRoomManager.switchRoom(ui.level, ui.activeRoomId, nextId);
      syncEditorAfterRoomChange();
      ui.showToast(`Switched to room "${ui.level.rooms[nextId]?.title || nextId}"`, 'info');
    } catch (err) {
      ui.showToast(err.message, 'error');
    }
  });

  document.getElementById('btn-add-room')?.addEventListener('click', () => {
    const nextNum = MultiRoomManager.listRooms(ui.level).length + 1;
    const title = typeof prompt === 'function'
      ? prompt('New room name:', `Chamber ${nextNum}`)
      : `Chamber ${nextNum}`;
    if (title === null) return;
    const { activeRoomId, room } = MultiRoomManager.addRoom(ui.level, ui.activeRoomId, {
      title: title || `Chamber ${nextNum}`,
      activate: true,
    });
    ui.activeRoomId = activeRoomId;
    syncEditorAfterRoomChange();
    ui.showToast(`Added room "${room.title}" (${room.dimensions.width}×${room.dimensions.height})`, 'success');
  });

  document.getElementById('btn-link-room')?.addEventListener('click', () => {
    const rooms = MultiRoomManager.listRooms(ui.level);
    const others = rooms.filter(r => r.id !== ui.activeRoomId);
    if (others.length === 0) return;
    const listText = others.map((r, idx) => `${idx + 1}. ${r.title} (${r.id})`).join('\n');
    const choice = typeof prompt === 'function'
      ? prompt(`Link current room exit to which room?\n${listText}\nEnter room number or id:`, others[0].id)
      : others[0].id;
    if (!choice) return;
    const idx = parseInt(choice, 10);
    const target = !Number.isNaN(idx) && others[idx - 1]
      ? others[idx - 1]
      : others.find(r => r.id === choice.trim());
    if (!target) {
      ui.showToast('Room not found for linking.', 'error');
      return;
    }
    MultiRoomManager.snapshotActiveRoom(ui.level, ui.activeRoomId);
    MultiRoomManager.linkRooms(ui.level, ui.activeRoomId, target.id, { bidirectional: true });
    MultiRoomManager.applyRoomToTopLevel(ui.level, ui.activeRoomId);
    syncEditorAfterRoomChange();
    ui.showToast(`Linked exit ↔ "${target.title}"`, 'success');
  });

  document.getElementById('btn-delete-room')?.addEventListener('click', () => {
    const currentId = ui.activeRoomId;
    const currentTitle = ui.level.rooms?.[currentId]?.title || currentId;
    if (typeof confirm === 'function' && !confirm(`Delete room "${currentTitle}"? Links to it will be cleared.`)) {
      return;
    }
    const res = MultiRoomManager.deleteRoom(ui.level, currentId, currentId);
    if (!res.deleted) {
      ui.showToast(res.reason, 'error');
      return;
    }
    ui.activeRoomId = res.activeRoomId;
    syncEditorAfterRoomChange();
    ui.showToast(`Deleted room "${currentTitle}"`, 'info');
  });
}
