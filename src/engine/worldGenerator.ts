import { PERSEPOLIS_DRAINAGE_CONFIG, SETTLEMENT_BUILDINGS } from '../data/worldContent';
import {
  BlockId,
  ClimatePhase,
  EarthenBlockRecord,
  EarthenCoatStatus,
  EngineeringChallengeState,
  MismatchRecord,
  PersepolisDrainageState,
  RegionId,
  SettlementBuildingId,
  SettlementBuildingState,
} from '../types/game';
import { CHUNK_SIZE, WORLD_HEIGHT, VoxelGridReader } from './chunkMesher';

export const WORLD_MIN = -64;
export const WORLD_MAX = 63;
export const CHUNK_MIN = -4;
export const CHUNK_MAX = 3;

export function keyXYZ(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function isEarthenBlockId(id: BlockId): boolean {
  return id === 'mud_brick';
}

export class VoxelWorld implements VoxelGridReader {
  private baseBlocks = new Map<string, BlockId>();
  private deltaBlocks = new Map<string, BlockId>();
  public protectedKeys = new Set<string>();
  public damagedKeys = new Set<string>();
  public restoredKeys = new Set<string>();
  public mismatchedKeys = new Set<string>();
  public earthenBlockKeys = new Set<string>();
  private earthenStates = new Map<string, EarthenBlockRecord>();
  private climatePhase: ClimatePhase = 'calm';
  public gateBarrierMap = new Map<RegionId, Array<[number, number, number]>>();
  public torchPositions: Array<[number, number, number]> = [];
  public columnCapitalPositions: Array<[number, number, number]> = [];
  public lamassuPositions: Array<{ pos: [number, number, number]; rotY: number }> = [];

  constructor() {
    this.generateBaseWorld();
  }

  public getBlock(x: number, y: number, z: number): BlockId {
    if (x < WORLD_MIN || x > WORLD_MAX || z < WORLD_MIN || z > WORLD_MAX || y < 0 || y >= WORLD_HEIGHT) {
      return 'air';
    }
    const k = keyXYZ(x, y, z);
    const d = this.deltaBlocks.get(k);
    if (d !== undefined) return d;
    return this.baseBlocks.get(k) ?? 'air';
  }

  public setBaseBlock(x: number, y: number, z: number, id: BlockId, isProtected = false): void {
    if (x < WORLD_MIN || x > WORLD_MAX || z < WORLD_MIN || z > WORLD_MAX || y < 0 || y >= WORLD_HEIGHT) {
      return;
    }
    const k = keyXYZ(x, y, z);
    if (id === 'air') {
      this.baseBlocks.delete(k);
    } else {
      this.baseBlocks.set(k, id);
    }
    if (!this.deltaBlocks.has(k)) {
      if (isEarthenBlockId(id)) {
        this.earthenBlockKeys.add(k);
      } else {
        this.earthenBlockKeys.delete(k);
      }
    }
    if (isProtected) {
      this.protectedKeys.add(k);
    }
    if (id === 'damaged_stone' || id === 'damaged_relief') {
      this.damagedKeys.add(k);
      this.protectedKeys.delete(k);
    }
    if (id === 'torch_brazier') {
      this.torchPositions.push([x, y, z]);
    }
  }

  public setDeltaBlock(x: number, y: number, z: number, id: BlockId): void {
    if (x < WORLD_MIN || x > WORLD_MAX || z < WORLD_MIN || z > WORLD_MAX || y < 0 || y >= WORLD_HEIGHT) {
      return;
    }
    const k = keyXYZ(x, y, z);
    this.deltaBlocks.set(k, id);
    if (id === 'air') {
      this.mismatchedKeys.delete(k);
    }
    if (isEarthenBlockId(id)) {
      this.earthenBlockKeys.add(k);
    } else {
      this.earthenBlockKeys.delete(k);
      this.earthenStates.delete(k);
    }
    if (id === 'torch_brazier') {
      this.torchPositions.push([x, y, z]);
    }
  }

  public getClimatePhase(): ClimatePhase {
    return this.climatePhase;
  }

  public setClimatePhase(phase: ClimatePhase): void {
    this.climatePhase = phase;
  }

  public isExposedBlock(x: number, y: number, z: number): boolean {
    return (
      this.getBlock(x, y + 1, z) === 'air' ||
      this.getBlock(x + 1, y, z) === 'air' ||
      this.getBlock(x - 1, y, z) === 'air' ||
      this.getBlock(x, y, z + 1) === 'air' ||
      this.getBlock(x, y, z - 1) === 'air'
    );
  }

  public getEarthenStatus(x: number, y: number, z: number): EarthenCoatStatus | null {
    if (!isEarthenBlockId(this.getBlock(x, y, z))) return null;
    const rec = this.earthenStates.get(keyXYZ(x, y, z));
    if (rec) return rec.status;
    return this.isExposedBlock(x, y, z) ? 'needs_coat' : null;
  }

  public getEarthenRecord(x: number, y: number, z: number): EarthenBlockRecord | undefined {
    return this.earthenStates.get(keyXYZ(x, y, z));
  }

  public setEarthenRecord(x: number, y: number, z: number, rec: EarthenBlockRecord | null): void {
    const k = keyXYZ(x, y, z);
    if (!rec) {
      this.earthenStates.delete(k);
    } else {
      this.earthenStates.set(k, rec);
    }
  }

  public getEarthenStatesRecord(): Record<string, EarthenBlockRecord> {
    const out: Record<string, EarthenBlockRecord> = {};
    this.earthenStates.forEach((v, k) => {
      out[k] = { ...v };
    });
    return out;
  }

  private getRegionForCoord(x: number, z: number): RegionId {
    if (x >= 22 && x <= 62 && z >= -60 && z <= -15) return 'persepolis';
    if (x >= -58 && x <= -24 && z >= -58 && z <= -24) return 'naqsh_e_jahan';
    if (x >= 24 && x <= 58 && z >= 24 && z <= 58) return 'bam';
    if (x >= -58 && x <= -24 && z >= 24 && z <= 58) return 'yazd';
    return 'settlement';
  }

  public computeEarthenStats(unlockedRegions: Set<RegionId>): {
    protectedCount: number;
    needsCoatCount: number;
    erodedCount: number;
  } {
    let protectedCount = 0;
    let needsCoatCount = 0;
    let erodedCount = 0;
    this.earthenBlockKeys.forEach((k) => {
      const [xs, ys, zs] = k.split(',');
      const x = Number(xs);
      const y = Number(ys);
      const z = Number(zs);
      if (!isEarthenBlockId(this.getBlock(x, y, z))) return;
      const reg = this.getRegionForCoord(x, z);
      if (reg !== 'settlement' && !unlockedRegions.has(reg)) return;
      if (!this.isExposedBlock(x, y, z)) return;
      const st = this.getEarthenStatus(x, y, z);
      if (st === 'protected_coat') protectedCount++;
      else if (st === 'eroded') erodedCount++;
      else if (st === 'needs_coat') needsCoatCount++;
    });
    return { protectedCount, needsCoatCount, erodedCount };
  }

  public applyStormWave(
    unlockedRegions: Set<RegionId>,
    cycleNumber: number,
    waveIndex: number,
  ): { erodedKeys: string[]; protectedCount: number } {
    const erodedKeys: string[] = [];
    let protectedCount = 0;
    const now = Date.now();

    this.earthenBlockKeys.forEach((k) => {
      const [xs, ys, zs] = k.split(',');
      const x = Number(xs);
      const y = Number(ys);
      const z = Number(zs);
      if (!isEarthenBlockId(this.getBlock(x, y, z))) return;

      const reg = this.getRegionForCoord(x, z);
      if (reg !== 'settlement' && !unlockedRegions.has(reg)) return;
      if (!this.isExposedBlock(x, y, z)) return;

      const cur = this.earthenStates.get(k);
      const status: EarthenCoatStatus = cur?.status ?? 'needs_coat';

      if (status === 'protected_coat') {
        protectedCount++;
        return;
      }

      if (status === 'needs_coat') {
        const isRoof = this.getBlock(x, y + 1, z) === 'air';
        const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + cycleNumber * 19.3 + waveIndex * 7.1));
        const threshold = isRoof ? 0.42 : 0.62;
        if (hash > threshold) {
          this.earthenStates.set(k, {
            status: 'eroded',
            coatDurability: 0,
            updatedAt: now,
          });
          erodedKeys.push(k);
        }
      }
    });

    return { erodedKeys, protectedCount };
  }

  public decayCoatsAfterStorm(): number {
    let expiredCount = 0;
    const now = Date.now();
    this.earthenStates.forEach((rec, k) => {
      if (rec.status !== 'protected_coat') return;
      const nextDur = rec.coatDurability - 1;
      if (nextDur <= 0) {
        this.earthenStates.set(k, {
          status: 'needs_coat',
          coatDurability: 0,
          updatedAt: now,
        });
        expiredCount++;
      } else {
        this.earthenStates.set(k, {
          ...rec,
          coatDurability: nextDur,
          updatedAt: now,
        });
      }
    });
    return expiredCount;
  }

  public isProtected(x: number, y: number, z: number): boolean {
    return this.protectedKeys.has(keyXYZ(x, y, z));
  }

  public isRestored(x: number, y: number, z: number): boolean {
    return this.restoredKeys.has(keyXYZ(x, y, z));
  }

  public isMismatched(x: number, y: number, z: number): boolean {
    return this.mismatchedKeys.has(keyXYZ(x, y, z));
  }

  public setMismatchedKey(x: number, y: number, z: number, mismatched: boolean): void {
    const k = keyXYZ(x, y, z);
    if (mismatched) {
      this.mismatchedKeys.add(k);
    } else {
      this.mismatchedKeys.delete(k);
    }
  }

  public isDamaged(x: number, y: number, z: number): boolean {
    const k = keyXYZ(x, y, z);
    const b = this.getBlock(x, y, z);
    if (this.mismatchedKeys.has(k)) return false;
    return b === 'damaged_stone' || b === 'damaged_relief' || (this.damagedKeys.has(k) && !this.restoredKeys.has(k));
  }

  public restoreBlock(x: number, y: number, z: number, replacementBlock?: BlockId): boolean {
    return this.applyMonumentIntervention(x, y, z, replacementBlock, true);
  }

  public applyMonumentIntervention(
    x: number,
    y: number,
    z: number,
    replacementBlock: BlockId | undefined,
    isAuthentic: boolean,
  ): boolean {
    const k = keyXYZ(x, y, z);
    const cur = this.getBlock(x, y, z);
    const isMonumentSlot =
      cur === 'damaged_stone' || cur === 'damaged_relief' || this.mismatchedKeys.has(k);
    if (!isMonumentSlot) return false;

    const replacement: BlockId =
      replacementBlock ?? (cur === 'damaged_relief' ? 'persian_pattern' : 'achaemenid_stone');
    this.setDeltaBlock(x, y, z, replacement);
    this.protectedKeys.add(k);
    if (isAuthentic) {
      this.mismatchedKeys.delete(k);
      this.restoredKeys.add(k);
    } else {
      this.restoredKeys.delete(k);
      this.mismatchedKeys.add(k);
    }
    return true;
  }

  public correctZoneMismatchBlock(x: number, y: number, z: number, replacementBlock: BlockId): boolean {
    const k = keyXYZ(x, y, z);
    if (!this.mismatchedKeys.has(k)) return false;
    this.mismatchedKeys.delete(k);
    this.setDeltaBlock(x, y, z, replacementBlock);
    return true;
  }

  public getDeltasRecord(): Record<string, BlockId> {
    const rec: Record<string, BlockId> = {};
    this.deltaBlocks.forEach((v, k) => {
      rec[k] = v;
    });
    return rec;
  }

  public applySavedState(
    deltas: Record<string, BlockId>,
    restored: string[],
    unlockedRegions: RegionId[],
    settlementBuildings: Record<SettlementBuildingId, SettlementBuildingState>,
    earthenStates?: Record<string, EarthenBlockRecord>,
    climatePhase?: ClimatePhase,
    mismatchedBlocks?: Record<string, MismatchRecord>,
    engineering?: EngineeringChallengeState,
  ): void {
    this.deltaBlocks.clear();
    this.restoredKeys.clear();
    this.mismatchedKeys.clear();
    this.earthenStates.clear();
    this.earthenBlockKeys.clear();

    this.baseBlocks.forEach((b, k) => {
      if (isEarthenBlockId(b)) this.earthenBlockKeys.add(k);
    });

    Object.entries(deltas).forEach(([k, v]) => {
      this.deltaBlocks.set(k, v);
      if (isEarthenBlockId(v)) this.earthenBlockKeys.add(k);
      else this.earthenBlockKeys.delete(k);
    });
    restored.forEach((k) => {
      this.restoredKeys.add(k);
      this.protectedKeys.add(k);
    });
    if (mismatchedBlocks) {
      Object.entries(mismatchedBlocks).forEach(([k, rec]) => {
        this.mismatchedKeys.add(k);
        if (rec.origin === 'restoration') {
          this.protectedKeys.add(k);
        }
      });
    }
    if (earthenStates) {
      Object.entries(earthenStates).forEach(([k, v]) => {
        this.earthenStates.set(k, { ...v });
      });
    }
    this.climatePhase = climatePhase ?? 'calm';
    this.syncRegionGates(unlockedRegions);
    this.syncSettlementBuildings(settlementBuildings);
    if (engineering) {
      this.syncPersepolisDrainageState(engineering.persepolisDrainage);
    }
  }

  public syncPersepolisDrainageState(state: PersepolisDrainageState): void {
    const cfg = PERSEPOLIS_DRAINAGE_CONFIG;
    const { channelX: cx, channelY: cy } = cfg;

    // 1. Upstream inlet & overflow puddles next to Apadana plinth
    this.setBaseBlock(cx, cy, -30, 'water_source', true);
    for (const puddle of cfg.puddleCoords) {
      this.deltaBlocks.delete(keyXYZ(puddle.x, puddle.y, puddle.z));
      this.setBaseBlock(
        puddle.x,
        puddle.y,
        puddle.z,
        state.completed ? 'achaemenid_stone' : 'water_source',
        true,
      );
    }

    // 2. Lining slot (51, 7, -26): sync placed stone/material or open breach
    const slot = cfg.liningSlot;
    this.mismatchedKeys.delete(slot.key);
    if (state.liningPlaced && state.liningBlockId) {
      this.deltaBlocks.set(slot.key, state.liningBlockId);
      if (state.completed) {
        this.protectedKeys.add(slot.key);
      } else {
        this.protectedKeys.delete(slot.key);
      }
    } else {
      this.deltaBlocks.delete(slot.key);
      this.protectedKeys.delete(slot.key);
      this.setBaseBlock(slot.x, slot.y, slot.z, 'air', false);
    }

    // 3. Channel body & silt nodes
    if (state.completed) {
      for (const z of cfg.channelZs) {
        this.deltaBlocks.delete(keyXYZ(cx, cy, z));
        this.setBaseBlock(cx, cy, z, 'water_source', true);
      }
      for (const sp of cfg.spoutWaterfall) {
        this.deltaBlocks.delete(keyXYZ(sp.x, sp.y, sp.z));
        this.setBaseBlock(sp.x, sp.y, sp.z, 'water_source', true);
      }
      return;
    }

    // Incomplete state: upstream pooled water at -29, open trench & silt blockages
    this.deltaBlocks.delete(keyXYZ(cx, cy, -29));
    this.setBaseBlock(cx, cy, -29, 'water_source', true);

    for (const z of [-27, -26, -25, -23, -22]) {
      const k = keyXYZ(cx, cy, z);
      this.protectedKeys.delete(k);
      this.setBaseBlock(cx, cy, z, 'air', false);
    }

    for (const silt of cfg.siltNodes) {
      const cleared = state.clearedSiltKeys.includes(silt.key);
      this.protectedKeys.delete(silt.key);
      this.deltaBlocks.delete(silt.key);
      this.setBaseBlock(silt.x, silt.y, silt.z, cleared ? 'air' : 'soil', false);
    }

    for (const sp of cfg.spoutWaterfall) {
      const k = keyXYZ(sp.x, sp.y, sp.z);
      this.protectedKeys.delete(k);
      this.deltaBlocks.delete(k);
      this.setBaseBlock(sp.x, sp.y, sp.z, 'air', false);
    }
  }

  public syncRegionGates(unlockedRegions: RegionId[]): void {
    const unlockSet = new Set(unlockedRegions);
    this.gateBarrierMap.forEach((coords, regionId) => {
      const unlocked = unlockSet.has(regionId);
      for (const [x, y, z] of coords) {
        this.setBaseBlock(x, y, z, unlocked ? 'air' : 'region_barrier', !unlocked);
      }
    });
  }

  public syncSettlementBuildings(buildings: Record<SettlementBuildingId, SettlementBuildingState>): void {
    for (const def of SETTLEMENT_BUILDINGS) {
      const st = buildings[def.id];
      const level = st ? st.level : 0;
      this.buildSettlementStructure(def.id, def.plotCenter.x, def.plotCenter.z, level);
    }
  }

  public buildSettlementStructure(
    id: SettlementBuildingId,
    cx: number,
    cz: number,
    level: number,
  ): void {
    const baseY = 3;
    // Clear interior up to y = 10 first (only within plot footprint)
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        this.setBaseBlock(cx + dx, baseY, cz + dz, level === 0 ? 'cobble_path' : 'sandstone', true);
        for (let dy = 1; dy <= 7; dy++) {
          this.setBaseBlock(cx + dx, baseY + dy, cz + dz, 'air', false);
        }
      }
    }

    if (level === 0) {
      // Corner foundation markers
      const corners: Array<[number, number]> = [
        [-3, -3],
        [3, -3],
        [-3, 3],
        [3, 3],
      ];
      for (const [dx, dz] of corners) {
        this.setBaseBlock(cx + dx, baseY + 1, cz + dz, 'mud_brick', true);
      }
      return;
    }

    const wallMat: BlockId =
      id === 'archaeology_center' || id === 'research_center'
        ? 'achaemenid_stone'
        : id === 'workshop' || id === 'restoration_workshop'
          ? 'traditional_brick'
          : 'mud_brick';
    const accentMat: BlockId =
      id === 'research_center' || id === 'marketplace'
        ? 'turquoise_tile'
        : id === 'archaeology_center'
          ? 'persian_pattern'
          : 'wood';

    const height = 2 + level; // level 1 -> 3, level 2 -> 4, level 3 -> 5
    for (let dy = 1; dy <= height; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        for (let dz = -3; dz <= 3; dz++) {
          const isEdge = Math.abs(dx) === 3 || Math.abs(dz) === 3;
          if (!isEdge) continue;
          // Leave doorway facing center (toward 0,0)
          const doorSideZ = cz < 0 ? 3 : -3;
          if (dy <= 2 && Math.abs(dx) <= 1 && dz === doorSideZ) continue;
          // Windows at dy === 2
          if (dy === 2 && (dx === 0 || dz === 0) && dz !== doorSideZ) continue;

          const mat =
            (Math.abs(dx) === 3 && Math.abs(dz) === 3) || dy === height
              ? accentMat
              : wallMat;
          this.setBaseBlock(cx + dx, baseY + dy, cz + dz, mat, true);
        }
      }
    }

    // Roof
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        const isBorder = Math.abs(dx) === 3 || Math.abs(dz) === 3;
        const roofMat: BlockId =
          level >= 2 && isBorder ? 'turquoise_tile' : level >= 3 ? 'marble' : 'wood';
        this.setBaseBlock(cx + dx, baseY + height + 1, cz + dz, roofMat, true);
      }
    }

    // Torch at doorway
    const torchZ = cz < 0 ? cz + 4 : cz - 4;
    this.setBaseBlock(cx + 2, baseY + 1, torchZ, 'torch_brazier', true);
    if (level >= 2) {
      this.setBaseBlock(cx - 2, baseY + 1, torchZ, 'torch_brazier', true);
    }
  }

  private fillBox(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    id: BlockId,
    isProtected = false,
  ): void {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) {
          this.setBaseBlock(x, y, z, id, isProtected);
        }
      }
    }
  }

  private terrainHeightAt(x: number, z: number): number {
    // Keep settlement & main avenues flat at y=3
    const distCenter = Math.hypot(x, z);
    if (distCenter < 24) return 3;
    // Persepolis zone base terrain
    if (x >= 20 && x <= 63 && z >= -63 && z <= -12) {
      // Mount Rahmat backdrop rises steeply on far north/east
      if (z < -53 || x > 58) {
        const ridge =
          Math.max(0, -53 - z) * 1.15 +
          Math.max(0, x - 58) * 1.25 +
          Math.sin(x * 0.25) * 1.4 +
          Math.cos(z * 0.25) * 1.2;
        return Math.min(24, 4 + Math.floor(ridge));
      }
      return 3;
    }
    // Regional plazas flat
    if (
      (x >= -56 && x <= -24 && z >= -56 && z <= -24) ||
      (x >= 24 && x <= 56 && z >= 24 && z <= 56) ||
      (x >= -56 && x <= -24 && z >= 24 && z <= 56)
    ) {
      return 3;
    }

    // Gentle rolling Iranian foothills & river valley on west
    const wave =
      Math.sin(x * 0.08) * Math.cos(z * 0.08) * 1.6 +
      Math.sin(x * 0.17 + z * 0.13) * 0.8;
    const edgeRise = Math.max(0, (Math.max(Math.abs(x), Math.abs(z)) - 52) * 0.55);
    return THREE_CLAMP_INT(3 + Math.round(wave + edgeRise), 2, 16);
  }

  private generateBaseWorld(): void {
    // 1. Base terrain, bedrock, river oasis, quarries, cypress trees
    for (let x = WORLD_MIN; x <= WORLD_MAX; x++) {
      for (let z = WORLD_MIN; z <= WORLD_MAX; z++) {
        const h = this.terrainHeightAt(x, z);

        // Western oasis stream (x around -21..-18, z -16..18)
        const isRiver = x >= -21 && x <= -18 && z >= -18 && z <= 20;

        for (let y = 0; y <= h; y++) {
          if (y === 0) {
            this.setBaseBlock(x, y, z, 'raw_stone');
          } else if (y < h - 1) {
            // Copper ore veins in north-east foothills & southern hills
            const oreNoise = Math.abs(Math.sin(x * 1.3 + y * 2.1 + z * 0.9));
            if ((x > 14 || z < -30) && y >= 2 && oreNoise > 0.93) {
              this.setBaseBlock(x, y, z, 'copper_ore');
            } else {
              this.setBaseBlock(x, y, z, y <= 2 ? 'raw_stone' : 'soil');
            }
          } else if (y === h - 1) {
            if (isRiver) {
              this.setBaseBlock(x, y, z, 'clay');
            } else if (h >= 7) {
              this.setBaseBlock(x, y, z, 'raw_stone');
            } else if (x > 20 && z > 15) {
              this.setBaseBlock(x, y, z, 'sand');
            } else {
              this.setBaseBlock(x, y, z, 'soil');
            }
          } else {
            // Surface block
            if (isRiver) {
              this.setBaseBlock(x, y, z, 'water_source');
            } else if (h >= 7) {
              this.setBaseBlock(x, y, z, (x + z) % 3 === 0 ? 'sandstone' : 'raw_stone');
            } else if (x > 22 && z > 18) {
              this.setBaseBlock(x, y, z, 'sand');
            } else if (Math.abs(x + 17) <= 1 && z >= -16 && z <= 18) {
              this.setBaseBlock(x, y, z, z % 2 === 0 ? 'clay' : 'sand');
            } else {
              this.setBaseBlock(x, y, z, 'grass_steppe');
            }
          }
        }
      }
    }

    // 2. Natural Resource Quarries & Cypress Groves (clearly harvestable!)
    // Limestone & copper quarry west of Persepolis (x: 15..20, z: -42..-30)
    this.fillBox(15, 4, -42, 19, 5, -35, 'raw_stone');
    this.setBaseBlock(16, 6, -38, 'raw_stone');
    this.setBaseBlock(17, 5, -37, 'copper_ore');
    this.setBaseBlock(18, 4, -36, 'copper_ore');
    this.setBaseBlock(16, 4, -40, 'sandstone');
    this.setBaseBlock(17, 4, -41, 'sandstone');

    // Clay & sand pit near river bank (x: -17..-15, z: -6..8)
    this.fillBox(-17, 3, -5, -16, 3, 2, 'clay');
    this.fillBox(-17, 3, 3, -16, 3, 8, 'sand');

    // Harvestable Cypress & Fruit trees around outer settlement & oasis
    const treeCoords: Array<[number, number]> = [
      [-15, -14],
      [-15, 14],
      [-25, -8],
      [-26, 8],
      [-24, 16],
      [14, 15],
      [16, -12],
      [-8, 22],
      [10, 22],
      [-10, -24],
    ];
    for (const [tx, tz] of treeCoords) {
      const ground = this.terrainHeightAt(tx, tz);
      for (let dy = 1; dy <= 4; dy++) {
        this.setBaseBlock(tx, ground + dy, tz, 'wood');
      }
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          this.setBaseBlock(tx + dx, ground + 4, tz + dz, 'foliage');
          if (Math.abs(dx) + Math.abs(dz) <= 1) {
            this.setBaseBlock(tx + dx, ground + 5, tz + dz, 'foliage');
          }
        }
      }
      this.setBaseBlock(tx, ground + 6, tz, 'foliage');
    }

    // 3. Central Settlement Plaza, Fountain, Roads, and Starter Shelter
    this.fillBox(-5, 3, -5, 5, 3, 5, 'cobble_path', true);
    this.fillBox(-2, 3, -2, 2, 3, 2, 'marble', true);
    // Central Turquoise Water Basin (حوض آبادی)
    this.fillBox(-1, 4, -1, 1, 4, 1, 'turquoise_tile', true);
    this.setBaseBlock(0, 4, 0, 'water_source', true);

    // Ceremonial road to Persepolis (from (5,3,-5) to (25,3,-24))
    for (let i = 0; i <= 20; i++) {
      const rx = 5 + i;
      const rz = -5 - i;
      this.fillBox(rx - 1, 3, rz - 1, rx + 1, 3, rz + 1, 'cobble_path', true);
    }
    // Roads toward NW (Naqsh-e Jahan), SE (Bam), SW (Yazd)
    for (let i = 5; i <= 26; i++) {
      this.fillBox(-i, 3, -i, -i + 1, 3, -i + 1, 'cobble_path', true);
      this.fillBox(i, 3, i, i + 1, 3, i + 1, 'cobble_path', true);
      this.fillBox(-i, 3, i, -i + 1, 3, i + 1, 'cobble_path', true);
    }

    // Settlement lighting braziers
    const settlementTorches: Array<[number, number]> = [
      [-4, -4],
      [4, -4],
      [-4, 4],
      [4, 4],
      [14, -14],
      [21, -21],
    ];
    for (const [tx, tz] of settlementTorches) {
      this.setBaseBlock(tx, 4, tz, 'torch_brazier', true);
    }

    // Starter Traditional Mudbrick Veranda / Earthen Shelter (x: -9..-6, z: -3..0)
    // Provides an immediate, authentic mudbrick roof & walls in the central settlement for Kahgel protection!
    this.fillBox(-9, 3, -3, -6, 3, 0, 'sandstone', true);
    for (let y = 4; y <= 5; y++) {
      for (let x = -9; x <= -6; x++) {
        for (let z = -3; z <= 0; z++) {
          const isEdge = x === -9 || x === -6 || z === -3 || z === 0;
          if (!isEdge) continue;
          // Open archway facing east toward central plaza (x === -6, z === -2..-1)
          if (x === -6 && (z === -2 || z === -1)) continue;
          this.setBaseBlock(x, y, z, 'mud_brick', true);
        }
      }
    }
    this.fillBox(-9, 6, -3, -6, 6, 0, 'mud_brick', true);

    // 4. PERSEPOLIS (تخت جمشید) — Protected National Heritage Zone
    this.buildPersepolis();

    // 5. Unlockable Regional Sanctuaries + Region Barrier Gates
    this.buildNaqshEJahanSector();
    this.buildBamSector();
    this.buildYazdSector();

    // Initial empty settlement plots
    for (const b of SETTLEMENT_BUILDINGS) {
      this.buildSettlementStructure(b.id, b.plotCenter.x, b.plotCenter.z, 0);
    }
  }

  private buildPersepolis(): void {
    // Elevated Stone Terrace (Takht / صفه تخت جمشید) at y = 4..8
    // Main platform x: 28..56, z: -50..-22
    this.fillBox(28, 4, -50, 56, 8, -22, 'achaemenid_stone', true);
    // Decorative perimeter cornice
    for (let x = 28; x <= 56; x++) {
      this.setBaseBlock(x, 8, -22, x % 3 === 0 ? 'persian_pattern' : 'achaemenid_stone', true);
      this.setBaseBlock(x, 8, -50, x % 3 === 0 ? 'persian_pattern' : 'achaemenid_stone', true);
    }
    for (let z = -50; z <= -22; z++) {
      this.setBaseBlock(28, 8, z, z % 3 === 0 ? 'persian_pattern' : 'achaemenid_stone', true);
      this.setBaseBlock(56, 8, z, z % 3 === 0 ? 'persian_pattern' : 'achaemenid_stone', true);
    }

    // Monumental Entrance Double Staircase (پلکان ورودی بزرگ) at x: 24..28, z: -29..-21
    // Climbs from ground y=3 up to terrace y=8
    for (let step = 0; step < 5; step++) {
      const sx = 24 + step;
      const sy = 4 + step;
      this.fillBox(sx, 4, -28, sx, sy, -22, 'sandstone', true);
      this.setBaseBlock(sx, sy + 1, -29, 'achaemenid_stone', true);
      this.setBaseBlock(sx, sy + 1, -21, 'achaemenid_stone', true);
    }
    // Staircase landing extension at x: 23..28
    this.fillBox(22, 3, -29, 25, 3, -21, 'cobble_path', true);

    // Gate of All Nations (دروازه ملل) at x: 30..35, z: -29..-22, floor y=8
    // Four tall columns + side stone jambs + lintel arch
    this.fillBox(30, 9, -29, 30, 14, -28, 'achaemenid_stone', true);
    this.fillBox(30, 9, -23, 30, 14, -22, 'achaemenid_stone', true);
    this.fillBox(35, 9, -29, 35, 14, -28, 'achaemenid_stone', true);
    this.fillBox(35, 9, -23, 35, 14, -22, 'achaemenid_stone', true);
    // Arch lintels
    this.fillBox(30, 14, -29, 35, 15, -28, 'achaemenid_stone', true);
    this.fillBox(30, 14, -23, 35, 15, -22, 'achaemenid_stone', true);
    this.fillBox(30, 15, -28, 30, 15, -23, 'persian_pattern', true);
    this.fillBox(35, 15, -28, 35, 15, -23, 'persian_pattern', true);
    // Two interior columns of Gate of All Nations
    for (let y = 9; y <= 14; y++) {
      this.setBaseBlock(32, y, -27, 'marble', true);
      this.setBaseBlock(32, y, -24, 'marble', true);
    }
    // Winged Bull (Lamassu) composite prop positions flanking Gate of All Nations
    this.lamassuPositions.push(
      { pos: [29.4, 9, -27.4], rotY: -Math.PI / 2 },
      { pos: [29.4, 9, -23.6], rotY: -Math.PI / 2 },
    );

    // Apadana Palace (کاخ آپادانا) raised plinth at x: 38..54, z: -48..-32, y = 9
    this.fillBox(38, 9, -48, 54, 9, -32, 'marble', true);
    // Relief frieze border wall along southern/western face of Apadana
    for (let x = 38; x <= 54; x++) {
      if (x >= 44 && x <= 48) continue; // grand portal opening
      this.setBaseBlock(x, 10, -32, 'persian_pattern', true);
    }
    for (let z = -48; z <= -32; z++) {
      if (z >= -41 && z <= -37) continue;
      this.setBaseBlock(38, 10, z, 'persian_pattern', true);
    }

    // Tall fluted Achaemenid Stone Columns in Apadana Hall (4x4 grid)
    const colXs = [41, 45, 49, 53];
    const colZs = [-46, -42, -38, -34];
    for (const cx of colXs) {
      for (const cz of colZs) {
        for (let y = 10; y <= 16; y++) {
          this.setBaseBlock(cx, y, cz, y === 10 ? 'marble' : 'achaemenid_stone', true);
        }
        // Store top coordinate for composite 3D double-headed bull capital
        this.columnCapitalPositions.push([cx + 0.5, 17, cz + 0.5]);
      }
    }

    // Persepolis torches for night visibility
    this.setBaseBlock(28, 9, -29, 'torch_brazier', true);
    this.setBaseBlock(28, 9, -22, 'torch_brazier', true);
    this.setBaseBlock(38, 10, -32, 'torch_brazier', true);
    this.setBaseBlock(54, 10, -32, 'torch_brazier', true);
    this.setBaseBlock(38, 10, -48, 'torch_brazier', true);
    this.setBaseBlock(54, 10, -48, 'torch_brazier', true);

    // Damaged historical blocks that the player can RESTORE (not destroy!)
    this.setBaseBlock(40, 10, -32, 'damaged_relief', false);
    this.setBaseBlock(50, 10, -32, 'damaged_relief', false);
    this.setBaseBlock(38, 10, -44, 'damaged_stone', false);
    this.setBaseBlock(33, 9, -22, 'damaged_stone', false);

    // Interactive Ancient Engineering: Persepolis Stone Drainage Conduit (x = 51, y = 8, z = -30..-22)
    this.syncPersepolisDrainageState({
      clearedSiltKeys: [],
      liningPlaced: false,
      liningMaterialValid: false,
      sluiceGateOpen: false,
      completed: false,
    });
  }

  private createRegionGate(
    regionId: RegionId,
    gx: number,
    gz: number,
    axis: 'x' | 'z',
  ): void {
    const coords: Array<[number, number, number]> = [];
    for (let i = -2; i <= 2; i++) {
      const px = axis === 'x' ? gx + i : gx;
      const pz = axis === 'z' ? gz + i : gz;
      if (Math.abs(i) === 2) {
        for (let y = 4; y <= 7; y++) {
          this.setBaseBlock(px, y, pz, 'achaemenid_stone', true);
        }
        this.setBaseBlock(px, 8, pz, 'turquoise_tile', true);
      } else {
        for (let y = 4; y <= 6; y++) {
          coords.push([px, y, pz]);
          this.setBaseBlock(px, y, pz, 'region_barrier', true);
        }
        this.setBaseBlock(px, 7, pz, 'persian_pattern', true);
      }
    }
    this.gateBarrierMap.set(regionId, coords);
  }

  private buildNaqshEJahanSector(): void {
    // NW sector (-48..-30, -48..-30)
    this.fillBox(-48, 3, -48, -30, 3, -30, 'cobble_path', true);
    this.fillBox(-44, 4, -44, -34, 4, -34, 'turquoise_tile', true);
    this.fillBox(-40, 4, -40, -38, 4, -38, 'water_source', true);
    // Safavid Pavilion Arcade
    for (const px of [-44, -34]) {
      for (const pz of [-44, -34]) {
        for (let y = 5; y <= 9; y++) {
          this.setBaseBlock(px, y, pz, 'turquoise_tile', true);
        }
      }
    }
    this.fillBox(-44, 10, -44, -34, 10, -34, 'turquoise_tile', true);
    this.fillBox(-41, 11, -41, -37, 11, -37, 'turquoise_tile', true);
    this.setBaseBlock(-39, 12, -39, 'persian_pattern', true);
    this.setBaseBlock(-33, 4, -33, 'torch_brazier', true);
    this.setBaseBlock(-34, 6, -34, 'damaged_relief', false);
    this.createRegionGate('naqsh_e_jahan', -25, -25, 'x');
  }

  private buildBamSector(): void {
    // SE sector (30..50, 30..50)
    this.fillBox(30, 3, 30, 50, 3, 50, 'sandstone', true);
    // Mudbrick citadel perimeter walls & corner towers
    for (let x = 32; x <= 48; x++) {
      for (let z = 32; z <= 48; z++) {
        const edge = x === 32 || x === 48 || z === 32 || z === 48;
        if (!edge) continue;
        if (x >= 38 && x <= 42 && z === 32) continue; // entrance
        const isTower = (x <= 33 || x >= 47) && (z <= 33 || z >= 47);
        const topY = isTower ? 9 : 7;
        for (let y = 4; y <= topY; y++) {
          this.setBaseBlock(x, y, z, 'mud_brick', true);
        }
      }
    }
    this.fillBox(38, 4, 38, 42, 6, 42, 'mud_brick', true);
    this.setBaseBlock(37, 5, 32, 'damaged_stone', false);
    this.setBaseBlock(37, 4, 31, 'torch_brazier', true);
    this.setBaseBlock(43, 4, 31, 'torch_brazier', true);
    this.createRegionGate('bam', 25, 25, 'x');
  }

  private buildYazdSector(): void {
    // SW sector (-48..-30, 30..48)
    this.fillBox(-48, 3, 30, -30, 3, 48, 'sandstone', true);
    // Historic Yazd house + Badgir (Windcatcher tower)
    this.fillBox(-44, 4, 34, -36, 7, 42, 'mud_brick', true);
    // Hollow entrance
    this.fillBox(-41, 4, 34, -39, 6, 34, 'air', false);
    this.fillBox(-42, 4, 36, -38, 6, 40, 'air', false);
    // Badgir tower rising above roof
    for (let y = 8; y <= 13; y++) {
      this.setBaseBlock(-42, y, 36, 'mud_brick', true);
      this.setBaseBlock(-38, y, 36, 'mud_brick', true);
      this.setBaseBlock(-42, y, 40, 'mud_brick', true);
      this.setBaseBlock(-38, y, 40, 'mud_brick', true);
      if (y === 13) {
        this.fillBox(-42, y, 36, -38, y, 40, 'traditional_brick', true);
      }
    }
    this.setBaseBlock(-35, 4, 33, 'torch_brazier', true);
    this.createRegionGate('yazd', -25, 25, 'x');
  }
}

function THREE_CLAMP_INT(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function worldCoordToChunk(v: number): number {
  return Math.floor(v / CHUNK_SIZE);
}
