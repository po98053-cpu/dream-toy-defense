import Phaser from 'phaser';
import type { Enemy } from './Enemy';

export type ProjStyle = 'star' | 'bolt' | 'note' | 'heart' | 'wave' | 'block';

export interface ProjectileOpts {
  style?: ProjStyle;
  tint?: number;
  scale?: number;
  homing?: boolean;
  splashR?: number;
  pierceLeft?: number;
  onSplash?: (x: number, y: number) => void;
}

export class Projectile extends Phaser.GameObjects.Container {
  private target: Enemy;
  private speed: number;
  private damage: number;
  private onHit: (enemy: Enemy, damage: number) => void;
  private style: ProjStyle;
  private splashR: number;
  private pierceLeft: number;
  private onSplash?: (x: number, y: number) => void;
  private hitIds = new Set<Enemy>();
  private sprite: Phaser.GameObjects.GameObject;
  done = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    target: Enemy,
    speed: number,
    damage: number,
    onHit: (enemy: Enemy, damage: number) => void,
    opts: ProjectileOpts = {},
  ) {
    super(scene, x, y);
    this.target = target;
    this.speed = speed;
    this.damage = damage;
    this.onHit = onHit;
    this.style = opts.style ?? 'star';
    this.splashR = opts.splashR ?? 0;
    this.pierceLeft = opts.pierceLeft ?? 0;
    this.onSplash = opts.onSplash;

    this.sprite = this.makeSprite(opts);
    this.add(this.sprite as Phaser.GameObjects.GameObject);
    scene.add.existing(this);
    this.setDepth(25);

    scene.tweens.add({
      targets: this,
      scale: { from: (opts.scale ?? 1) * 0.85, to: (opts.scale ?? 1) * 1.15 },
      duration: 110,
      yoyo: true,
      repeat: -1,
    });
  }

  private makeSprite(opts: ProjectileOpts): Phaser.GameObjects.GameObject {
    const tint = opts.tint ?? 0xffd76a;
    switch (this.style) {
      case 'bolt': {
        const g = this.scene.add.graphics();
        g.fillStyle(0xffffff, 1);
        g.fillCircle(0, 0, 5);
        g.fillStyle(tint, 1);
        g.fillTriangle(8, 0, -6, -5, -6, 5);
        return g;
      }
      case 'note': {
        return this.scene.add.text(0, 0, '♪', { fontSize: '18px', color: '#c9a8ff' }).setOrigin(0.5);
      }
      case 'heart': {
        return this.scene.add.text(0, 0, '♥', { fontSize: '16px', color: '#ff7aaa' }).setOrigin(0.5);
      }
      case 'wave': {
        const g = this.scene.add.graphics();
        g.lineStyle(3, tint, 0.9);
        g.strokeCircle(0, 0, 10);
        g.lineStyle(2, 0xffffff, 0.5);
        g.strokeCircle(0, 0, 6);
        return g;
      }
      case 'block': {
        const r = this.scene.add.rectangle(0, 0, 14, 14, tint, 1).setStrokeStyle(2, 0xffffff, 0.7);
        return r;
      }
      default: {
        const img = this.scene.add.image(0, 0, 'projectile');
        if (opts.tint) img.setTint(opts.tint);
        return img;
      }
    }
  }

  updateProj(delta: number, enemies?: Enemy[]): void {
    if (this.done) return;
    if (!this.target.active || this.target.hp <= 0) {
      // Retarget if piercing / still flying
      if (enemies && this.pierceLeft > 0) {
        const next = enemies.find((e) => e.hp > 0 && !this.hitIds.has(e) && e.active);
        if (next) this.target = next;
        else {
          this.done = true;
          return;
        }
      } else {
        this.done = true;
        return;
      }
    }

    const step = (this.speed * delta) / 1000;
    const dist = Phaser.Math.Distance.Between(this.x, this.y, this.target.x, this.target.y);
    if (dist <= step + 10) {
      this.resolveHit(this.target, enemies);
      return;
    }
    const angle = Phaser.Math.Angle.Between(this.x, this.y, this.target.x, this.target.y);
    this.x += Math.cos(angle) * step;
    this.y += Math.sin(angle) * step;
    this.rotation = angle;
  }

  private resolveHit(enemy: Enemy, enemies?: Enemy[]): void {
    if (this.hitIds.has(enemy)) return;
    this.hitIds.add(enemy);
    this.onHit(enemy, this.damage);
    if (this.splashR > 0 && enemies) {
      this.onSplash?.(this.x, this.y);
      for (const e of enemies) {
        if (e === enemy || e.hp <= 0) continue;
        if (Phaser.Math.Distance.Between(this.x, this.y, e.x, e.y) <= this.splashR) {
          this.onHit(e, this.damage * 0.45);
        }
      }
    }
    if (this.pierceLeft > 0 && enemies) {
      this.pierceLeft -= 1;
      const next = enemies.find((e) => e.hp > 0 && !this.hitIds.has(e) && e.active);
      if (next) {
        this.target = next;
        return;
      }
    }
    this.done = true;
  }
}
