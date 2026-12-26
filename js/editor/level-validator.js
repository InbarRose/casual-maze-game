/**
 * Casual Maze Game — Level Validator & Solvability Analyzer
 */

import { TILES, ELEVATION, ENTITY_TYPES, LAYERS, formatXYZ } from '../core/constants.js';
import { validateLevelVersion, LEVEL_SCHEMA_VERSION } from '../core/version.js';
import { CollisionEngine } from '../engine/collision.js';
import { checkRotationCompatibility as _checkRotationCompatibility, analyzeReachability as _analyzeReachability, checkReachability as _checkReachability } from './validator/reachability-solver.js';
import { validateVersion as _validateVersion, autoFix as _autoFix } from './validator/level-autofix.js';

export class LevelValidator {
  /**
   * Run full validation and reachability analysis on a level
   * @param {object} level
   * @returns {{ valid: boolean, errors: Array<{ message: string, x?: number, y?: number, entityId?: string }>, warnings: Array<{ message: string, x?: number, y?: number, entityId?: string }>, info: string[], stats: object }}
   */
  static validate(level) {
    const errors = [];
    const warnings = [];
    const info = [];

    if (!level || typeof level !== 'object') {
      return {
        valid: false,
        errors: [{ message: 'Level object is undefined or invalid.' }],
        warnings: [],
        info: [],
        stats: {},
      };
    }

    // 0. Version & Schema check
    if (level.version !== undefined) {
      const vNum = Number(level.version);
      if (Number.isNaN(vNum) || vNum < 1 || !Number.isInteger(vNum)) {
        errors.push({ message: `Invalid level version: ${JSON.stringify(level.version)}. Version must be a positive integer.` });
      }
    } else {
      info.push('Level has no explicit version property (defaulting to v1).');
    }

    const { width, height } = level.dimensions || { width: 0, height: 0 };
    const ground = level.layers?.ground || [];
    const overhead = level.layers?.overhead || [];
    const entities = Array.isArray(level.entities) ? level.entities : [];

    // 1. Dimensions check
    if (width < 5 || height < 5) {
      errors.push({ message: `Dimensions (${width}x${height}) are too small. Minimum size is 5x5.` });
    }

    // 2. Spawn validation
    if (!level.spawn || typeof level.spawn.x !== 'number' || typeof level.spawn.y !== 'number') {
      errors.push({ message: 'Missing spawn point.' });
    } else {
      const { x: sx, y: sy, z: sz = level.spawn.elevation ?? 0 } = level.spawn;
      if (sx < 0 || sx >= width || sy < 0 || sy >= height) {
        errors.push({ message: `Spawn point ${formatXYZ(sx, sy, sz)} is outside maze bounds (${width}x${height}).`, x: sx, y: sy });
      } else {
        const spawnTile = sz === ELEVATION.OVERHEAD ? overhead[sy]?.[sx] : ground[sy]?.[sx];
        if (spawnTile === TILES.WALL) {
          errors.push({ message: `Spawn point ${formatXYZ(sx, sy, sz)} is placed inside a solid wall.`, x: sx, y: sy });
        }

        // Entrance Architectural Validation & Clash Detection (BL-84)
        const spawnStyle = level.spawn.style || 'stairs_down';
        const spawnWallDir = level.spawn.wallDirection || 'none';
        const isSpawnWallDoor = spawnStyle === 'wall_doorway' || spawnWallDir === 'north';

        if (isSpawnWallDoor) {
          const northTile = ground[sy - 1]?.[sx];
          const isNorthWall = northTile === TILES.WALL || northTile === TILES.SECRET_WALL;
          if (!isNorthWall) {
            warnings.push({
              message: `Entrance wall doorway at (${sx}, ${sy}) is configured with style "${spawnStyle}" / wallDirection "${spawnWallDir}", but tile (${sx}, ${sy - 1}) is not a wall.`,
              x: sx,
              y: sy,
            });
          }

          // Check if any entity occupies the North wall face or entrance threshold
          const clashingEntity = entities.find(e => (e.x === sx && e.y === sy - 1) || (e.x === sx && e.y === sy && e.id !== level.spawn.id));
          if (clashingEntity) {
            warnings.push({
              message: `Entrance wall doorway at (${sx}, ${sy}) clashes with entity "${clashingEntity.id}" (${clashingEntity.type}) placed at (${clashingEntity.x}, ${clashingEntity.y}).`,
              entityId: clashingEntity.id,
              x: clashingEntity.x,
              y: clashingEntity.y,
            });
          }
        }
      }
    }

    // 3. Exit validation
    if (!level.exit || typeof level.exit.x !== 'number' || typeof level.exit.y !== 'number') {
      errors.push({ message: 'Missing exit point.' });
    } else {
      const { x: ex, y: ey, z: ez = level.exit.elevation ?? 0 } = level.exit;
      if (ex < 0 || ex >= width || ey < 0 || ey >= height) {
        errors.push({ message: `Exit point ${formatXYZ(ex, ey, ez)} is outside maze bounds (${width}x${height}).`, x: ex, y: ey });
      } else {
        const exitGroundTile = ez === ELEVATION.OVERHEAD ? overhead[ey]?.[ex] : ground[ey]?.[ex];
        if (exitGroundTile === TILES.WALL) {
          errors.push({ message: `Exit point ${formatXYZ(ex, ey, ez)} is placed inside a solid wall.`, x: ex, y: ey });
        }

        // Exit Architectural Validation & Clash Detection (BL-84)
        const exitList = Array.isArray(level.exits) && level.exits.length > 0 ? level.exits : [level.exit];
        for (const exitObj of exitList) {
          const exitStyle = exitObj.style || 'portal';
          const exitWallDir = exitObj.wallDirection || 'none';
          const isExitWallArch = exitStyle === 'wall_archway' || exitWallDir === 'north';

          if (isExitWallArch) {
            const northTile = ground[exitObj.y - 1]?.[exitObj.x];
            const isNorthWall = northTile === TILES.WALL || northTile === TILES.SECRET_WALL;
            if (!isNorthWall) {
              warnings.push({
                message: `Exit wall archway at (${exitObj.x}, ${exitObj.y}) is configured with style "${exitStyle}" / wallDirection "${exitWallDir}", but tile (${exitObj.x}, ${exitObj.y - 1}) is not a wall.`,
                x: exitObj.x,
                y: exitObj.y,
              });
            }

            const clashingEntity = entities.find(e => (e.x === exitObj.x && e.y === exitObj.y - 1) || (e.x === exitObj.x && e.y === exitObj.y && e.id !== exitObj.id));
            if (clashingEntity) {
              warnings.push({
                message: `Exit wall archway at (${exitObj.x}, ${exitObj.y}) clashes with entity "${clashingEntity.id}" (${clashingEntity.type}) placed at (${clashingEntity.x}, ${clashingEntity.y}).`,
                entityId: clashingEntity.id,
                x: clashingEntity.x,
                y: clashingEntity.y,
              });
            }
          }
        }
      }

      if (level.spawn && level.spawn.x === level.exit.x && level.spawn.y === level.exit.y && (level.spawn.z ?? level.spawn.elevation ?? 0) === (level.exit.z ?? level.exit.elevation ?? 0)) {
        warnings.push({ message: 'Spawn and Exit are on the exact same tile.', x: ex, y: ey });
      }
    }

    // 4. Entity Integrity Checks
    const entityIds = new Set();
    const keyEntities = new Map(); // keyId -> entity
    const doorEntities = [];
    const leverEntities = [];
    const teleporterEntities = [];
    const patrollerEntities = [];
    const pedestalEntities = [];
    const riddleItemEntities = new Map();

    for (const entity of entities) {
      const ez = entity.z ?? entity.elevation ?? 0;
      if (!entity.id) {
        errors.push({ message: `Entity of type "${entity.type}" is missing an ID.`, x: entity.x, y: entity.y });
      } else if (entityIds.has(entity.id)) {
        errors.push({ message: `Duplicate entity ID "${entity.id}".`, entityId: entity.id, x: entity.x, y: entity.y });
      } else {
        entityIds.add(entity.id);
      }

      if (entity.x < 0 || entity.x >= width || entity.y < 0 || entity.y >= height) {
        errors.push({ message: `Entity "${entity.id}" ${formatXYZ(entity.x, entity.y, ez)} is outside maze bounds.`, entityId: entity.id, x: entity.x, y: entity.y });
      }

      if (entity.type === ENTITY_TYPES.KEY) {
        keyEntities.set(entity.id, entity);
      } else if (entity.type === ENTITY_TYPES.DOOR) {
        doorEntities.push(entity);
      } else if (entity.type === ENTITY_TYPES.LEVER) {
        leverEntities.push(entity);
      } else if (entity.type === ENTITY_TYPES.TELEPORTER) {
        teleporterEntities.push(entity);
      } else if (entity.type === ENTITY_TYPES.PATROLLER) {
        patrollerEntities.push(entity);
      } else if (entity.type === ENTITY_TYPES.CHECKPOINT) {
        const tile = ez === ELEVATION.OVERHEAD ? overhead[entity.y]?.[entity.x] : ground[entity.y]?.[entity.x];
        if (tile === TILES.WALL) {
          errors.push({
            message: `Checkpoint "${entity.id}" at ${formatXYZ(entity.x, entity.y, ez)} is placed inside a solid wall.`,
            entityId: entity.id,
            x: entity.x,
            y: entity.y,
          });
        }
      } else if (entity.type === ENTITY_TYPES.COLLECTIBLE) {
        const tile = ez === ELEVATION.OVERHEAD ? overhead[entity.y]?.[entity.x] : ground[entity.y]?.[entity.x];
        if (tile === TILES.WALL) {
          errors.push({
            message: `Collectible "${entity.id}" at ${formatXYZ(entity.x, entity.y, ez)} is placed inside a solid wall.`,
            entityId: entity.id,
            x: entity.x,
            y: entity.y,
          });
        }
      } else if (entity.type === ENTITY_TYPES.PEDESTAL) {
        pedestalEntities.push(entity);
        const tile = ez === ELEVATION.OVERHEAD ? overhead[entity.y]?.[entity.x] : ground[entity.y]?.[entity.x];
        if (tile === TILES.WALL) {
          errors.push({
            message: `Pedestal "${entity.id}" at ${formatXYZ(entity.x, entity.y, ez)} is placed inside a solid wall.`,
            entityId: entity.id,
            x: entity.x,
            y: entity.y,
          });
        }
      } else if (entity.type === ENTITY_TYPES.RIDDLE_ITEM) {
        riddleItemEntities.set(entity.id, entity);
        const tile = ez === ELEVATION.OVERHEAD ? overhead[entity.y]?.[entity.x] : ground[entity.y]?.[entity.x];
        if (tile === TILES.WALL) {
          errors.push({
            message: `Riddle Item "${entity.id}" at ${formatXYZ(entity.x, entity.y, ez)} is placed inside a solid wall.`,
            entityId: entity.id,
            x: entity.x,
            y: entity.y,
          });
        }
      }
    }

    // Cross-room entity registration for multi-room levels
    if (level.rooms && typeof level.rooms === 'object') {
      for (const room of Object.values(level.rooms)) {
        if (Array.isArray(room.entities)) {
          for (const rent of room.entities) {
            if (rent.type === ENTITY_TYPES.KEY && !keyEntities.has(rent.id)) {
              keyEntities.set(rent.id, rent);
            }
            if (rent.type === ENTITY_TYPES.RIDDLE_ITEM && !riddleItemEntities.has(rent.id)) {
              riddleItemEntities.set(rent.id, rent);
            }
            if (rent.type === ENTITY_TYPES.DOOR && !doorEntities.some(d => d.id === rent.id)) {
              doorEntities.push(rent);
            }
          }
        }
      }
    }

    // Check Pedestals for accepted items and target doors
    for (const ped of pedestalEntities) {
      const pz = ped.z ?? ped.elevation ?? 0;
      if (ped.acceptedItemId && !riddleItemEntities.has(ped.acceptedItemId)) {
        warnings.push({
          message: `Pedestal "${ped.id}" at ${formatXYZ(ped.x, ped.y, pz)} requires riddle item "${ped.acceptedItemId}", but no matching riddle item exists in the level.`,
          entityId: ped.id,
          x: ped.x,
          y: ped.y,
        });
      }
      if (ped.targetDoorId) {
        const matchingDoor = doorEntities.find(d => d.id === ped.targetDoorId);
        if (!matchingDoor) {
          warnings.push({
            message: `Pedestal "${ped.id}" targets door "${ped.targetDoorId}", but no such door exists in the level.`,
            entityId: ped.id,
            x: ped.x,
            y: ped.y,
          });
        }
      }
    }

    // Check Doors for valid matching keys or pedestal triggers
    const pedestalTargets = new Set(
      entities.filter(e => e.type === 'pedestal' && e.targetDoorId).map(e => e.targetDoorId)
    );

    for (const door of doorEntities) {
      const dz = door.z ?? door.elevation ?? 0;
      if (door.requiresKey && !keyEntities.has(door.requiresKey)) {
        errors.push({
          message: `Door "${door.id}" at ${formatXYZ(door.x, door.y, dz)} requires key "${door.requiresKey}", but no such key exists in the level.`,
          entityId: door.id,
          x: door.x,
          y: door.y,
        });
      } else if (!door.requiresKey && !pedestalTargets.has(door.id)) {
        warnings.push({
          message: `Door "${door.id}" at ${formatXYZ(door.x, door.y, dz)} has no required key assigned and will always be locked.`,
          entityId: door.id,
          x: door.x,
          y: door.y,
        });
      }
    }


    // Check Levers for target bounds
    for (const lever of leverEntities) {
      const lz = lever.z ?? lever.elevation ?? 0;
      if (!lever.targets || lever.targets.length === 0) {
        warnings.push({
          message: `Lever "${lever.id}" at ${formatXYZ(lever.x, lever.y, lz)} has no linked target tiles.`,
          entityId: lever.id,
          x: lever.x,
          y: lever.y,
        });
      } else {
        for (const target of lever.targets) {
          const tz = target.layer === 'overhead' ? 1 : 0;
          if (target.x < 0 || target.x >= width || target.y < 0 || target.y >= height) {
            errors.push({
              message: `Lever "${lever.id}" targets out-of-bounds tile ${formatXYZ(target.x, target.y, tz)}.`,
              entityId: lever.id,
              x: lever.x,
              y: lever.y,
            });
          }
        }
      }
    }

    // Check Teleporters
    for (const tp of teleporterEntities) {
      const tz = tp.targetZ ?? tp.targetElevation ?? 0;
      if (tp.targetX === undefined || tp.targetY === undefined || tp.targetX < 0 || tp.targetX >= width || tp.targetY < 0 || tp.targetY >= height) {
        errors.push({
          message: `Teleporter "${tp.id}" targets out-of-bounds coordinate ${formatXYZ(tp.targetX, tp.targetY, tz)}.`,
          entityId: tp.id,
          x: tp.x,
          y: tp.y,
        });
      } else {
        const destTile = tz === ELEVATION.OVERHEAD ? overhead[tp.targetY]?.[tp.targetX] : ground[tp.targetY]?.[tp.targetX];
        if (destTile === TILES.WALL) {
          errors.push({
            message: `Teleporter "${tp.id}" targets a solid wall at ${formatXYZ(tp.targetX, tp.targetY, tz)}.`,
            entityId: tp.id,
            x: tp.x,
            y: tp.y,
          });
        }
      }
    }

    // Check Patrollers
    for (const pat of patrollerEntities) {
      if (Array.isArray(pat.waypoints)) {
        for (const wp of pat.waypoints) {
          if (wp.x < 0 || wp.x >= width || wp.y < 0 || wp.y >= height) {
            errors.push({
              message: `Patroller "${pat.id}" has an out-of-bounds waypoint at (${wp.x}, ${wp.y}).`,
              entityId: pat.id,
              x: pat.x,
              y: pat.y,
            });
          }
        }
      }
    }

    // 5. Elevation, Bridge & Ramp sanity (BL-75)
    let hasRamps = false;
    let hasOverheadBridges = false;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const g = ground[y]?.[x];
        const o = overhead[y]?.[x];
        const isBridgeEW = o === TILES.BRIDGE_EW || g === TILES.BRIDGE_EW;
        const isBridgeNS = o === TILES.BRIDGE_NS || g === TILES.BRIDGE_NS;

        if (g === TILES.RAMP_N || g === TILES.RAMP_S || g === TILES.RAMP_E || g === TILES.RAMP_W) {
          hasRamps = true;

          // Check if directional ramp leads into a wall or out of bounds
          let destX = x;
          let destY = y;
          if (g === TILES.RAMP_N) destY = y - 1;
          else if (g === TILES.RAMP_S) destY = y + 1;
          else if (g === TILES.RAMP_E) destX = x + 1;
          else if (g === TILES.RAMP_W) destX = x - 1;

          if (destX < 0 || destX >= width || destY < 0 || destY >= height) {
            warnings.push({
              message: `Ramp at (${x}, ${y}) points outside maze bounds.`,
              x,
              y,
              z: 0,
            });
          } else {
            const destOverhead = overhead[destY]?.[destX];
            if (destOverhead === TILES.WALL) {
              warnings.push({
                message: `Ramp at (${x}, ${y}) leads directly into an overhead solid wall at (${destX}, ${destY}).`,
                x,
                y,
                z: 0,
              });
            }
          }
        }

        if (isBridgeEW || isBridgeNS) {
          hasOverheadBridges = true;

          // Flag isolated bridge tiles with no connected ramps, bridges, or overhead pathways
          const hasNeighbor = (
            (y > 0 && (ground[y - 1]?.[x] === TILES.RAMP_S || overhead[y - 1]?.[x] || ground[y - 1]?.[x] === TILES.BRIDGE_EW || ground[y - 1]?.[x] === TILES.BRIDGE_NS)) ||
            (y < height - 1 && (ground[y + 1]?.[x] === TILES.RAMP_N || overhead[y + 1]?.[x] || ground[y + 1]?.[x] === TILES.BRIDGE_EW || ground[y + 1]?.[x] === TILES.BRIDGE_NS)) ||
            (x > 0 && (ground[y]?.[x - 1] === TILES.RAMP_E || overhead[y]?.[x - 1] || ground[y]?.[x - 1] === TILES.BRIDGE_EW || ground[y]?.[x - 1] === TILES.BRIDGE_NS)) ||
            (x < width - 1 && (ground[y]?.[x + 1] === TILES.RAMP_W || overhead[y]?.[x + 1] || ground[y]?.[x + 1] === TILES.BRIDGE_EW || ground[y]?.[x + 1] === TILES.BRIDGE_NS))
          );

          if (!hasNeighbor) {
            warnings.push({
              message: `Isolated bridge tile at (${x}, ${y}) has no connected ramps, bridges, or pathways.`,
              x,
              y,
              z: 1,
            });
          }
        }
      }
    }

    if (hasOverheadBridges && !hasRamps) {
      warnings.push({ message: 'Level contains bridge walkways, but no ramps to climb to the overhead layer.' });
    }

    // 6. Solvability & Reachability Simulation (BFS)
    const reachability = this.analyzeReachability(level, keyEntities, doorEntities);

    if (level.rooms && typeof level.rooms === 'object') {
      // Validate individual room structure for multi-room dungeons
      for (const [roomId, room] of Object.entries(level.rooms)) {
        const rw = room.dimensions?.width ?? 0;
        const rh = room.dimensions?.height ?? 0;
        if (rw < 5 || rh < 5) {
          errors.push({ message: `Room "${roomId}" dimensions (${rw}x${rh}) are too small (minimum 5x5).` });
        }
        if (!room.spawn) {
          errors.push({ message: `Room "${roomId}" is missing a spawn point.` });
        }
        if (!Array.isArray(room.exits) || room.exits.length === 0) {
          warnings.push({ message: `Room "${roomId}" has no exits defined.` });
        } else {
          for (const exit of room.exits) {
            if (exit.x < 0 || exit.x >= rw || exit.y < 0 || exit.y >= rh) {
              errors.push({ message: `Room "${roomId}" exit "${exit.id || 'unnamed'}" at (${exit.x}, ${exit.y}) is outside room bounds.` });
            }
          }
        }
      }
    } else if (level.spawn && level.exit && errors.length === 0) {
      const sz = level.spawn.z ?? level.spawn.elevation ?? 0;
      const ez = level.exit.z ?? level.exit.elevation ?? 0;
      if (!reachability.exitReached) {
        errors.push({
          message: `Exit at ${formatXYZ(level.exit.x, level.exit.y, ez)} is UNREACHABLE from Spawn ${formatXYZ(level.spawn.x, level.spawn.y, sz)}.`,
          x: level.exit.x,
          y: level.exit.y,
        });
      }

      // Check Key-Before-Gate Dependencies & Unreachable Keys
      for (const door of doorEntities) {
        const dz = door.z ?? door.elevation ?? 0;
        if (door.requiresKey && keyEntities.has(door.requiresKey)) {
          if (!reachability.reachableKeys.has(door.requiresKey)) {
            errors.push({
              message: `Door "${door.id}" at ${formatXYZ(door.x, door.y, dz)} requires key "${door.requiresKey}", but the key is unreachable before unlocking this door (key is behind the door or blocked).`,
              entityId: door.id,
              x: door.x,
              y: door.y,
            });
          }
        }
      }

      // Check for Bypassed / Redundant Doors (doors that can be ignored to reach the exit)
      if (reachability.exitReached) {
        for (const door of doorEntities) {
          const dz = door.z ?? door.elevation ?? 0;
          const isGated = (door.requiresKey && keyEntities.has(door.requiresKey)) || pedestalTargets.has(door.id);
          if (isGated) {
            const bypassCheck = this.analyzeReachability(level, keyEntities, doorEntities, new Set([door.id]));
            if (bypassCheck.exitReached) {
              warnings.push({
                message: `Door "${door.id}" (${door.color || 'gate'}) at ${formatXYZ(door.x, door.y, dz)} can be bypassed without unlocking it to beat the level.`,
                entityId: door.id,
                x: door.x,
                y: door.y,
              });
            }
          }
        }
      }

      // Check for Unused Keys
      const keysUsedByDoors = new Set(doorEntities.map(d => d.requiresKey).filter(Boolean));
      for (const [keyId, keyEntity] of keyEntities.entries()) {
        const kz = keyEntity.z ?? keyEntity.elevation ?? 0;
        if (!keysUsedByDoors.has(keyId)) {
          warnings.push({
            message: `Key "${keyEntity.name || keyId}" at ${formatXYZ(keyEntity.x, keyEntity.y, kz)} is not required by any door.`,
            entityId: keyId,
            x: keyEntity.x,
            y: keyEntity.y,
          });
        }
      }

      // Check for Unreachable Keys (that weren't already flagged in door error)
      for (const [keyId, keyEntity] of keyEntities.entries()) {
        const kz = keyEntity.z ?? keyEntity.elevation ?? 0;
        if (!reachability.reachableKeys.has(keyId) && !keysUsedByDoors.has(keyId)) {
          warnings.push({
            message: `Key "${keyEntity.name || keyId}" at ${formatXYZ(keyEntity.x, keyEntity.y, kz)} is unreachable.`,
            entityId: keyId,
            x: keyEntity.x,
            y: keyEntity.y,
          });
        }
      }
    }

    info.push(`Reachable floor tiles: ${reachability.reachableTilesCount}`);
    if (keyEntities.size > 0) {
      info.push(`Keys collectible: ${reachability.reachableKeys.size}/${keyEntities.size}`);
    }

    if (errors.length > 0) {
      console.warn(
        `[MazeGame:Validator] Level "${level.title || level.id || 'Untitled'}" has ${errors.length} validation error(s):`,
        errors.map(e => e.message)
      );
    } else if (warnings.length > 0) {
      console.info(
        `[MazeGame:Validator] Level "${level.title || level.id || 'Untitled'}" is valid with ${warnings.length} warning(s):`,
        warnings.map(w => w.message)
      );
    } else {
      console.info(`[MazeGame:Validator] Level "${level.title || level.id || 'Untitled'}" is 100% valid and solvable.`);
    }

    if (level.config?.allowRotation) {
      const rotCheck = this.checkRotationCompatibility(level);
      if (rotCheck.warnings?.length > 0) {
        warnings.push(...rotCheck.warnings);
      }
      info.push('Verified 4-way camera rotation compatibility (0°, 90°, 180°, 270°).');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      info,
      stats: {
        reachableTiles: reachability.reachableTilesCount,
        keysReachable: reachability.reachableKeys.size,
        exitReached: reachability.exitReached,
      },
    };
  }

  /**
   * Validate level solvability & perspective compatibility across 4 camera quadrants (BL-75)
   * @param {object} level
   * @returns {{ compatible: boolean, notes: string[], warnings: Array<{ message: string, x?: number, y?: number }> }}
   */
  static checkRotationCompatibility(level) {
    return _checkRotationCompatibility(level);
  }

  /**
   * BFS Pathfinding simulating player movement, elevation changes, and key unlocks
   * @param {object} level
   * @param {Map<string, object>} keyEntities
   * @param {Array<object>} doorEntities
   * @param {Set<string>} [lockedDoorIds] Set of door IDs forbidden to unlock
   */
  static analyzeReachability(level, keyEntities, doorEntities, lockedDoorIds = new Set()) {
    return _analyzeReachability(level, keyEntities, doorEntities, lockedDoorIds);
  }

  /**
   * Convenience helper to evaluate solvability and reachability for a level
   * @param {object} level
   * @returns {{ exitReached: boolean, reachableKeys: Set<string>, reachableTilesCount: number }}
   */
  static checkReachability(level) {
    return _checkReachability(level);
  }

  /**
   * Validate level version against engine compatibility
   * @param {object} level
   * @returns {{ valid: boolean, error?: string, version: number, schemaVersion: string }}
   */
  static validateVersion(level) {
    return _validateVersion(level);
  }

  /**
   * One-Click Diagnostic Auto-Fixer (BL-21)
   * Automatically resolves common level validation errors:
   * - Missing / out-of-bounds / wall-encased spawn and exit points
   * - Orphaned doors missing keys (generates matching keys on reachable ground)
   * - Missing approach ramps for multi-elevation bridges (B_EW and B_NS)
   * - Entities placed inside solid walls (clears wall or relocates entity)
   * - Out-of-bounds lever targets
   * - Exit reachability corridor carve
   *
   * @param {object} level The level data object
   * @returns {{ fixedLevel: object, changes: string[], fixedCount: number }}
   */
  static autoFix(level) {
    return _autoFix(level);
  }
}
