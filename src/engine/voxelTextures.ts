import * as THREE from 'three';
import { BlockId, ClimatePhase, EarthenCoatStatus } from '../types/game';

export const ATLAS_GRID = 8; // 8x8 tiles = 64 slots
export const TILE_PX = 32;
export const ATLAS_SIZE = ATLAS_GRID * TILE_PX; // 256x256 crisp voxel art

export type FaceDir = 'top' | 'bottom' | 'side';

interface BlockTileIndices {
  top: number;
  bottom: number;
  side: number;
}

const TILE_MAP: Record<Exclude<BlockId, 'air'>, BlockTileIndices> = {
  grass_steppe: { top: 0, bottom: 2, side: 1 },
  soil: { top: 2, bottom: 2, side: 2 },
  sand: { top: 3, bottom: 3, side: 3 },
  raw_stone: { top: 4, bottom: 4, side: 4 },
  achaemenid_stone: { top: 5, bottom: 5, side: 6 },
  traditional_brick: { top: 7, bottom: 7, side: 7 },
  mud_brick: { top: 8, bottom: 8, side: 8 },
  clay: { top: 9, bottom: 9, side: 9 },
  turquoise_tile: { top: 10, bottom: 10, side: 10 },
  wood: { top: 11, bottom: 11, side: 12 },
  marble: { top: 13, bottom: 13, side: 13 },
  sandstone: { top: 14, bottom: 14, side: 15 },
  persian_pattern: { top: 16, bottom: 16, side: 16 },
  copper_ore: { top: 17, bottom: 17, side: 17 },
  water_source: { top: 18, bottom: 18, side: 18 },
  cobble_path: { top: 19, bottom: 19, side: 19 },
  torch_brazier: { top: 20, bottom: 21, side: 21 },
  damaged_stone: { top: 22, bottom: 22, side: 22 },
  damaged_relief: { top: 23, bottom: 23, side: 23 },
  region_barrier: { top: 24, bottom: 24, side: 24 },
  foliage: { top: 25, bottom: 25, side: 25 },
};

export function getTileIndex(blockId: Exclude<BlockId, 'air'>, face: FaceDir): number {
  const entry = TILE_MAP[blockId];
  return entry ? entry[face] : 4;
}

export function getEarthenTileIndex(
  status: EarthenCoatStatus,
  climatePhase: ClimatePhase,
): number {
  if (status === 'protected_coat') return 26;
  if (status === 'eroded') return 27;
  return climatePhase === 'pre_weather' ? 28 : TILE_MAP.mud_brick.side;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function fillTileNoise(
  ctx: CanvasRenderingContext2D,
  tileIndex: number,
  baseR: number,
  baseG: number,
  baseB: number,
  variance: number,
  seed: number,
): { ox: number; oy: number } {
  const col = tileIndex % ATLAS_GRID;
  const row = Math.floor(tileIndex / ATLAS_GRID);
  const ox = col * TILE_PX;
  const oy = row * TILE_PX;
  const rand = seededRand(seed + tileIndex * 97);

  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const n = Math.floor((rand() - 0.5) * variance * 2);
      const r = THREE.MathUtils.clamp(baseR + n, 0, 255);
      const g = THREE.MathUtils.clamp(baseG + n, 0, 255);
      const b = THREE.MathUtils.clamp(baseB + n, 0, 255);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
  return { ox, oy };
}

export function createVoxelAtlasTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_SIZE;
  canvas.height = ATLAS_SIZE;
  const ctx = canvas.getContext('2d')!;

  // 0: Steppe grass top (warm olive-sage Iranian plateau grass)
  {
    const { ox, oy } = fillTileNoise(ctx, 0, 108, 134, 72, 16, 101);
    ctx.fillStyle = 'rgba(148, 168, 92, 0.35)';
    for (let i = 0; i < 24; i++) {
      ctx.fillRect(ox + ((i * 7) % 30), oy + ((i * 11) % 30), 2, 2);
    }
  }

  // 1: Steppe grass side
  {
    const { ox, oy } = fillTileNoise(ctx, 1, 114, 84, 58, 14, 102);
    for (let x = 0; x < TILE_PX; x++) {
      const drip = 5 + ((x * 5 + 3) % 4);
      ctx.fillStyle = '#6c8648';
      ctx.fillRect(ox + x, oy, 1, drip);
      ctx.fillStyle = '#849e58';
      ctx.fillRect(ox + x, oy, 1, 2);
    }
  }

  // 2: Soil
  fillTileNoise(ctx, 2, 108, 80, 56, 15, 103);

  // 3: Desert Sand
  {
    const { ox, oy } = fillTileNoise(ctx, 3, 218, 194, 140, 12, 104);
    ctx.fillStyle = 'rgba(195, 165, 110, 0.35)';
    for (let y = 4; y < TILE_PX; y += 8) {
      ctx.fillRect(ox, oy + y, TILE_PX, 1);
    }
  }

  // 4: Raw Stone
  {
    const { ox, oy } = fillTileNoise(ctx, 4, 126, 121, 114, 18, 105);
    ctx.fillStyle = 'rgba(72, 68, 63, 0.45)';
    ctx.fillRect(ox + 3, oy + 7, 9, 1);
    ctx.fillRect(ox + 16, oy + 19, 11, 1);
    ctx.fillRect(ox + 6, oy + 26, 7, 1);
  }

  // 5: Achaemenid Stone Top (chiseled pale limestone)
  {
    const { ox, oy } = fillTileNoise(ctx, 5, 198, 188, 172, 10, 106);
    ctx.strokeStyle = 'rgba(130, 118, 102, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox + 1.5, oy + 1.5, TILE_PX - 3, TILE_PX - 3);
    ctx.strokeStyle = 'rgba(235, 228, 214, 0.5)';
    ctx.strokeRect(ox + 3.5, oy + 3.5, TILE_PX - 7, TILE_PX - 7);
  }

  // 6: Achaemenid Stone Side (ashlar masonry + subtle fluting lines)
  {
    const { ox, oy } = fillTileNoise(ctx, 6, 196, 186, 170, 9, 107);
    ctx.fillStyle = 'rgba(116, 104, 88, 0.45)';
    ctx.fillRect(ox, oy + 15, TILE_PX, 1);
    ctx.fillRect(ox + 15, oy, 1, 15);
    ctx.fillRect(ox + 31, oy + 16, 1, 16);
    ctx.fillStyle = 'rgba(242, 236, 224, 0.35)';
    ctx.fillRect(ox, oy + 1, TILE_PX, 1);
    ctx.fillRect(ox, oy + 16, TILE_PX, 1);
  }

  // 7: Traditional Brick (آجر سنتی)
  {
    const { ox, oy } = fillTileNoise(ctx, 7, 184, 104, 68, 14, 108);
    ctx.fillStyle = 'rgba(222, 196, 162, 0.65)';
    for (let y = 0; y < TILE_PX; y += 8) {
      ctx.fillRect(ox, oy + y, TILE_PX, 1);
      const offset = (y / 8) % 2 === 0 ? 0 : 8;
      for (let x = offset; x < TILE_PX; x += 16) {
        ctx.fillRect(ox + x, oy + y, 1, 8);
      }
    }
  }

  // 8: Mud Brick (خشت و گل)
  {
    const { ox, oy } = fillTileNoise(ctx, 8, 192, 154, 110, 12, 109);
    ctx.fillStyle = 'rgba(145, 110, 74, 0.55)';
    for (let y = 0; y < TILE_PX; y += 10) {
      ctx.fillRect(ox, oy + y, TILE_PX, 1);
      const off = (y / 10) % 2 === 0 ? 4 : 18;
      ctx.fillRect(ox + off, oy + y, 1, 10);
    }
    // Straw flecks
    ctx.fillStyle = 'rgba(228, 200, 142, 0.5)';
    for (let i = 0; i < 14; i++) {
      ctx.fillRect(ox + ((i * 9) % 28) + 2, oy + ((i * 13) % 28) + 2, 2, 1);
    }
  }

  // 9: Clay (خاک رس)
  {
    const { ox, oy } = fillTileNoise(ctx, 9, 162, 104, 72, 14, 110);
    ctx.fillStyle = 'rgba(128, 76, 48, 0.35)';
    ctx.fillRect(ox + 4, oy + 6, 12, 2);
    ctx.fillRect(ox + 12, oy + 20, 14, 2);
  }

  // 10: Turquoise Glazed Tile (کاشی فیروزه‌ای ایرانی)
  {
    const { ox, oy } = fillTileNoise(ctx, 10, 20, 152, 148, 10, 111);
    // Lapis border & geometric diamond motif
    ctx.strokeStyle = '#0e4c6b';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox + 1, oy + 1, TILE_PX - 2, TILE_PX - 2);
    ctx.strokeStyle = '#e7c981';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ox + 16, oy + 4);
    ctx.lineTo(ox + 28, oy + 16);
    ctx.lineTo(ox + 16, oy + 28);
    ctx.lineTo(ox + 4, oy + 16);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#38d1c9';
    ctx.fillRect(ox + 14, oy + 14, 4, 4);
  }

  // 11: Wood Top (rings)
  {
    const { ox, oy } = fillTileNoise(ctx, 11, 148, 106, 68, 10, 112);
    ctx.strokeStyle = 'rgba(94, 60, 34, 0.6)';
    ctx.strokeRect(ox + 4, oy + 4, 24, 24);
    ctx.strokeRect(ox + 9, oy + 9, 14, 14);
  }

  // 12: Wood Side (bark/timber)
  {
    const { ox, oy } = fillTileNoise(ctx, 12, 124, 82, 50, 12, 113);
    ctx.fillStyle = 'rgba(74, 45, 24, 0.55)';
    for (let x = 3; x < TILE_PX; x += 6) {
      ctx.fillRect(ox + x, oy, 1, TILE_PX);
    }
  }

  // 13: Marble (سنگ مرمر)
  {
    const { ox, oy } = fillTileNoise(ctx, 13, 232, 226, 214, 6, 114);
    ctx.strokeStyle = 'rgba(176, 166, 150, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ox + 2, oy + 8);
    ctx.lineTo(ox + 14, oy + 15);
    ctx.lineTo(ox + 28, oy + 11);
    ctx.moveTo(ox + 6, oy + 26);
    ctx.lineTo(ox + 22, oy + 20);
    ctx.stroke();
  }

  // 14: Sandstone Top
  fillTileNoise(ctx, 14, 208, 170, 112, 10, 115);

  // 15: Sandstone Side (sedimentary strata)
  {
    const { ox, oy } = fillTileNoise(ctx, 15, 204, 166, 108, 10, 116);
    ctx.fillStyle = 'rgba(168, 128, 76, 0.45)';
    ctx.fillRect(ox, oy + 7, TILE_PX, 2);
    ctx.fillRect(ox, oy + 19, TILE_PX, 2);
    ctx.fillRect(ox, oy + 27, TILE_PX, 1);
  }

  // 16: Persian Pattern (نقش نیلوفر هخامنشی)
  {
    const { ox, oy } = fillTileNoise(ctx, 16, 184, 164, 128, 8, 117);
    ctx.strokeStyle = '#6c583c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox + 1.5, oy + 1.5, TILE_PX - 3, TILE_PX - 3);
    // 8-petal rosette
    const cx = ox + 16;
    const cy = oy + 16;
    ctx.fillStyle = '#d4b375';
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      const px = cx + Math.cos(ang) * 8;
      const py = cy + Math.sin(ang) * 8;
      ctx.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
    }
    ctx.fillStyle = '#188884';
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
  }

  // 17: Copper Ore
  {
    const { ox, oy } = fillTileNoise(ctx, 17, 124, 118, 110, 16, 118);
    ctx.fillStyle = '#2da892';
    ctx.fillRect(ox + 6, oy + 7, 5, 4);
    ctx.fillRect(ox + 19, oy + 14, 6, 5);
    ctx.fillRect(ox + 9, oy + 22, 5, 4);
    ctx.fillStyle = '#d47c3f';
    ctx.fillRect(ox + 8, oy + 8, 2, 2);
    ctx.fillRect(ox + 21, oy + 16, 3, 2);
  }

  // 18: Water Source
  {
    const { ox, oy } = fillTileNoise(ctx, 18, 38, 126, 156, 10, 119);
    ctx.fillStyle = 'rgba(165, 228, 245, 0.4)';
    ctx.fillRect(ox + 4, oy + 8, 10, 2);
    ctx.fillRect(ox + 16, oy + 20, 11, 2);
  }

  // 19: Cobble Path
  {
    const { ox, oy } = fillTileNoise(ctx, 19, 146, 138, 126, 14, 120);
    ctx.strokeStyle = 'rgba(82, 76, 68, 0.6)';
    ctx.strokeRect(ox + 2, oy + 2, 13, 13);
    ctx.strokeRect(ox + 17, oy + 2, 13, 13);
    ctx.strokeRect(ox + 2, oy + 17, 13, 13);
    ctx.strokeRect(ox + 17, oy + 17, 13, 13);
  }

  // 20: Torch Brazier Top (glowing embers)
  {
    const { ox, oy } = fillTileNoise(ctx, 20, 195, 115, 36, 20, 121);
    ctx.fillStyle = '#ffdd66';
    ctx.fillRect(ox + 8, oy + 8, 16, 16);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(ox + 12, oy + 12, 8, 8);
  }

  // 21: Torch Brazier Side (bronze stand + flame strip)
  {
    const { ox, oy } = fillTileNoise(ctx, 21, 92, 66, 44, 10, 122);
    ctx.fillStyle = '#e88b2e';
    ctx.fillRect(ox + 4, oy + 2, 24, 7);
    ctx.fillStyle = '#ffd561';
    ctx.fillRect(ox + 9, oy + 3, 14, 4);
  }

  // 22: Damaged Stone (fractured ochre-gray stone needing restoration)
  {
    const { ox, oy } = fillTileNoise(ctx, 22, 164, 144, 120, 16, 123);
    ctx.strokeStyle = '#4a2e1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox + 4, oy + 4);
    ctx.lineTo(ox + 16, oy + 15);
    ctx.lineTo(ox + 12, oy + 28);
    ctx.moveTo(ox + 16, oy + 15);
    ctx.lineTo(ox + 27, oy + 20);
    ctx.stroke();
    ctx.fillStyle = '#d98a34';
    ctx.fillRect(ox + 2, oy + 2, 5, 5);
  }

  // 23: Damaged Relief (weathered Persian pattern needing restoration)
  {
    const { ox, oy } = fillTileNoise(ctx, 23, 166, 142, 106, 16, 124);
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox + 26, oy + 5);
    ctx.lineTo(ox + 14, oy + 16);
    ctx.lineTo(ox + 22, oy + 27);
    ctx.stroke();
    ctx.fillStyle = '#e09a3a';
    ctx.fillRect(ox + 13, oy + 13, 6, 6);
  }

  // 24: Region Barrier (translucent turquoise heritage gate crystal)
  {
    const { ox, oy } = fillTileNoise(ctx, 24, 24, 164, 168, 12, 125);
    ctx.strokeStyle = '#9ffaf5';
    ctx.strokeRect(ox + 2, oy + 2, 28, 28);
  }

  // 25: Cypress Foliage
  {
    const { ox, oy } = fillTileNoise(ctx, 25, 48, 88, 52, 16, 126);
    ctx.fillStyle = 'rgba(72, 124, 70, 0.5)';
    for (let i = 0; i < 18; i++) {
      ctx.fillRect(ox + ((i * 11) % 28) + 2, oy + ((i * 7) % 28) + 2, 2, 2);
    }
  }

  // 26: Kahgel Coated Cob Plaster (اندود کاهگل سالم — سطح صاف طلایی-گلی با الیاف کاه)
  {
    const { ox, oy } = fillTileNoise(ctx, 26, 214, 178, 114, 9, 127);
    // Smooth plastered border sheen
    ctx.strokeStyle = 'rgba(242, 218, 165, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox + 1.5, oy + 1.5, TILE_PX - 3, TILE_PX - 3);
    // Golden straw fibers embedded in cob plaster
    ctx.fillStyle = '#f2da8d';
    for (let i = 0; i < 22; i++) {
      const sx = ox + ((i * 11 + 3) % 26) + 2;
      const sy = oy + ((i * 7 + 5) % 26) + 2;
      if (i % 2 === 0) {
        ctx.fillRect(sx, sy, 4, 1);
      } else {
        ctx.fillRect(sx, sy, 1, 3);
      }
    }
  }

  // 27: Eroded Mud Brick (خشت فرسوده‌شده در اثر بارش و باد)
  {
    const { ox, oy } = fillTileNoise(ctx, 27, 138, 102, 72, 18, 128);
    // Rain-wash vertical damp streaks
    ctx.fillStyle = 'rgba(78, 54, 36, 0.52)';
    ctx.fillRect(ox + 4, oy, 2, 20);
    ctx.fillRect(ox + 15, oy, 3, 25);
    ctx.fillRect(ox + 24, oy, 2, 17);
    // Deep erosion cracks
    ctx.strokeStyle = '#3d281a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox + 3, oy + 9);
    ctx.lineTo(ox + 13, oy + 16);
    ctx.lineTo(ox + 9, oy + 28);
    ctx.moveTo(ox + 18, oy + 6);
    ctx.lineTo(ox + 26, oy + 19);
    ctx.stroke();
  }

  // 28: Pre-Weather Vulnerable Mud Brick (خشت بی‌اندود در آستانه بارش)
  {
    const { ox, oy } = fillTileNoise(ctx, 28, 198, 152, 98, 12, 129);
    ctx.fillStyle = 'rgba(138, 96, 56, 0.55)';
    for (let y = 0; y < TILE_PX; y += 10) {
      ctx.fillRect(ox, oy + y, TILE_PX, 1);
      const off = (y / 10) % 2 === 0 ? 4 : 18;
      ctx.fillRect(ox + off, oy + y, 1, 10);
    }
    // Dry hairline stress cracks + amber caution corners
    ctx.fillStyle = 'rgba(245, 158, 11, 0.72)';
    ctx.fillRect(ox + 1, oy + 1, 4, 2);
    ctx.fillRect(ox + TILE_PX - 5, oy + 1, 4, 2);
    ctx.fillRect(ox + 1, oy + TILE_PX - 3, 4, 2);
    ctx.fillRect(ox + TILE_PX - 5, oy + TILE_PX - 3, 4, 2);
    ctx.fillStyle = 'rgba(92, 62, 34, 0.55)';
    ctx.fillRect(ox + 10, oy + 12, 7, 1);
    ctx.fillRect(ox + 16, oy + 22, 8, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;
  return texture;
}
