import Phaser from 'phaser';
import { GRID_COLS, GRID_ROWS, MAP_OFFSET_X, MAP_OFFSET_Y, TILE } from '../data/gameConfig';
import type { EnemyId } from '../data/enemies';
import type { UnitId } from '../data/units';

export function tileToWorld(col: number, row: number): { x: number; y: number } {
  return {
    x: MAP_OFFSET_X + col * TILE + TILE / 2,
    y: MAP_OFFSET_Y + row * TILE + TILE / 2,
  };
}

export function worldToTile(x: number, y: number): { col: number; row: number } | null {
  const col = Math.floor((x - MAP_OFFSET_X) / TILE);
  const row = Math.floor((y - MAP_OFFSET_Y) / TILE);
  if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) return null;
  return { col, row };
}

export function buildDefaultPath(): Phaser.Math.Vector2[] {
  const tiles = [
    [0, 4],
    [2, 4],
    [4, 4],
    [6, 5],
    [8, 5],
    [10, 4],
    [12, 4],
    [14, 4],
  ] as const;
  return tiles.map(([c, r]) => {
    const p = tileToWorld(c, r);
    return new Phaser.Math.Vector2(p.x, p.y);
  });
}

type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient | CanvasPattern;

function canvasTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: Ctx, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h);
  tex.refresh();
}

function softGlow(ctx: Ctx, x: number, y: number, r: number, rgba: string): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function pathRoundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function fillRoundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: Paint): void {
  pathRoundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function strokeRoundRect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  stroke: string,
  line = 2,
): void {
  pathRoundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = line;
  ctx.stroke();
}

function fillEllipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: Paint): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function cuteEyes(
  ctx: Ctx,
  x: number,
  y: number,
  gap = 10,
  size = 3.2,
  angry = false,
): void {
  const drawOne = (cx: number) => {
    ctx.fillStyle = '#3a2f4a';
    ctx.beginPath();
    if (angry) ctx.ellipse(cx, y, size * 0.9, size * 1.15, 0, 0, Math.PI * 2);
    else ctx.arc(cx, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - size * 0.35, y - size * 0.35, size * 0.35, 0, Math.PI * 2);
    ctx.fill();
  };
  drawOne(x - gap / 2);
  drawOne(x + gap / 2);
}

function blush(ctx: Ctx, x: number, y: number, gap = 18): void {
  softGlow(ctx, x - gap / 2, y, 6, 'rgba(255,140,170,0.45)');
  softGlow(ctx, x + gap / 2, y, 6, 'rgba(255,140,170,0.45)');
}

function smile(ctx: Ctx, x: number, y: number, w = 8): void {
  ctx.strokeStyle = '#5a3d55';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y - 1, w / 2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

function shadow(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  fillEllipse(ctx, x, y, rx, ry, 'rgba(40,30,60,0.18)');
}

function drawStar(ctx: Ctx, cx: number, cy: number, r: number, points = 5): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const ang = (i * Math.PI) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function generatePlaceholderTextures(scene: Phaser.Scene): void {
  canvasTex(scene, 'tile-floor', TILE, TILE, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#fff6ec');
    g.addColorStop(1, '#f0e2d2');
    fillRoundRect(ctx, 2, 2, w - 4, h - 4, 10, g);
    ctx.strokeStyle = 'rgba(200,170,140,0.28)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(10, 18 + i * 14);
      ctx.quadraticCurveTo(w / 2, 14 + i * 14, w - 10, 20 + i * 14);
      ctx.stroke();
    }
    strokeRoundRect(ctx, 2, 2, w - 4, h - 4, 10, 'rgba(210,185,160,0.7)', 2);
  });

  canvasTex(scene, 'tile-path', TILE, TILE, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f3e4ff');
    g.addColorStop(1, '#e0c8f5');
    fillRoundRect(ctx, 2, 2, w - 4, h - 4, 10, g);
    softGlow(ctx, w / 2, h / 2, 16, 'rgba(255,255,255,0.55)');
    ctx.fillStyle = 'rgba(255,215,120,0.7)';
    [
      [18, 20],
      [44, 28],
      [30, 46],
    ].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    });
    strokeRoundRect(ctx, 2, 2, w - 4, h - 4, 10, 'rgba(180,150,220,0.55)', 2);
  });

  canvasTex(scene, 'tile-ok', TILE, TILE, (ctx, w, h) => {
    fillRoundRect(ctx, 4, 4, w - 8, h - 8, 12, 'rgba(140,230,170,0.45)');
    strokeRoundRect(ctx, 4, 4, w - 8, h - 8, 12, 'rgba(80,190,120,0.95)', 3);
  });

  canvasTex(scene, 'tile-no', TILE, TILE, (ctx, w, h) => {
    fillRoundRect(ctx, 4, 4, w - 8, h - 8, 12, 'rgba(255,140,160,0.4)');
    strokeRoundRect(ctx, 4, 4, w - 8, h - 8, 12, 'rgba(230,90,120,0.85)', 3);
    ctx.strokeStyle = 'rgba(200,60,90,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, 20);
    ctx.lineTo(w - 20, h - 20);
    ctx.moveTo(w - 20, 20);
    ctx.lineTo(20, h - 20);
    ctx.stroke();
  });

  drawBed(scene);
  drawUnits(scene);
  drawEnemies(scene);
  drawFxAndUi(scene);
}

function drawBed(scene: Phaser.Scene): void {
  canvasTex(scene, 'bed', 96, 96, (ctx) => {
    shadow(ctx, 48, 82, 30, 8);
    fillRoundRect(ctx, 12, 28, 72, 48, 14, '#fff8fc');
    strokeRoundRect(ctx, 12, 28, 72, 48, 14, '#e8cfe0', 3);
    const blanket = ctx.createLinearGradient(18, 36, 18, 68);
    blanket.addColorStop(0, '#ffc2dc');
    blanket.addColorStop(1, '#ff9ec8');
    fillRoundRect(ctx, 18, 38, 60, 30, 10, blanket);
    fillEllipse(ctx, 34, 44, 14, 9, '#fff');
    fillEllipse(ctx, 58, 48, 11, 10, '#ffe0b8');
    cuteEyes(ctx, 58, 46, 7, 2.2);
    blush(ctx, 58, 51, 12);
    smile(ctx, 58, 52, 5);
    softGlow(ctx, 72, 22, 10, 'rgba(255,215,100,0.5)');
    ctx.fillStyle = '#ffd76a';
    drawStar(ctx, 72, 22, 5);
    ctx.strokeStyle = '#f0d0e0';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(20 + i * 14, 30);
      ctx.lineTo(20 + i * 14, 74);
      ctx.stroke();
    }
  });
}

function drawUnits(scene: Phaser.Scene): void {
  canvasTex(scene, 'unit-rattle', 96, 96, (ctx) => {
    softGlow(ctx, 48, 48, 40, 'rgba(255,150,190,0.4)');
    shadow(ctx, 48, 82, 22, 7);
    const handle = ctx.createLinearGradient(45, 48, 51, 84);
    handle.addColorStop(0, '#ff8fb8');
    handle.addColorStop(1, '#e8689a');
    fillRoundRect(ctx, 43, 48, 10, 34, 5, handle);
    ctx.strokeStyle = '#ffe6a7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(48, 62, 7, 0, Math.PI * 2);
    ctx.stroke();
    const head = ctx.createRadialGradient(42, 28, 4, 48, 34, 22);
    head.addColorStop(0, '#fff0a8');
    head.addColorStop(0.55, '#ffd76a');
    head.addColorStop(1, '#f0b84a');
    ctx.fillStyle = head;
    ctx.beginPath();
    ctx.arc(48, 34, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9ec4';
    [
      [40, 28],
      [56, 30],
      [48, 40],
      [38, 38],
      [58, 40],
    ].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    cuteEyes(ctx, 48, 32, 12, 3.4);
    blush(ctx, 48, 40, 20);
    smile(ctx, 48, 42, 9);
    softGlow(ctx, 40, 26, 8, 'rgba(255,255,255,0.7)');
  });

  canvasTex(scene, 'unit-robot', 96, 96, (ctx) => {
    softGlow(ctx, 48, 48, 40, 'rgba(140,200,255,0.4)');
    shadow(ctx, 48, 84, 24, 7);
    ctx.strokeStyle = '#7ab0e0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(48, 18);
    ctx.lineTo(48, 28);
    ctx.stroke();
    ctx.fillStyle = '#ff6b8a';
    ctx.beginPath();
    ctx.arc(48, 16, 4, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createLinearGradient(28, 28, 68, 78);
    body.addColorStop(0, '#eaf6ff');
    body.addColorStop(1, '#8ec8ff');
    fillRoundRect(ctx, 28, 28, 40, 48, 12, body);
    strokeRoundRect(ctx, 28, 28, 40, 48, 12, '#6aa8e0', 2);
    fillRoundRect(ctx, 34, 36, 28, 22, 8, '#ffffff');
    cuteEyes(ctx, 48, 46, 12, 3.6);
    fillRoundRect(ctx, 42, 52, 12, 4, 2, '#ffd76a');
    ctx.fillStyle = '#5ad0a8';
    ctx.beginPath();
    ctx.arc(48, 66, 5, 0, Math.PI * 2);
    ctx.fill();
    fillRoundRect(ctx, 18, 42, 10, 18, 5, '#b8dcff');
    fillRoundRect(ctx, 68, 42, 10, 18, 5, '#b8dcff');
    softGlow(ctx, 38, 34, 6, 'rgba(255,255,255,0.55)');
  });

  canvasTex(scene, 'unit-musicbox', 96, 96, (ctx) => {
    softGlow(ctx, 48, 48, 42, 'rgba(200,170,255,0.45)');
    shadow(ctx, 48, 84, 26, 7);
    const box = ctx.createLinearGradient(22, 30, 74, 78);
    box.addColorStop(0, '#f0e6ff');
    box.addColorStop(1, '#c9a8ff');
    fillRoundRect(ctx, 22, 34, 52, 42, 10, box);
    strokeRoundRect(ctx, 22, 34, 52, 42, 10, '#a888e0', 2);
    fillRoundRect(ctx, 28, 40, 40, 28, 8, '#ffe6a7');
    const disc = ctx.createRadialGradient(48, 54, 2, 48, 54, 14);
    disc.addColorStop(0, '#fff');
    disc.addColorStop(0.4, '#d7c6ff');
    disc.addColorStop(1, '#8a6ec0');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(48, 54, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(48, 54, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(74, 48);
    ctx.lineTo(84, 40);
    ctx.stroke();
    ctx.fillStyle = '#ffb7d5';
    ctx.beginPath();
    ctx.arc(84, 40, 5, 0, Math.PI * 2);
    ctx.fill();
    cuteEyes(ctx, 48, 42, 10, 2.4);
    smile(ctx, 48, 46, 6);
    ctx.fillStyle = '#7a5ab0';
    ctx.font = 'bold 14px Nunito, sans-serif';
    ctx.fillText('♪', 16, 28);
    ctx.fillText('♫', 70, 26);
  });

  canvasTex(scene, 'unit-block', 96, 96, (ctx) => {
    softGlow(ctx, 48, 48, 40, 'rgba(255,180,140,0.4)');
    shadow(ctx, 48, 84, 26, 7);
    const cube = (x: number, y: number, color: string, letter: string, dark: string) => {
      fillRoundRect(ctx, x, y, 34, 34, 8, color);
      strokeRoundRect(ctx, x, y, 34, 34, 8, dark, 2);
      fillRoundRect(ctx, x + 4, y + 4, 26, 10, 4, 'rgba(255,255,255,0.35)');
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px Nunito, Jua, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, x + 17, y + 20);
    };
    cube(18, 42, '#ff8f6b', 'A', '#e07050');
    cube(44, 42, '#ffd06a', 'B', '#e0b040');
    cube(30, 20, '#8fd0ff', 'C', '#60a8e0');
    cuteEyes(ctx, 35, 54, 10, 2.6);
    smile(ctx, 35, 58, 7);
  });

  canvasTex(scene, 'unit-teddy', 96, 96, (ctx) => {
    softGlow(ctx, 48, 48, 42, 'rgba(255,200,150,0.4)');
    shadow(ctx, 48, 86, 26, 7);
    const fur = '#e8b888';
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.arc(28, 28, 12, 0, Math.PI * 2);
    ctx.arc(68, 28, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb7d5';
    ctx.beginPath();
    ctx.arc(28, 28, 6, 0, Math.PI * 2);
    ctx.arc(68, 28, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.arc(48, 42, 24, 0, Math.PI * 2);
    ctx.fill();
    fillEllipse(ctx, 48, 68, 22, 18, fur);
    fillEllipse(ctx, 24, 64, 10, 12, fur);
    fillEllipse(ctx, 72, 64, 10, 12, fur);
    fillEllipse(ctx, 48, 68, 14, 12, '#f5d8b8');
    cuteEyes(ctx, 48, 40, 14, 3.8);
    blush(ctx, 48, 48, 24);
    fillEllipse(ctx, 48, 50, 9, 7, '#f5d8b8');
    fillEllipse(ctx, 48, 48, 3.5, 2.5, '#5a3d55');
    smile(ctx, 48, 54, 8);
    ctx.fillStyle = '#ff7aaa';
    ctx.beginPath();
    ctx.moveTo(48, 60);
    ctx.lineTo(38, 56);
    ctx.lineTo(38, 64);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(48, 60);
    ctx.lineTo(58, 56);
    ctx.lineTo(58, 64);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(48, 60, 3, 0, Math.PI * 2);
    ctx.fill();
    softGlow(ctx, 38, 32, 8, 'rgba(255,255,255,0.35)');
  });
}

function drawEnemies(scene: Phaser.Scene): void {
  canvasTex(scene, 'enemy-dust', 64, 64, (ctx) => {
    softGlow(ctx, 32, 32, 28, 'rgba(180,160,210,0.4)');
    shadow(ctx, 32, 54, 14, 5);
    const g = ctx.createRadialGradient(28, 26, 4, 32, 32, 20);
    g.addColorStop(0, '#efe8f8');
    g.addColorStop(1, '#a898c0');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 34, 16, 0, Math.PI * 2);
    ctx.arc(22, 30, 10, 0, Math.PI * 2);
    ctx.arc(42, 30, 10, 0, Math.PI * 2);
    ctx.arc(32, 24, 11, 0, Math.PI * 2);
    ctx.fill();
    cuteEyes(ctx, 32, 32, 10, 2.8);
    ctx.strokeStyle = '#5a3d55';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(32, 42, 4, 1.1 * Math.PI, 1.9 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(18, 20, 2, 0, Math.PI * 2);
    ctx.arc(48, 22, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTex(scene, 'enemy-slime', 64, 64, (ctx) => {
    softGlow(ctx, 32, 34, 28, 'rgba(120,90,180,0.4)');
    shadow(ctx, 32, 56, 16, 5);
    const g = ctx.createRadialGradient(28, 28, 4, 32, 36, 22);
    g.addColorStop(0, '#c8b0f0');
    g.addColorStop(1, '#5a4a88');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(12, 44);
    ctx.quadraticCurveTo(12, 18, 32, 16);
    ctx.quadraticCurveTo(52, 18, 52, 44);
    ctx.quadraticCurveTo(32, 54, 12, 44);
    ctx.fill();
    softGlow(ctx, 24, 26, 8, 'rgba(255,255,255,0.55)');
    cuteEyes(ctx, 32, 34, 12, 3.2);
    fillEllipse(ctx, 40, 50, 4, 6, '#6a5a9a');
  });

  canvasTex(scene, 'enemy-mosquito', 64, 64, (ctx) => {
    softGlow(ctx, 32, 32, 26, 'rgba(100,210,190,0.35)');
    shadow(ctx, 32, 54, 12, 4);
    ctx.fillStyle = 'rgba(220,255,250,0.65)';
    ctx.beginPath();
    ctx.ellipse(18, 24, 12, 7, -0.4, 0, Math.PI * 2);
    ctx.ellipse(46, 24, 12, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createLinearGradient(20, 30, 48, 44);
    g.addColorStop(0, '#a8f0e0');
    g.addColorStop(1, '#3aa890');
    fillEllipse(ctx, 32, 36, 16, 11, g);
    ctx.fillStyle = '#5ad0b8';
    ctx.beginPath();
    ctx.arc(18, 34, 7, 0, Math.PI * 2);
    ctx.fill();
    cuteEyes(ctx, 18, 33, 5, 2);
    ctx.fillStyle = '#ff6b8a';
    ctx.beginPath();
    ctx.moveTo(46, 36);
    ctx.lineTo(58, 34);
    ctx.lineTo(46, 40);
    ctx.fill();
  });

  canvasTex(scene, 'enemy-crycloud', 72, 64, (ctx) => {
    softGlow(ctx, 36, 30, 32, 'rgba(150,190,255,0.45)');
    shadow(ctx, 36, 56, 18, 5);
    ctx.fillStyle = '#d0e8ff';
    [
      [20, 32, 14],
      [36, 28, 14],
      [52, 32, 14],
      [28, 38, 12],
      [44, 38, 12],
    ].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
    fillEllipse(ctx, 36, 42, 22, 10, '#9ec4ff');
    cuteEyes(ctx, 36, 32, 14, 3.2);
    ctx.fillStyle = '#6ab0ff';
    const tear = (tx: number) => {
      ctx.beginPath();
      ctx.moveTo(tx, 42);
      ctx.quadraticCurveTo(tx - 2, 50, tx, 54);
      ctx.quadraticCurveTo(tx + 2, 50, tx, 42);
      ctx.fill();
    };
    tear(28);
    tear(44);
    ctx.strokeStyle = '#5a3d55';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(36, 44, 5, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  });

  canvasTex(scene, 'enemy-diaper', 72, 72, (ctx) => {
    softGlow(ctx, 36, 36, 32, 'rgba(255,220,140,0.4)');
    shadow(ctx, 36, 64, 20, 6);
    const g = ctx.createRadialGradient(30, 28, 4, 36, 38, 26);
    g.addColorStop(0, '#fff4d0');
    g.addColorStop(1, '#f0c86a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(36, 38, 24, 0, Math.PI * 2);
    ctx.fill();
    fillRoundRect(ctx, 16, 40, 40, 24, 12, '#fffef8');
    strokeRoundRect(ctx, 16, 40, 40, 24, 12, '#e8e0d0', 2);
    fillRoundRect(ctx, 14, 46, 10, 8, 3, '#ffb7d5');
    fillRoundRect(ctx, 48, 46, 10, 8, 3, '#ffb7d5');
    ctx.fillStyle = '#a8d8ff';
    [
      [26, 50],
      [36, 52],
      [46, 50],
    ].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    });
    cuteEyes(ctx, 36, 32, 14, 3.6);
    blush(ctx, 36, 40, 22);
    smile(ctx, 36, 42, 9);
  });

  canvasTex(scene, 'enemy-icesprite', 64, 64, (ctx) => {
    softGlow(ctx, 32, 32, 28, 'rgba(160,230,255,0.55)');
    shadow(ctx, 32, 54, 14, 5);
    // crystal body
    ctx.fillStyle = '#c8f4ff';
    ctx.beginPath();
    ctx.moveTo(32, 10);
    ctx.lineTo(48, 28);
    ctx.lineTo(40, 50);
    ctx.lineTo(24, 50);
    ctx.lineTo(16, 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7ad0ff';
    ctx.beginPath();
    ctx.moveTo(32, 16);
    ctx.lineTo(42, 30);
    ctx.lineTo(32, 44);
    ctx.lineTo(22, 30);
    ctx.closePath();
    ctx.fill();
    softGlow(ctx, 28, 24, 8, 'rgba(255,255,255,0.7)');
    cuteEyes(ctx, 32, 30, 10, 2.6);
    // snowflake
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(32, 46);
    ctx.lineTo(32, 56);
    ctx.moveTo(27, 48);
    ctx.lineTo(37, 54);
    ctx.moveTo(37, 48);
    ctx.lineTo(27, 54);
    ctx.stroke();
  });

  canvasTex(scene, 'enemy-nightmare', 96, 96, (ctx) => {
    softGlow(ctx, 48, 48, 46, 'rgba(120,60,180,0.5)');
    shadow(ctx, 48, 86, 28, 8);
    ctx.fillStyle = '#3a2058';
    ctx.beginPath();
    ctx.moveTo(28, 36);
    ctx.quadraticCurveTo(18, 10, 34, 28);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(68, 36);
    ctx.quadraticCurveTo(78, 10, 62, 28);
    ctx.fill();
    const g = ctx.createRadialGradient(40, 40, 6, 48, 52, 34);
    g.addColorStop(0, '#9a70c8');
    g.addColorStop(1, '#3a2058');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(48, 52, 30, 0, Math.PI * 2);
    ctx.fill();
    fillEllipse(ctx, 24, 48, 10, 14, '#5a3d7a');
    fillEllipse(ctx, 72, 48, 10, 14, '#5a3d7a');
    cuteEyes(ctx, 48, 48, 18, 5, true);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(40, 60);
    ctx.lineTo(43, 68);
    ctx.lineTo(46, 60);
    ctx.moveTo(50, 60);
    ctx.lineTo(53, 68);
    ctx.lineTo(56, 60);
    ctx.fill();
    smile(ctx, 48, 58, 14);
    ctx.fillStyle = '#ffd76a';
    drawStar(ctx, 48, 72, 5);
  });

  canvasTex(scene, 'enemy-mosquitoqueen', 96, 96, (ctx) => {
    softGlow(ctx, 48, 48, 44, 'rgba(60,180,150,0.45)');
    shadow(ctx, 48, 86, 26, 7);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(34, 22);
    ctx.lineTo(40, 10);
    ctx.lineTo(48, 20);
    ctx.lineTo(56, 10);
    ctx.lineTo(62, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(200,255,240,0.55)';
    ctx.beginPath();
    ctx.ellipse(22, 40, 18, 12, -0.5, 0, Math.PI * 2);
    ctx.ellipse(74, 40, 18, 12, 0.5, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createLinearGradient(28, 36, 72, 70);
    g.addColorStop(0, '#8fe8d0');
    g.addColorStop(1, '#2a8f70');
    fillEllipse(ctx, 48, 54, 26, 18, g);
    ctx.fillStyle = '#4cbc9a';
    ctx.beginPath();
    ctx.arc(26, 50, 12, 0, Math.PI * 2);
    ctx.fill();
    cuteEyes(ctx, 26, 48, 8, 3);
    ctx.fillStyle = '#ff6b8a';
    ctx.beginPath();
    ctx.moveTo(70, 54);
    ctx.lineTo(90, 50);
    ctx.lineTo(70, 62);
    ctx.fill();
  });

  canvasTex(scene, 'enemy-blankething', 96, 96, (ctx) => {
    softGlow(ctx, 48, 48, 46, 'rgba(80,70,120,0.5)');
    shadow(ctx, 48, 88, 30, 8);
    const g = ctx.createLinearGradient(20, 20, 76, 86);
    g.addColorStop(0, '#6a6288');
    g.addColorStop(1, '#2a2438');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(18, 30);
    ctx.quadraticCurveTo(48, 8, 78, 30);
    ctx.lineTo(84, 80);
    ctx.quadraticCurveTo(48, 92, 12, 80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,215,120,0.55)';
    [
      [30, 40],
      [58, 36],
      [44, 58],
      [66, 62],
    ].forEach(([x, y]) => drawStar(ctx, x, y, 3));
    fillEllipse(ctx, 48, 48, 16, 14, '#4a4060');
    cuteEyes(ctx, 48, 46, 14, 4.2, true);
    fillRoundRect(ctx, 36, 26, 24, 8, 3, '#d7c6ff');
    ctx.fillStyle = '#ffd76a';
    drawStar(ctx, 48, 24, 5);
  });
}

function drawFxAndUi(scene: Phaser.Scene): void {
  canvasTex(scene, 'projectile', 24, 24, (ctx) => {
    softGlow(ctx, 12, 12, 12, 'rgba(255,220,120,0.7)');
    const g = ctx.createRadialGradient(10, 10, 1, 12, 12, 9);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.5, '#ffe6a7');
    g.addColorStop(1, '#ffb7d5');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(12, 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    drawStar(ctx, 12, 12, 4);
  });

  canvasTex(scene, 'spark', 20, 20, (ctx) => {
    softGlow(ctx, 10, 10, 10, 'rgba(255,230,150,0.6)');
    ctx.fillStyle = '#ffd76a';
    drawStar(ctx, 10, 10, 8);
  });

  canvasTex(scene, 'panel', 400, 280, (ctx, w, h) => {
    softGlow(ctx, w / 2, h / 2, 200, 'rgba(255,200,230,0.15)');
    fillRoundRect(ctx, 4, 4, w - 8, h - 8, 28, 'rgba(255,248,252,0.96)');
    strokeRoundRect(ctx, 4, 4, w - 8, h - 8, 28, '#d7c6ff', 4);
    strokeRoundRect(ctx, 14, 14, w - 28, h - 28, 22, 'rgba(255,183,213,0.35)', 2);
  });

  canvasTex(scene, 'btn', 220, 52, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffd0e4');
    g.addColorStop(1, '#ff9ec4');
    fillRoundRect(ctx, 0, 0, w, h, 18, g);
    strokeRoundRect(ctx, 0, 0, w, h, 18, 'rgba(255,255,255,0.5)', 2);
    fillRoundRect(ctx, 8, 6, w - 16, 14, 8, 'rgba(255,255,255,0.35)');
  });

  canvasTex(scene, 'btn-alt', 220, 52, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#dff2ff');
    g.addColorStop(1, '#8ec8ff');
    fillRoundRect(ctx, 0, 0, w, h, 18, g);
    strokeRoundRect(ctx, 0, 0, w, h, 18, 'rgba(255,255,255,0.5)', 2);
    fillRoundRect(ctx, 8, 6, w - 16, 14, 8, 'rgba(255,255,255,0.35)');
  });
}

/** Punch out studio backdrop via corner flood-fill (keeps white parts inside the subject). */
export function punchStudioBackground(scene: Phaser.Scene, key: string): boolean {
  if (!scene.textures.exists(key)) return false;
  const src = scene.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  if (!src || !('width' in src) || src.width < 2) return false;

  const w = src.width;
  const h = src.height;
  const outKey = `${key}__cut`;
  if (scene.textures.exists(outKey)) scene.textures.remove(outKey);
  const canvas = scene.textures.createCanvas(outKey, w, h);
  if (!canvas) return false;
  const ctx = canvas.getContext();
  ctx.drawImage(src as CanvasImageSource, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  const idx = (x: number, y: number) => (y * w + x) * 4;
  const sample = (x: number, y: number) => {
    const i = idx(x, y);
    return [d[i], d[i + 1], d[i + 2]] as const;
  };
  const corners = [sample(2, 2), sample(w - 3, 2), sample(2, h - 3), sample(w - 3, h - 3)];
  const br = Math.round(corners.reduce((s, c) => s + c[0], 0) / 4);
  const bg = Math.round(corners.reduce((s, c) => s + c[1], 0) / 4);
  const bb = Math.round(corners.reduce((s, c) => s + c[2], 0) / 4);

  const nearBg = (i: number) => {
    const dr = d[i] - br;
    const dg = d[i + 1] - bg;
    const db = d[i + 2] - bb;
    return Math.sqrt(dr * dr + dg * dg + db * db) < 48;
  };

  const visited = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x;
    if (visited[p]) return;
    if (!nearBg(p * 4)) return;
    visited[p] = 1;
    stack.push(p);
  };

  // Seed from all border pixels
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w;
    const y = (p / w) | 0;
    d[p * 4 + 3] = 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  ctx.putImageData(img, 0, 0);
  canvas.refresh();

  if (scene.textures.exists(key)) scene.textures.remove(key);
  const final = scene.textures.createCanvas(key, w, h);
  if (!final) return false;
  final.getContext().drawImage(canvas.getCanvas(), 0, 0);
  final.refresh();
  scene.textures.remove(outKey);
  return true;
}

export function unitTexture(id: UnitId): string {
  return `unit-${id}`;
}

export function enemyTexture(id: EnemyId): string {
  return `enemy-${id}`;
}
