import Phaser from 'phaser';
import { GRID_COLS, GRID_ROWS, TILE } from './gameConfig';
import { tileToWorld } from '../utils/textures';

export type StageId = 1 | 2;

export interface MapLayout {
  id: StageId;
  nameKo: string;
  nameEn: string;
  bed: { col: number; row: number };
  /** One or more spawn→bed routes (tile coords, inclusive). */
  paths: { col: number; row: number }[][];
  blocked: { col: number; row: number }[];
  /** Backdrop tint for the playfield wash */
  ambience: number;
  pathTint: number;
  floorTint: number;
}

/** Expand orthogonal polyline (only axis-aligned steps). */
export function expandPath(corners: { col: number; row: number }[]): { col: number; row: number }[] {
  if (corners.length === 0) return [];
  const out: { col: number; row: number }[] = [{ ...corners[0] }];
  for (let i = 1; i < corners.length; i++) {
    let { col, row } = out[out.length - 1];
    const t = corners[i];
    while (col !== t.col || row !== t.row) {
      if (col < t.col) col += 1;
      else if (col > t.col) col -= 1;
      else if (row < t.row) row += 1;
      else if (row > t.row) row -= 1;
      out.push({ col, row });
    }
  }
  return out;
}

export function tilesToWorldPath(tiles: { col: number; row: number }[]): Phaser.Math.Vector2[] {
  return tiles.map((t) => {
    const p = tileToWorld(t.col, t.row);
    return new Phaser.Math.Vector2(p.x, p.y);
  });
}

/** Stage 1 — 아기방: 공간을 크게 도는 S자 코스 */
export const STAGE1_LAYOUT: MapLayout = {
  id: 1,
  nameKo: '고요한 아기방',
  nameEn: 'Quiet Nursery',
  bed: { col: 14, row: 4 },
  paths: [
    expandPath([
      { col: 0, row: 1 },
      { col: 12, row: 1 },
      { col: 12, row: 3 },
      { col: 2, row: 3 },
      { col: 2, row: 6 },
      { col: 13, row: 6 },
      { col: 13, row: 4 },
      { col: 14, row: 4 },
    ]),
  ],
  blocked: [
    { col: 4, row: 0 },
    { col: 5, row: 0 },
    { col: 14, row: 0 },
    { col: 15, row: 0 },
    { col: 7, row: 4 },
    { col: 8, row: 4 },
    { col: 0, row: 7 },
    { col: 1, row: 7 },
    { col: 14, row: 8 },
    { col: 15, row: 8 },
  ],
  ambience: 0xfff4e8,
  pathTint: 0xe8d9f5,
  floorTint: 0xf6efe6,
};

/** Stage 2 — 깊은 밤: 이중 침입로 + 더 꼬인 동선 */
export const STAGE2_LAYOUT: MapLayout = {
  id: 2,
  nameKo: '깊은 밤의 방',
  nameEn: 'Deep-Night Room',
  bed: { col: 14, row: 4 },
  paths: [
    // 위쪽 침입로
    expandPath([
      { col: 0, row: 0 },
      { col: 10, row: 0 },
      { col: 10, row: 2 },
      { col: 4, row: 2 },
      { col: 4, row: 4 },
      { col: 11, row: 4 },
      { col: 11, row: 5 },
      { col: 14, row: 5 },
      { col: 14, row: 4 },
    ]),
    // 아래쪽 침입로
    expandPath([
      { col: 0, row: 8 },
      { col: 9, row: 8 },
      { col: 9, row: 6 },
      { col: 3, row: 6 },
      { col: 3, row: 4 },
      { col: 11, row: 4 },
      { col: 11, row: 5 },
      { col: 14, row: 5 },
      { col: 14, row: 4 },
    ]),
  ],
  blocked: [
    { col: 6, row: 1 },
    { col: 7, row: 1 },
    { col: 13, row: 1 },
    { col: 1, row: 3 },
    { col: 7, row: 3 },
    { col: 8, row: 3 },
    { col: 13, row: 3 },
    { col: 1, row: 5 },
    { col: 6, row: 5 },
    { col: 7, row: 7 },
    { col: 8, row: 7 },
    { col: 13, row: 7 },
    { col: 14, row: 8 },
    { col: 15, row: 8 },
  ],
  ambience: 0x2a2040,
  pathTint: 0x6a5a9a,
  floorTint: 0x3a3150,
};

export const LAYOUTS: Record<StageId, MapLayout> = {
  1: STAGE1_LAYOUT,
  2: STAGE2_LAYOUT,
};

export function clampTile(col: number, row: number): boolean {
  return col >= 0 && row >= 0 && col < GRID_COLS && row < GRID_ROWS;
}

export { TILE };
