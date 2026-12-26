import { describe, it, assert, assertEqual } from '../../harness/index.mjs';
import { LevelLoader } from '../../../js/levels/level-loader.js';
import { MultiRoomManager } from '../../../js/editor/ui/multi-room-manager.js';

describe('Editor: Multi-Room Story Authoring Manager (BL-49)', () => {
  function makeBaseLevel() {
    return LevelLoader.normalizeLevel({
      id: 'story_draft',
      title: 'Entry Hall',
      dimensions: { width: 11, height: 11 },
      config: { theme: 'dungeon' },
    });
  }

  it('promotes a single-room level into canonical multi-room format', () => {
    const level = makeBaseLevel();
    const initial = MultiRoomManager.ensureRooms(level);
    assertEqual(initial, 'main');
    assertEqual(MultiRoomManager.isMultiRoom(level), true);
    assertEqual(MultiRoomManager.listRooms(level).length, 1);
  });

  it('adds rooms, snapshots prior room edits, and switches cleanly', () => {
    const level = makeBaseLevel();
    level.entities.push({ id: 'key_main', type: 'key', x: 2, y: 2, color: 'gold' });

    const { activeRoomId, room } = MultiRoomManager.addRoom(level, 'main', {
      title: 'Treasure Crypt',
      width: 13,
      height: 13,
      theme: 'cave',
      activate: true,
    });

    assertEqual(activeRoomId, 'treasure_crypt');
    assertEqual(room.dimensions.width, 13);
    assertEqual(level.dimensions.width, 13);
    assertEqual(level.config.theme, 'cave');
    assertEqual(level.entities.length, 0);

    // Switch back and verify main room kept its entity
    const back = MultiRoomManager.switchRoom(level, activeRoomId, 'main');
    assertEqual(back, 'main');
    assertEqual(level.dimensions.width, 11);
    assertEqual(level.entities.length, 1);
    assertEqual(level.entities[0].id, 'key_main');
  });

  it('links two rooms bidirectionally using canonical targetRoom/targetSpawn', () => {
    const level = makeBaseLevel();
    const { activeRoomId: r2 } = MultiRoomManager.addRoom(level, 'main', { title: 'Sanctum' });
    MultiRoomManager.linkRooms(level, 'main', r2, { bidirectional: true });

    const mainExit = level.rooms.main.exits.find(e => e.targetRoom === r2);
    const backExit = level.rooms[r2].exits.find(e => e.targetRoom === 'main');
    assert(Boolean(mainExit), 'Forward link exit created');
    assert(Boolean(backExit), 'Return link exit created');
    assertEqual(mainExit.targetSpawn.x, level.rooms[r2].spawn.x);
    assertEqual(backExit.targetSpawn.x, level.rooms.main.spawn.x);
  });

  it('guards deleting the last room and clears dangling links when deleting a linked room', () => {
    const level = makeBaseLevel();
    MultiRoomManager.ensureRooms(level);
    const guard = MultiRoomManager.deleteRoom(level, 'main', 'main');
    assertEqual(guard.deleted, false);

    const { activeRoomId: r2 } = MultiRoomManager.addRoom(level, 'main', { title: 'Gallery' });
    MultiRoomManager.linkRooms(level, 'main', r2, { bidirectional: true });

    const res = MultiRoomManager.deleteRoom(level, r2, r2);
    assertEqual(res.deleted, true);
    assertEqual(res.activeRoomId, 'main');
    assertEqual(level.rooms[r2], undefined);
    assertEqual(level.rooms.main.exits.some(e => e.targetRoom === r2), false);
  });

  it('normalizes room IDs safely and renames rooms', () => {
    assertEqual(MultiRoomManager.normalizeRoomId('  High Spire #2! '), 'high_spire_2');
    const level = makeBaseLevel();
    MultiRoomManager.ensureRooms(level);
    assertEqual(MultiRoomManager.renameRoom(level, 'main', 'Vestibule of Dawn'), 'Vestibule of Dawn');
  });
});
