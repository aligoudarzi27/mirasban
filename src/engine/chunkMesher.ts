import * as THREE from 'three';
import { BlockId, ClimatePhase, EarthenCoatStatus } from '../types/game';
import { ATLAS_GRID, FaceDir, getEarthenTileIndex, getTileIndex } from './voxelTextures';

export const CHUNK_SIZE = 16;
export const WORLD_HEIGHT = 32;

export interface VoxelGridReader {
  getBlock(x: number, y: number, z: number): BlockId;
  getEarthenStatus?(x: number, y: number, z: number): EarthenCoatStatus | null;
  getClimatePhase?(): ClimatePhase;
  isMismatched?(x: number, y: number, z: number): boolean;
}

interface FaceDef {
  dir: [number, number, number];
  faceType: FaceDir;
  corners: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  // Neighbor offsets for corner AO computation: [side1, side2, corner]
  aoOffsets: Array<[[number, number, number], [number, number, number], [number, number, number]]>;
  shade: number;
}

// CCW outward-facing quads
const FACES: FaceDef[] = [
  // +Y (top)
  {
    dir: [0, 1, 0],
    faceType: 'top',
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
    aoOffsets: [
      [[-1, 1, 0], [0, 1, 1], [-1, 1, 1]],
      [[1, 1, 0], [0, 1, 1], [1, 1, 1]],
      [[1, 1, 0], [0, 1, -1], [1, 1, -1]],
      [[-1, 1, 0], [0, 1, -1], [-1, 1, -1]],
    ],
    shade: 1.0,
  },
  // -Y (bottom)
  {
    dir: [0, -1, 0],
    faceType: 'bottom',
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
    aoOffsets: [
      [[-1, -1, 0], [0, -1, -1], [-1, -1, -1]],
      [[1, -1, 0], [0, -1, -1], [1, -1, -1]],
      [[1, -1, 0], [0, -1, 1], [1, -1, 1]],
      [[-1, -1, 0], [0, -1, 1], [-1, -1, 1]],
    ],
    shade: 0.65,
  },
  // +X (east)
  {
    dir: [1, 0, 0],
    faceType: 'side',
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
    aoOffsets: [
      [[1, -1, 0], [1, 0, 1], [1, -1, 1]],
      [[1, -1, 0], [1, 0, -1], [1, -1, -1]],
      [[1, 1, 0], [1, 0, -1], [1, 1, -1]],
      [[1, 1, 0], [1, 0, 1], [1, 1, 1]],
    ],
    shade: 0.88,
  },
  // -X (west)
  {
    dir: [-1, 0, 0],
    faceType: 'side',
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    aoOffsets: [
      [[-1, -1, 0], [-1, 0, -1], [-1, -1, -1]],
      [[-1, -1, 0], [-1, 0, 1], [-1, -1, 1]],
      [[-1, 1, 0], [-1, 0, 1], [-1, 1, 1]],
      [[-1, 1, 0], [-1, 0, -1], [-1, 1, -1]],
    ],
    shade: 0.84,
  },
  // +Z (south)
  {
    dir: [0, 0, 1],
    faceType: 'side',
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
    aoOffsets: [
      [[-1, 0, 1], [0, -1, 1], [-1, -1, 1]],
      [[1, 0, 1], [0, -1, 1], [1, -1, 1]],
      [[1, 0, 1], [0, 1, 1], [1, 1, 1]],
      [[-1, 0, 1], [0, 1, 1], [-1, 1, 1]],
    ],
    shade: 0.94,
  },
  // -Z (north)
  {
    dir: [0, 0, -1],
    faceType: 'side',
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
    aoOffsets: [
      [[1, 0, -1], [0, -1, -1], [1, -1, -1]],
      [[-1, 0, -1], [0, -1, -1], [-1, -1, -1]],
      [[-1, 0, -1], [0, 1, -1], [-1, 1, -1]],
      [[1, 0, -1], [0, 1, -1], [1, 1, -1]],
    ],
    shade: 0.8,
  },
];

const UV_QUAD: [[number, number], [number, number], [number, number], [number, number]] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

export function isTransparentBlock(id: BlockId): boolean {
  return id === 'air' || id === 'water_source' || id === 'region_barrier';
}

export function isSolidBlock(id: BlockId): boolean {
  return id !== 'air' && id !== 'water_source';
}

function isOpaqueForAO(id: BlockId): number {
  return isTransparentBlock(id) ? 0 : 1;
}

export interface ChunkGeometries {
  opaque: THREE.BufferGeometry | null;
  translucent: THREE.BufferGeometry | null;
}

export function buildChunkGeometry(
  world: VoxelGridReader,
  chunkX: number,
  chunkZ: number,
): ChunkGeometries {
  const startX = chunkX * CHUNK_SIZE;
  const startZ = chunkZ * CHUNK_SIZE;

  const opPos: number[] = [];
  const opNorm: number[] = [];
  const opUv: number[] = [];
  const opCol: number[] = [];
  const opIdx: number[] = [];

  const trPos: number[] = [];
  const trNorm: number[] = [];
  const trUv: number[] = [];
  const trCol: number[] = [];
  const trIdx: number[] = [];

  const pad = 0.0015;
  const tileSpan = 1 / ATLAS_GRID;
  const climatePhase: ClimatePhase = world.getClimatePhase?.() ?? 'calm';

  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    const wx = startX + lx;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wz = startZ + lz;
      for (let wy = 0; wy < WORLD_HEIGHT; wy++) {
        const blockId = world.getBlock(wx, wy, wz);
        if (blockId === 'air') continue;

        const isTranslucent = blockId === 'water_source' || blockId === 'region_barrier';
        const posArr = isTranslucent ? trPos : opPos;
        const normArr = isTranslucent ? trNorm : opNorm;
        const uvArr = isTranslucent ? trUv : opUv;
        const colArr = isTranslucent ? trCol : opCol;
        const idxArr = isTranslucent ? trIdx : opIdx;
        const earthenStatus =
          blockId === 'mud_brick' ? world.getEarthenStatus?.(wx, wy, wz) ?? null : null;
        const isMismatch = !isTranslucent && Boolean(world.isMismatched?.(wx, wy, wz));

        for (let f = 0; f < 6; f++) {
          const face = FACES[f];
          const nx = wx + face.dir[0];
          const ny = wy + face.dir[1];
          const nz = wz + face.dir[2];

          const neighbor = ny < 0 ? 'raw_stone' : ny >= WORLD_HEIGHT ? 'air' : world.getBlock(nx, ny, nz);

          if (isTranslucent) {
            if (neighbor === blockId || (!isTransparentBlock(neighbor) && neighbor !== 'air')) {
              continue;
            }
          } else {
            if (!isTransparentBlock(neighbor)) {
              continue;
            }
          }

          const tileIdx =
            earthenStatus !== null
              ? getEarthenTileIndex(earthenStatus, climatePhase)
              : getTileIndex(blockId, face.faceType);
          const col = tileIdx % ATLAS_GRID;
          const row = Math.floor(tileIdx / ATLAS_GRID);
          const u0 = col * tileSpan + pad;
          const u1 = (col + 1) * tileSpan - pad;
          // Canvas Y=0 is top, Texture UV V=1 is top
          const v1 = 1 - row * tileSpan - pad;
          const v0 = 1 - (row + 1) * tileSpan + pad;

          const baseVertex = posArr.length / 3;
          const aoValues: [number, number, number, number] = [1, 1, 1, 1];

          for (let c = 0; c < 4; c++) {
            const corner = face.corners[c];
            const yOffset =
              blockId === 'water_source' && corner[1] === 1 && face.faceType !== 'bottom'
                ? -0.14
                : 0;

            posArr.push(wx + corner[0], wy + corner[1] + yOffset, wz + corner[2]);
            normArr.push(face.dir[0], face.dir[1], face.dir[2]);

            const uCorner = UV_QUAD[c];
            uvArr.push(uCorner[0] === 0 ? u0 : u1, uCorner[1] === 0 ? v0 : v1);

            let aoFactor = 1.0;
            if (!isTranslucent) {
              const aoOff = face.aoOffsets[c];
              const s1 = isOpaqueForAO(
                world.getBlock(wx + aoOff[0][0], wy + aoOff[0][1], wz + aoOff[0][2]),
              );
              const s2 = isOpaqueForAO(
                world.getBlock(wx + aoOff[1][0], wy + aoOff[1][1], wz + aoOff[1][2]),
              );
              const cr = isOpaqueForAO(
                world.getBlock(wx + aoOff[2][0], wy + aoOff[2][1], wz + aoOff[2][2]),
              );
              const occ = s1 && s2 ? 3 : s1 + s2 + cr;
              aoFactor = 1.0 - occ * 0.14;
            }
            aoValues[c] = aoFactor;

            const light = face.shade * aoFactor;
            if (isMismatch) {
              colArr.push(Math.min(1, light * 1.08), light * 0.72, light * 0.7);
            } else if (earthenStatus === 'eroded') {
              colArr.push(light * 0.9, light * 0.84, light * 0.78);
            } else if (earthenStatus === 'needs_coat' && climatePhase === 'pre_weather') {
              colArr.push(Math.min(1, light * 1.06), light * 0.96, light * 0.82);
            } else {
              colArr.push(light, light, light);
            }
          }

          // Flip quad diagonal if AO anisotropy demands smoother gradient
          if (aoValues[0] + aoValues[2] > aoValues[1] + aoValues[3]) {
            idxArr.push(
              baseVertex,
              baseVertex + 1,
              baseVertex + 2,
              baseVertex,
              baseVertex + 2,
              baseVertex + 3,
            );
          } else {
            idxArr.push(
              baseVertex + 1,
              baseVertex + 2,
              baseVertex + 3,
              baseVertex + 1,
              baseVertex + 3,
              baseVertex,
            );
          }
        }
      }
    }
  }

  const createBuf = (
    pos: number[],
    norm: number[],
    uv: number[],
    col: number[],
    idx: number[],
  ): THREE.BufferGeometry | null => {
    if (pos.length === 0) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    return geo;
  };

  return {
    opaque: createBuf(opPos, opNorm, opUv, opCol, opIdx),
    translucent: createBuf(trPos, trNorm, trUv, trCol, trIdx),
  };
}

export interface VoxelHit {
  blockPos: [number, number, number];
  placePos: [number, number, number];
  normal: [number, number, number];
  blockId: BlockId;
  distance: number;
}

// Fast 3D DDA raycast across voxel grid (Amanatides & Woo)
export function raycastVoxel(
  world: VoxelGridReader,
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  maxDistance = 6.0,
): VoxelHit | null {
  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);

  const stepX = direction.x > 0 ? 1 : direction.x < 0 ? -1 : 0;
  const stepY = direction.y > 0 ? 1 : direction.y < 0 ? -1 : 0;
  const stepZ = direction.z > 0 ? 1 : direction.z < 0 ? -1 : 0;

  const tDeltaX = stepX !== 0 ? Math.abs(1 / direction.x) : Infinity;
  const tDeltaY = stepY !== 0 ? Math.abs(1 / direction.y) : Infinity;
  const tDeltaZ = stepZ !== 0 ? Math.abs(1 / direction.z) : Infinity;

  let tMaxX =
    stepX > 0
      ? (x + 1 - origin.x) * tDeltaX
      : stepX < 0
        ? (origin.x - x) * tDeltaX
        : Infinity;
  let tMaxY =
    stepY > 0
      ? (y + 1 - origin.y) * tDeltaY
      : stepY < 0
        ? (origin.y - y) * tDeltaY
        : Infinity;
  let tMaxZ =
    stepZ > 0
      ? (z + 1 - origin.z) * tDeltaZ
      : stepZ < 0
        ? (origin.z - z) * tDeltaZ
        : Infinity;

  let nx = 0;
  let ny = 0;
  let nz = 0;
  let dist = 0;

  for (let i = 0; i < 64; i++) {
    if (dist > maxDistance) break;

    const b = world.getBlock(x, y, z);
    if (b !== 'air' && b !== 'water_source') {
      return {
        blockPos: [x, y, z],
        placePos: [x + nx, y + ny, z + nz],
        normal: [nx, ny, nz],
        blockId: b,
        distance: dist,
      };
    }

    if (tMaxX < tMaxY) {
      if (tMaxX < tMaxZ) {
        dist = tMaxX;
        x += stepX;
        tMaxX += tDeltaX;
        nx = -stepX;
        ny = 0;
        nz = 0;
      } else {
        dist = tMaxZ;
        z += stepZ;
        tMaxZ += tDeltaZ;
        nx = 0;
        ny = 0;
        nz = -stepZ;
      }
    } else {
      if (tMaxY < tMaxZ) {
        dist = tMaxY;
        y += stepY;
        tMaxY += tDeltaY;
        nx = 0;
        ny = -stepY;
        nz = 0;
      } else {
        dist = tMaxZ;
        z += stepZ;
        tMaxZ += tDeltaZ;
        nx = 0;
        ny = 0;
        nz = -stepZ;
      }
    }
  }

  return null;
}
