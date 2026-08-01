import Phaser from 'phaser';
import { GRID_COLS, GRID_ROWS, MAP_OFFSET_X, MAP_OFFSET_Y, TILE } from '../data/gameConfig';
import {
  LAYOUTS,
  tilesToWorldPath,
  type MapLayout,
  type StageId,
} from '../data/maps';
import { tileToWorld } from '../utils/textures';

export type TileKind = 'floor' | 'path' | 'bed' | 'blocked' | 'spawn';

export class MapSystem {
  stage: StageId = 1;
  layout: MapLayout = LAYOUTS[1];
  tiles: TileKind[][] = [];
  pathTiles = new Set<string>();
  occupied = new Set<string>();
  /** Each entry is a full route from a spawn to the bed. */
  routes: Phaser.Math.Vector2[][] = [];
  temporaryBlock: { col: number; row: number; until: number } | null = null;
  private layer?: Phaser.GameObjects.Container;
  private bedImage?: Phaser.GameObjects.Image;

  constructor(stage: StageId = 1) {
    this.loadStage(stage);
  }

  loadStage(stage: StageId): void {
    this.stage = stage;
    this.layout = LAYOUTS[stage];
    this.tiles = Array.from({ length: GRID_ROWS }, () =>
      Array.from({ length: GRID_COLS }, () => 'floor' as TileKind),
    );
    this.pathTiles.clear();
    this.occupied.clear();
    this.temporaryBlock = null;
    this.routes = [];

    for (const path of this.layout.paths) {
      for (const [i, t] of path.entries()) {
        if (t.col < 0 || t.row < 0 || t.col >= GRID_COLS || t.row >= GRID_ROWS) continue;
        this.tiles[t.row][t.col] = i === 0 ? 'spawn' : 'path';
        this.pathTiles.add(`${t.col},${t.row}`);
      }
      this.routes.push(tilesToWorldPath(path));
    }

    const bed = this.layout.bed;
    this.tiles[bed.row][bed.col] = 'bed';
    this.pathTiles.add(`${bed.col},${bed.row}`);

    for (const b of this.layout.blocked) {
      if (this.tiles[b.row]?.[b.col] === 'floor') {
        this.tiles[b.row][b.col] = 'blocked';
      }
    }
  }

  /** Random route for newly spawned enemies (supports multi-path maps). */
  pickRoute(): Phaser.Math.Vector2[] {
    const route = this.routes[Math.floor(Math.random() * this.routes.length)] ?? this.routes[0];
    return route.map((p) => p.clone());
  }

  get pathPoints(): Phaser.Math.Vector2[] {
    return this.routes[0] ?? [];
  }

  key(col: number, row: number): string {
    return `${col},${row}`;
  }

  canPlace(col: number, row: number, isBlock: boolean): boolean {
    if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) return false;
    if (this.occupied.has(this.key(col, row))) return false;
    const kind = this.tiles[row][col];
    if (kind === 'bed' || kind === 'blocked' || kind === 'spawn') return false;
    if (this.temporaryBlock && this.temporaryBlock.col === col && this.temporaryBlock.row === row) {
      return false;
    }
    if (isBlock) return kind === 'path' || kind === 'floor';
    return kind === 'floor';
  }

  occupy(col: number, row: number): void {
    this.occupied.add(this.key(col, row));
  }

  free(col: number, row: number): void {
    this.occupied.delete(this.key(col, row));
  }

  /** Random path tile for events (not bed/spawn). */
  randomPathTile(): { col: number; row: number } | null {
    const list = [...this.pathTiles]
      .map((k) => {
        const [c, r] = k.split(',').map(Number);
        return { col: c, row: r };
      })
      .filter((t) => {
        const kind = this.tiles[t.row][t.col];
        return kind === 'path';
      });
    if (!list.length) return null;
    return list[Math.floor(Math.random() * list.length)];
  }

  draw(scene: Phaser.Scene, parent?: Phaser.GameObjects.Container): void {
    // Reuse the parent container — never destroy it (stage transitions pass the same mapLayer).
    if (parent) {
      parent.removeAll(true);
      this.layer = parent;
    } else if (this.layer) {
      this.layer.removeAll(true);
    } else {
      this.layer = scene.add.container(0, 0).setDepth(0);
    }
    const layer = this.layer;

    // Soft ambience wash behind tiles (keep light enough that tiles stay readable)
    const wash = scene.add
      .rectangle(
        MAP_OFFSET_X + (GRID_COLS * TILE) / 2,
        MAP_OFFSET_Y + (GRID_ROWS * TILE) / 2,
        GRID_COLS * TILE + 24,
        GRID_ROWS * TILE + 24,
        this.stage === 2 ? 0x3a2f55 : this.layout.ambience,
        this.stage === 2 ? 0.22 : 0.14,
      )
      .setDepth(-1);
    layer.add(wash);

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const { x, y } = tileToWorld(c, r);
        const kind = this.tiles[r][c];
        const isPath = kind === 'path' || kind === 'spawn' || kind === 'bed';
        const tex = isPath ? 'tile-path' : 'tile-floor';
        const tile = scene.add.image(x, y, tex).setDepth(0);
        if (this.stage === 2) {
          // Bright path vs cooler floor so both stay visible on the night map
          if (isPath) {
            tile.clearTint();
            tile.setTint(0xffe8ff);
          } else {
            tile.setTint(0xb8a8d8);
          }
        }
        layer.add(tile);

        // Path outline for stage 2 readability
        if (this.stage === 2 && isPath) {
          const rim = scene.add
            .rectangle(x, y, TILE - 6, TILE - 6)
            .setStrokeStyle(2, 0xffd76a, 0.55)
            .setFillStyle(0x000000, 0)
            .setDepth(1);
          layer.add(rim);
        }

        if (kind === 'blocked') {
          const shade = scene.add
            .rectangle(x, y, TILE - 8, TILE - 8, this.stage === 2 ? 0x4a4060 : 0xcbb8a0, 0.65)
            .setDepth(1);
          shade.setStrokeStyle(2, this.stage === 2 ? 0x9a8ab8 : 0xa89078, 0.6);
          layer.add(shade);
        }
        if (kind === 'spawn') {
          const mark = scene.add
            .text(x, y, '▶', {
              fontSize: '18px',
              color: this.stage === 2 ? '#ffb7d5' : '#7a5ab0',
            })
            .setOrigin(0.5)
            .setDepth(2);
          layer.add(mark);
        }
      }
    }

    this.drawDecor(scene, layer);
    const bedPos = tileToWorld(this.layout.bed.col, this.layout.bed.row);
    this.bedImage = scene.add.image(bedPos.x, bedPos.y, 'bed').setDepth(5).setDisplaySize(72, 72);
    layer.add(this.bedImage);
  }

  private drawDecor(scene: Phaser.Scene, layer: Phaser.GameObjects.Container): void {
    if (this.stage === 1) {
      const w = scene.add.rectangle(MAP_OFFSET_X + TILE * 8, MAP_OFFSET_Y - 8, 120, 28, 0xcfe9ff, 0.9);
      w.setStrokeStyle(2, 0xa8d8ff, 1);
      layer.add(w);
      layer.add(scene.add.circle(MAP_OFFSET_X + TILE * 7.2, MAP_OFFSET_Y - 8, 10, 0xffe6a7, 0.9));
      for (let i = 0; i < 8; i++) {
        layer.add(
          scene.add
            .circle(
              MAP_OFFSET_X + 80 + i * 130,
              MAP_OFFSET_Y + 20 + (i % 2) * 18,
              3,
              0xffd76a,
              0.7,
            )
            .setDepth(2),
        );
      }
      layer.add(
        scene.add
          .ellipse(MAP_OFFSET_X + TILE * 8, MAP_OFFSET_Y + TILE * 5.2, 200, 56, 0xffb7d5, 0.28)
          .setDepth(1),
      );
      layer.add(
        scene.add
          .rectangle(MAP_OFFSET_X - 18, MAP_OFFSET_Y + TILE * 1.5, 24, 56, 0xd7c6ff, 0.9)
          .setDepth(2),
      );
      return;
    }

    // Stage 2 — deeper night decor
    layer.add(
      scene.add
        .rectangle(MAP_OFFSET_X + TILE * 8, MAP_OFFSET_Y - 10, 140, 32, 0x1a1430, 0.95)
        .setStrokeStyle(2, 0x6a5a9a, 1),
    );
    layer.add(scene.add.circle(MAP_OFFSET_X + TILE * 8.4, MAP_OFFSET_Y - 10, 11, 0xd7c6ff, 0.85));
    for (let i = 0; i < 12; i++) {
      layer.add(
        scene.add.circle(
          MAP_OFFSET_X + 40 + i * 95,
          MAP_OFFSET_Y + 16 + (i % 3) * 10,
          2 + (i % 2),
          0xffd76a,
          0.55 + (i % 3) * 0.1,
        ),
      );
    }
    // Two doors (dual spawn)
    layer.add(
      scene.add.rectangle(MAP_OFFSET_X - 18, MAP_OFFSET_Y + TILE * 0.5, 24, 48, 0x5a3d7a, 0.95),
    );
    layer.add(
      scene.add.rectangle(MAP_OFFSET_X - 18, MAP_OFFSET_Y + TILE * 8.5, 24, 48, 0x5a3d7a, 0.95),
    );
    layer.add(
      scene.add
        .text(MAP_OFFSET_X + TILE * 8, MAP_OFFSET_Y + TILE * 8.6, 'Deep Night', {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '13px',
          color: '#cbb8e0',
        })
        .setOrigin(0.5),
    );
  }
}
