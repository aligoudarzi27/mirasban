import * as THREE from 'three';
import { NPCS, SETTLEMENT_BUILDINGS, getDayPhase } from '../data/worldContent';
import {
  DayPhase,
  NPCDef,
  NPCId,
  NpcFsmState,
  NpcRuntimeSummary,
  SettlementBuildingId,
  SettlementBuildingState,
} from '../types/game';
import { WORLD_HEIGHT, VoxelGridReader, isSolidBlock } from './chunkMesher';
import { ArticulatedCharacterRig } from './models3d';
import { WORLD_MAX, WORLD_MIN } from './worldGenerator';

export interface GridWaypoint {
  x: number;
  y: number;
  z: number;
}

export interface NpcAgent {
  id: NPCId;
  def: NPCDef;
  rig: ArticulatedCharacterRig;
  pos: THREE.Vector3;
  yaw: number;
  fsmState: NpcFsmState;
  assignedBuildingId?: SettlementBuildingId;
  stationAnchor: { x: number; z: number; labelFa: string };
  shelterSlot: { x: number; z: number };
  waypoints: GridWaypoint[];
  waypointIndex: number;
  activeGoal: { x: number; z: number } | null;
  waitTimer: number;
  repathCooldown: number;
  stuckChecks: number;
  stuckFallbackTimer: number;
  progressCheckTimer: number;
  lastCheckX: number;
  lastCheckZ: number;
  walkPhase: number;
  isStuckFallback: boolean;
}

const SHELTER_INTERIOR_OFFSETS: Array<[number, number]> = [
  [-2, -1],
  [0, -1],
  [2, -1],
  [-2, 1],
  [0, 1],
  [2, 1],
];

const SHELTER_CAMP_OFFSETS: Array<[number, number]> = [
  [-2, -4],
  [0, -4],
  [2, -4],
  [-2, -2],
  [0, -2],
  [2, -2],
];

const CARDINAL_DIRS: Array<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const MAX_ASTAR_NODES = 420;
const SEARCH_BOX_HALF = 56;
const Y_SCAN_OFFSETS = [0, 1, -1, 2, -2];

function encodeXZ(x: number, z: number): number {
  return (x + 128) | ((z + 128) << 9);
}

function decodeX(code: number): number {
  return (code & 0x1ff) - 128;
}

function decodeZ(code: number): number {
  return ((code >> 9) & 0x1ff) - 128;
}

/**
 * Checks whether grid cell (gx, gz) is walkable near referenceY (supports 1-block steps,
 * rejects walls, water, and world boundaries). Returns standing Y or null.
 */
export function getWalkableYAt(
  world: VoxelGridReader,
  gx: number,
  gz: number,
  referenceY: number,
): number | null {
  if (
    gx < WORLD_MIN + 1 ||
    gx > WORLD_MAX - 1 ||
    gz < WORLD_MIN + 1 ||
    gz > WORLD_MAX - 1
  ) {
    return null;
  }

  const baseY = Math.max(2, Math.min(WORLD_HEIGHT - 3, Math.round(referenceY)));
  for (let i = 0; i < Y_SCAN_OFFSETS.length; i++) {
    const sy = baseY + Y_SCAN_OFFSETS[i];
    if (sy < 2 || sy >= WORLD_HEIGHT - 2) continue;

    const floorBlock = world.getBlock(gx, sy - 1, gz);
    if (!isSolidBlock(floorBlock) || floorBlock === 'region_barrier') continue;

    const bodyLower = world.getBlock(gx, sy, gz);
    const bodyUpper = world.getBlock(gx, sy + 1, gz);
    if (
      bodyLower === 'water_source' ||
      isSolidBlock(bodyLower) ||
      isSolidBlock(bodyUpper)
    ) {
      continue;
    }

    return sy;
  }
  return null;
}

/**
 * Fallback column scan when referenceY is far from terrain surface.
 */
export function findSurfaceWalkableY(
  world: VoxelGridReader,
  gx: number,
  gz: number,
): number {
  for (let y = WORLD_HEIGHT - 3; y >= 1; y--) {
    const b = world.getBlock(gx, y, gz);
    if (isSolidBlock(b)) {
      return y + 1;
    }
  }
  return 4;
}

/**
 * Finds nearest walkable cell around (tx, tz) within radius maxR.
 */
export function findNearestWalkableTile(
  world: VoxelGridReader,
  tx: number,
  tz: number,
  referenceY: number,
  maxR = 4,
): GridWaypoint | null {
  const directY = getWalkableYAt(world, tx, tz, referenceY);
  if (directY !== null) {
    return { x: tx, y: directY, z: tz };
  }

  for (let r = 1; r <= maxR; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        const cx = tx + dx;
        const cz = tz + dz;
        const y = getWalkableYAt(world, cx, cz, referenceY);
        if (y !== null) {
          return { x: cx, y, z: cz };
        }
      }
    }
  }
  return null;
}

interface PathResult {
  waypoints: GridWaypoint[];
  reachedGoal: boolean;
  blocked: boolean;
}

/**
 * Lightweight bounded 2.5D A* on voxel surface with 1-block step-up awareness.
 */
export function findVoxelGridPath(
  world: VoxelGridReader,
  startX: number,
  startY: number,
  startZ: number,
  goalX: number,
  goalZ: number,
): PathResult {
  const sx = Math.round(startX);
  const sz = Math.round(startZ);
  const sy = getWalkableYAt(world, sx, sz, startY) ?? Math.round(startY);

  if (sx === goalX && sz === goalZ) {
    return { waypoints: [], reachedGoal: true, blocked: false };
  }

  const startCode = encodeXZ(sx, sz);
  const goalCode = encodeXZ(goalX, goalZ);

  const gScore = new Map<number, number>();
  const yAtCode = new Map<number, number>();
  const cameFrom = new Map<number, number>();
  const closed = new Set<number>();

  // Binary min-heap of [code, fScore]
  const heapCodes: number[] = [startCode];
  const heapF: number[] = [Math.abs(goalX - sx) + Math.abs(goalZ - sz)];

  const pushHeap = (code: number, f: number) => {
    heapCodes.push(code);
    heapF.push(f);
    let idx = heapCodes.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (heapF[parent] <= heapF[idx]) break;
      heapF[idx] = heapF[parent];
      heapF[parent] = f;
      heapCodes[idx] = heapCodes[parent];
      heapCodes[parent] = code;
      idx = parent;
    }
  };

  const popHeap = (): number => {
    const top = heapCodes[0];
    const lastCode = heapCodes.pop()!;
    const lastF = heapF.pop()!;
    if (heapCodes.length > 0) {
      heapCodes[0] = lastCode;
      heapF[0] = lastF;
      let idx = 0;
      const len = heapCodes.length;
      while (true) {
        const left = idx * 2 + 1;
        const right = left + 1;
        let smallest = idx;
        if (left < len && heapF[left] < heapF[smallest]) smallest = left;
        if (right < len && heapF[right] < heapF[smallest]) smallest = right;
        if (smallest === idx) break;
        const tc = heapCodes[idx];
        const tf = heapF[idx];
        heapCodes[idx] = heapCodes[smallest];
        heapF[idx] = heapF[smallest];
        heapCodes[smallest] = tc;
        heapF[smallest] = tf;
        idx = smallest;
      }
    }
    return top;
  };

  gScore.set(startCode, 0);
  yAtCode.set(startCode, sy);

  const startH = Math.abs(goalX - sx) + Math.abs(goalZ - sz);
  let bestCode = startCode;
  let bestH = startH;
  let expanded = 0;
  let reachedGoal = false;

  while (heapCodes.length > 0 && expanded < MAX_ASTAR_NODES) {
    const cur = popHeap();
    if (closed.has(cur)) continue;
    closed.add(cur);
    expanded++;

    if (cur === goalCode) {
      bestCode = cur;
      reachedGoal = true;
      break;
    }

    const cx = decodeX(cur);
    const cz = decodeZ(cur);
    const cy = yAtCode.get(cur) ?? sy;
    const curG = gScore.get(cur) ?? 0;

    for (let d = 0; d < 4; d++) {
      const nx = cx + CARDINAL_DIRS[d][0];
      const nz = cz + CARDINAL_DIRS[d][1];
      if (
        Math.abs(nx - sx) > SEARCH_BOX_HALF ||
        Math.abs(nz - sz) > SEARCH_BOX_HALF
      ) {
        continue;
      }

      const nCode = encodeXZ(nx, nz);
      if (closed.has(nCode)) continue;

      const ny = getWalkableYAt(world, nx, nz, cy);
      if (ny === null || Math.abs(ny - cy) > 1) continue;

      const stepCost = ny === cy ? 1.0 : 1.35;
      const tentativeG = curG + stepCost;
      const prevG = gScore.get(nCode);
      if (prevG === undefined || tentativeG < prevG) {
        cameFrom.set(nCode, cur);
        gScore.set(nCode, tentativeG);
        yAtCode.set(nCode, ny);
        const h = Math.abs(goalX - nx) + Math.abs(goalZ - nz);
        if (h < bestH) {
          bestH = h;
          bestCode = nCode;
        }
        pushHeap(nCode, tentativeG + h * 1.12);
      }
    }
  }

  // If neither goal was reached nor meaningful progress was made toward goal, report blocked
  if (!reachedGoal && bestH >= startH - 0.5) {
    return { waypoints: [], reachedGoal: false, blocked: true };
  }

  // Reconstruct raw path from bestCode back to startCode
  const raw: GridWaypoint[] = [];
  let trace: number | undefined = bestCode;
  while (trace !== undefined && trace !== startCode) {
    raw.push({
      x: decodeX(trace),
      y: yAtCode.get(trace) ?? sy,
      z: decodeZ(trace),
    });
    trace = cameFrom.get(trace);
  }
  raw.reverse();

  // Light collinear pruning (preserve corners & Y elevation steps)
  if (raw.length <= 2) {
    return { waypoints: raw, reachedGoal, blocked: false };
  }

  const simplified: GridWaypoint[] = [];
  for (let i = 0; i < raw.length; i++) {
    const prev = i === 0 ? { x: sx, y: sy, z: sz } : raw[i - 1];
    const curr = raw[i];
    const next = i < raw.length - 1 ? raw[i + 1] : null;
    if (
      next &&
      curr.y === prev.y &&
      curr.y === next.y &&
      curr.x - prev.x === next.x - curr.x &&
      curr.z - prev.z === next.z - curr.z
    ) {
      continue;
    }
    simplified.push(curr);
  }

  return { waypoints: simplified, reachedGoal, blocked: false };
}

export function getFsmStateLabelFa(state: NpcFsmState): string {
  switch (state) {
    case 'WORK_AT_ASSIGNED_BUILDING':
      return 'فعالیت در بنای آبادی';
    case 'PATROL_STATION':
      return 'پایش ایستگاه تخصصی';
    case 'WANDER_AREA':
      return 'گشت‌زنی در محدوده';
    case 'RETURN_TO_SHELTER':
      return 'بازگشت به سرای کارشناسان';
    case 'REST_AT_SHELTER':
      return 'استراحت شبانه در پناهگاه';
    case 'INTERACT_WITH_PLAYER':
      return 'گفت‌وگو با بازیکن';
  }
}

export class NpcAiManager {
  public agents: NpcAgent[] = [];
  private roundRobinIndex = 0;

  public registerAgent(
    def: NPCDef,
    rig: ArticulatedCharacterRig,
    startPos: THREE.Vector3,
    index: number,
  ): void {
    const campOffset = SHELTER_CAMP_OFFSETS[index % SHELTER_CAMP_OFFSETS.length];
    this.agents.push({
      id: def.id,
      def,
      rig,
      pos: startPos,
      yaw: 0,
      fsmState: 'PATROL_STATION',
      assignedBuildingId: undefined,
      stationAnchor: {
        x: def.homePos.x,
        z: def.homePos.z,
        labelFa: def.roleFa,
      },
      shelterSlot: {
        x: campOffset[0],
        z: 13 + campOffset[1],
      },
      waypoints: [],
      waypointIndex: 0,
      activeGoal: null,
      waitTimer: 0.6 + index * 0.35,
      repathCooldown: index * 0.2,
      stuckChecks: 0,
      stuckFallbackTimer: 0,
      progressCheckTimer: 0,
      lastCheckX: startPos.x,
      lastCheckZ: startPos.z,
      walkPhase: index * 0.9,
      isStuckFallback: false,
    });
  }

  public syncBuildingAssignments(
    buildings: Record<SettlementBuildingId, SettlementBuildingState>,
  ): void {
    const residentialLevel = buildings.residential?.level ?? 0;

    // Map npcId -> assigned building
    const assignedMap = new Map<NPCId, SettlementBuildingId>();
    for (const def of SETTLEMENT_BUILDINGS) {
      const st = buildings[def.id];
      if (st && st.level > 0 && st.assignedNpcId) {
        assignedMap.set(st.assignedNpcId, def.id);
      }
    }

    for (let i = 0; i < this.agents.length; i++) {
      const ag = this.agents[i];
      const nextAssigned = assignedMap.get(ag.id);

      // Update shelter slot based on whether residential shelter is built
      const slotOffset =
        residentialLevel >= 1
          ? SHELTER_INTERIOR_OFFSETS[i % SHELTER_INTERIOR_OFFSETS.length]
          : SHELTER_CAMP_OFFSETS[i % SHELTER_CAMP_OFFSETS.length];
      ag.shelterSlot.x = slotOffset[0];
      ag.shelterSlot.z = 13 + slotOffset[1];

      if (ag.assignedBuildingId !== nextAssigned) {
        ag.assignedBuildingId = nextAssigned;
        if (nextAssigned) {
          const bDef = SETTLEMENT_BUILDINGS.find((b) => b.id === nextAssigned)!;
          // Inside building floor near doorway
          const insideZ = bDef.plotCenter.z < 0 ? bDef.plotCenter.z + 1 : bDef.plotCenter.z - 1;
          ag.stationAnchor = {
            x: bDef.plotCenter.x,
            z: insideZ,
            labelFa: bDef.nameFa,
          };
        } else {
          ag.stationAnchor = {
            x: ag.def.homePos.x,
            z: ag.def.homePos.z,
            labelFa: `ایستگاه ${ag.def.roleFa}`,
          };
        }
        // Trigger smooth re-route on next budget turn
        ag.waypoints = [];
        ag.waypointIndex = 0;
        ag.activeGoal = null;
        ag.repathCooldown = 0;
        ag.stuckFallbackTimer = 0;
        ag.isStuckFallback = false;
      }
    }
  }

  public update(
    dt: number,
    world: VoxelGridReader,
    playerPos: THREE.Vector3,
    timeOfDay: number,
    isTitleMode: boolean,
    isModalPaused: boolean,
  ): void {
    if (isModalPaused || this.agents.length === 0) return;

    const dayPhase: DayPhase = getDayPhase(timeOfDay);
    const isNightOrDusk = dayPhase === 'dusk' || dayPhase === 'night';
    let pathBudgetUsed = 0;

    // Process agents with round-robin starting offset for pathfinding fairness
    const count = this.agents.length;
    const startIdx = this.roundRobinIndex % count;
    this.roundRobinIndex = (this.roundRobinIndex + 1) % count;

    for (let step = 0; step < count; step++) {
      const ag = this.agents[(startIdx + step) % count];
      ag.repathCooldown = Math.max(0, ag.repathCooldown - dt);
      ag.stuckFallbackTimer = Math.max(0, ag.stuckFallbackTimer - dt);

      const distToPlayer = ag.pos.distanceTo(playerPos);

      // Priority 1: Player interaction hysteresis (enter < 3.9, exit > 4.6)
      if (!isTitleMode && (distToPlayer < 3.9 || (ag.fsmState === 'INTERACT_WITH_PLAYER' && distToPlayer < 4.6))) {
        ag.fsmState = 'INTERACT_WITH_PLAYER';
        const desiredYaw = Math.atan2(playerPos.x - ag.pos.x, playerPos.z - ag.pos.z);
        ag.yaw = lerpAngle(ag.yaw, desiredYaw, Math.min(1, dt * 8));
        dampIdlePose(ag, dt);
        syncRigTransform(ag);
        continue;
      }

      // Determine schedule target anchor
      const desiredAnchorX = isNightOrDusk ? ag.shelterSlot.x : ag.stationAnchor.x;
      const desiredAnchorZ = isNightOrDusk ? ag.shelterSlot.z : ag.stationAnchor.z;
      const distToAnchor = Math.hypot(
        desiredAnchorX + 0.5 - ag.pos.x,
        desiredAnchorZ + 0.5 - ag.pos.z,
      );

      // Priority 2: Stuck fallback cooldown — idle calmly without jittering
      if (ag.stuckFallbackTimer > 0) {
        ag.fsmState = isNightOrDusk ? 'REST_AT_SHELTER' : ag.assignedBuildingId ? 'WORK_AT_ASSIGNED_BUILDING' : 'PATROL_STATION';
        dampIdlePose(ag, dt);
        syncRigTransform(ag);
        continue;
      }

      // Priority 3: Dusk/Night Shelter Schedule
      if (isNightOrDusk) {
        if (distToAnchor <= 1.35) {
          ag.fsmState = 'REST_AT_SHELTER';
          ag.waypoints = [];
          ag.activeGoal = null;
          ag.isStuckFallback = false;
          dampIdlePose(ag, dt);
          syncRigTransform(ag);
          continue;
        }
        ag.fsmState = 'RETURN_TO_SHELTER';
        if (
          this.needsRepath(ag, desiredAnchorX, desiredAnchorZ) &&
          pathBudgetUsed < 1 &&
          ag.repathCooldown <= 0
        ) {
          pathBudgetUsed++;
          this.assignPathTo(ag, world, desiredAnchorX, desiredAnchorZ);
        }
        this.followPathOrWait(ag, world, dt, 2.05);
        syncRigTransform(ag);
        continue;
      }

      // Priority 4: Day Schedule (Assigned Building Work or Role Station + Controlled Wander)
      const workState: NpcFsmState = ag.assignedBuildingId
        ? 'WORK_AT_ASSIGNED_BUILDING'
        : 'PATROL_STATION';

      if (distToAnchor > ag.def.patrolRadius + 1.5) {
        // Walk back to assigned building / role station first
        ag.fsmState = workState;
        if (
          this.needsRepath(ag, desiredAnchorX, desiredAnchorZ) &&
          pathBudgetUsed < 1 &&
          ag.repathCooldown <= 0
        ) {
          pathBudgetUsed++;
          this.assignPathTo(ag, world, desiredAnchorX, desiredAnchorZ);
        }
        this.followPathOrWait(ag, world, dt, 1.85);
      } else if (ag.waypoints.length > 0 && ag.waypointIndex < ag.waypoints.length) {
        // Currently walking to a local wander/station waypoint
        ag.fsmState = ag.fsmState === workState ? workState : 'WANDER_AREA';
        this.followPathOrWait(ag, world, dt, 1.35);
      } else {
        // Resting/working at station, pick next short wander tile when waitTimer expires
        ag.fsmState = workState;
        ag.waitTimer -= dt;
        dampIdlePose(ag, dt);

        if (ag.waitTimer <= 0 && pathBudgetUsed < 1 && ag.repathCooldown <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 1.2 + Math.random() * Math.max(1.5, ag.def.patrolRadius - 0.5);
          const wx = Math.round(desiredAnchorX + Math.cos(ang) * rad);
          const wz = Math.round(desiredAnchorZ + Math.sin(ang) * rad);
          const walkable = findNearestWalkableTile(world, wx, wz, ag.pos.y, 2);
          if (walkable && (walkable.x !== Math.round(ag.pos.x - 0.5) || walkable.z !== Math.round(ag.pos.z - 0.5))) {
            pathBudgetUsed++;
            ag.fsmState = 'WANDER_AREA';
            this.assignPathTo(ag, world, walkable.x, walkable.z);
            ag.waitTimer = 2.6 + Math.random() * 3.4;
          } else {
            ag.waitTimer = 1.5;
          }
        }
      }

      syncRigTransform(ag);
    }
  }

  private needsRepath(ag: NpcAgent, goalX: number, goalZ: number): boolean {
    if (!ag.activeGoal) return true;
    if (ag.activeGoal.x !== goalX || ag.activeGoal.z !== goalZ) return true;
    return ag.waypointIndex >= ag.waypoints.length;
  }

  private assignPathTo(
    ag: NpcAgent,
    world: VoxelGridReader,
    rawGoalX: number,
    rawGoalZ: number,
  ): void {
    const startGx = Math.floor(ag.pos.x);
    const startGz = Math.floor(ag.pos.z);
    const refY = Math.round(ag.pos.y);

    const safeGoal = findNearestWalkableTile(world, rawGoalX, rawGoalZ, refY, 4);
    if (!safeGoal) {
      ag.waypoints = [];
      ag.waypointIndex = 0;
      ag.activeGoal = null;
      ag.repathCooldown = 2.4;
      ag.stuckChecks++;
      if (ag.stuckChecks >= 2) {
        ag.isStuckFallback = true;
        ag.stuckFallbackTimer = 4.0;
        ag.stuckChecks = 0;
      }
      return;
    }

    const result = findVoxelGridPath(
      world,
      startGx,
      refY,
      startGz,
      safeGoal.x,
      safeGoal.z,
    );

    if (result.blocked || result.waypoints.length === 0) {
      ag.waypoints = [];
      ag.waypointIndex = 0;
      ag.activeGoal = null;
      ag.repathCooldown = 2.2;
      ag.stuckChecks++;
      if (ag.stuckChecks >= 2) {
        ag.isStuckFallback = true;
        ag.stuckFallbackTimer = 4.0;
        ag.stuckChecks = 0;
      }
      return;
    }

    ag.waypoints = result.waypoints;
    ag.waypointIndex = 0;
    ag.activeGoal = { x: rawGoalX, z: rawGoalZ };
    ag.repathCooldown = 1.3;
    ag.stuckChecks = 0;
    ag.isStuckFallback = false;
  }

  private followPathOrWait(
    ag: NpcAgent,
    world: VoxelGridReader,
    dt: number,
    speed: number,
  ): void {
    if (ag.waypointIndex >= ag.waypoints.length) {
      dampIdlePose(ag, dt);
      return;
    }

    const wp = ag.waypoints[ag.waypointIndex];

    // Live obstacle check: did player place a wall or dig a pit on the next tile?
    const liveWalkY = getWalkableYAt(world, wp.x, wp.z, ag.pos.y);
    if (liveWalkY === null || Math.abs(liveWalkY - ag.pos.y) > 1.35) {
      ag.waypoints = [];
      ag.waypointIndex = 0;
      ag.activeGoal = null;
      ag.repathCooldown = 0.15;
      dampIdlePose(ag, dt);
      return;
    }

    const targetX = wp.x + 0.5;
    const targetZ = wp.z + 0.5;
    const dx = targetX - ag.pos.x;
    const dz = targetZ - ag.pos.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.18) {
      ag.waypointIndex++;
      if (ag.waypointIndex >= ag.waypoints.length) {
        ag.waitTimer = 2.4 + Math.random() * 3.0;
      }
      return;
    }

    const stepDist = Math.min(dist, speed * dt);
    const nextX = ag.pos.x + (dx / dist) * stepDist;
    const nextZ = ag.pos.z + (dz / dist) * stepDist;

    // Final safety check before committing step
    const stepTileY = getWalkableYAt(
      world,
      Math.floor(nextX),
      Math.floor(nextZ),
      ag.pos.y,
    );
    if (stepTileY === null || Math.abs(stepTileY - ag.pos.y) > 1.35) {
      ag.waypoints = [];
      ag.waypointIndex = 0;
      ag.activeGoal = null;
      ag.repathCooldown = 0.2;
      dampIdlePose(ag, dt);
      return;
    }

    ag.pos.x = nextX;
    ag.pos.z = nextZ;
    ag.pos.y = THREE.MathUtils.damp(ag.pos.y, stepTileY, 14, dt);

    const desiredYaw = Math.atan2(dx, dz);
    ag.yaw = lerpAngle(ag.yaw, desiredYaw, Math.min(1, dt * 10));

    ag.walkPhase += dt * speed * 3.1;
    const swing = Math.sin(ag.walkPhase) * 0.42;
    ag.rig.leftLeg.rotation.x = swing;
    ag.rig.rightLeg.rotation.x = -swing;
    ag.rig.leftArm.rotation.x = -swing * 0.65;
    ag.rig.rightArm.rotation.x = swing * 0.65;

    // Progress watchdog
    ag.progressCheckTimer += dt;
    if (ag.progressCheckTimer >= 1.1) {
      ag.progressCheckTimer = 0;
      const moved = Math.hypot(ag.pos.x - ag.lastCheckX, ag.pos.z - ag.lastCheckZ);
      ag.lastCheckX = ag.pos.x;
      ag.lastCheckZ = ag.pos.z;
      if (moved < 0.2) {
        ag.stuckChecks++;
        ag.waypoints = [];
        ag.waypointIndex = 0;
        ag.activeGoal = null;
        ag.repathCooldown = 0.25;
        if (ag.stuckChecks >= 3) {
          ag.isStuckFallback = true;
          ag.stuckFallbackTimer = 4.0;
          ag.stuckChecks = 0;
        }
      } else {
        ag.stuckChecks = 0;
      }
    }
  }

  public getStatusSummaries(): Partial<Record<NPCId, NpcRuntimeSummary>> {
    const out: Partial<Record<NPCId, NpcRuntimeSummary>> = {};
    for (const ag of this.agents) {
      out[ag.id] = {
        id: ag.id,
        fsmState: ag.fsmState,
        assignedBuildingId: ag.assignedBuildingId,
        stateLabelFa: getFsmStateLabelFa(ag.fsmState),
        targetLabelFa:
          ag.fsmState === 'RETURN_TO_SHELTER' || ag.fsmState === 'REST_AT_SHELTER'
            ? 'سرای کارشناسان'
            : ag.stationAnchor.labelFa,
        isStuckFallback: ag.isStuckFallback,
      };
    }
    return out;
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function dampIdlePose(ag: NpcAgent, dt: number): void {
  ag.rig.leftLeg.rotation.x = THREE.MathUtils.damp(ag.rig.leftLeg.rotation.x, 0, 8, dt);
  ag.rig.rightLeg.rotation.x = THREE.MathUtils.damp(ag.rig.rightLeg.rotation.x, 0, 8, dt);
  ag.rig.leftArm.rotation.x = THREE.MathUtils.damp(ag.rig.leftArm.rotation.x, 0, 8, dt);
  ag.rig.rightArm.rotation.x = THREE.MathUtils.damp(ag.rig.rightArm.rotation.x, 0, 8, dt);
}

function syncRigTransform(ag: NpcAgent): void {
  ag.rig.root.position.copy(ag.pos);
  ag.rig.root.rotation.y = ag.yaw;
}
