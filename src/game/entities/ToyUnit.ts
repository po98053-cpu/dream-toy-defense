import Phaser from 'phaser';
import { UNITS, type UnitDef, type UnitId } from '../data/units';
import type { RunModifiers } from '../data/upgrades';
import { unitTexture } from '../utils/textures';
import type { Enemy } from './Enemy';

export class ToyUnit extends Phaser.GameObjects.Container {
  readonly def: UnitDef;
  readonly col: number;
  readonly row: number;
  level = 1;
  hp = 0;
  maxHp = 0;
  cooldown = 0;
  frozenUntil = 0;
  private sprite: Phaser.GameObjects.Image;
  private rangeRing?: Phaser.GameObjects.Graphics;
  private hpBar?: Phaser.GameObjects.Rectangle;
  private freezeOverlay?: Phaser.GameObjects.Rectangle;
  private freezeLabel?: Phaser.GameObjects.Text;
  selected = false;

  constructor(scene: Phaser.Scene, col: number, row: number, x: number, y: number, id: UnitId) {
    super(scene, x, y);
    this.def = UNITS[id];
    this.col = col;
    this.row = row;
    this.sprite = scene.add.image(0, 0, unitTexture(id)).setDisplaySize(58, 58);
    this.add(this.sprite);

    if (this.def.maxHp) {
      this.maxHp = this.def.maxHp;
      this.hp = this.maxHp;
      this.hpBar = scene.add.rectangle(0, -30, 36, 5, 0x6bcb8a, 1);
      this.add(this.hpBar);
    }

    this.setSize(64, 64);
    this.setInteractive(new Phaser.Geom.Circle(0, 0, 34), Phaser.Geom.Circle.Contains);
    scene.add.existing(this);

    scene.tweens.add({
      targets: this.sprite,
      angle: { from: -4, to: 4 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  getRange(mods: RunModifiers): number {
    let r = this.def.range * mods.rangeMul;
    if (this.def.id === 'robot') r *= 1 + mods.robotRangeBonus;
    if (this.def.id === 'musicbox') r = (this.def.buffRadius ?? 0) * (1 + mods.musicRadiusBonus);
    if (this.def.id === 'teddy') {
      r = Math.max(this.def.range, this.def.slowRadius ?? 0) * mods.rangeMul;
    }
    return r * (1 + (this.level - 1) * 0.08);
  }

  getDamage(mods: RunModifiers, auraFire = 1): number {
    const base =
      this.def.id === 'teddy'
        ? (this.def.heartDamage ?? 0)
        : this.def.id === 'musicbox'
          ? (this.def.pulseDamage ?? 0)
          : this.def.id === 'block'
            ? (this.def.slamDamage ?? 0)
            : this.def.damage;
    return base * mods.damageMul * (1 + (this.level - 1) * (this.def.upgradeMul - 1)) * auraFire;
  }

  getFireRate(mods: RunModifiers, aura = 1): number {
    return this.def.fireRate * mods.fireRateMul * aura * (1 + (this.level - 1) * 0.1);
  }

  getStunChance(mods: RunModifiers): number {
    return (this.def.stunChance ?? 0) + mods.rattleStunBonus + (this.level - 1) * 0.03;
  }

  isFrozen(now = this.scene.time.now): boolean {
    return now < this.frozenUntil;
  }

  applyFreeze(ms: number): void {
    const until = this.scene.time.now + ms;
    this.frozenUntil = Math.max(this.frozenUntil, until);
    this.showFrozenVisual(true);
    this.scene.time.delayedCall(ms + 30, () => {
      if (!this.active) return;
      if (!this.isFrozen()) this.showFrozenVisual(false);
    });
  }

  private showFrozenVisual(on: boolean): void {
    if (on) {
      this.sprite.setTint(0x88d8ff);
      if (!this.freezeOverlay) {
        this.freezeOverlay = this.scene.add
          .rectangle(0, 0, 52, 52, 0xa8e8ff, 0.35)
          .setStrokeStyle(2, 0xffffff, 0.8);
        this.add(this.freezeOverlay);
      }
      if (!this.freezeLabel) {
        this.freezeLabel = this.scene.add
          .text(0, -36, '❄', { fontSize: '16px' })
          .setOrigin(0.5);
        this.add(this.freezeLabel);
      }
      this.freezeOverlay.setVisible(true);
      this.freezeLabel.setVisible(true);
    } else {
      this.sprite.clearTint();
      this.freezeOverlay?.setVisible(false);
      this.freezeLabel?.setVisible(false);
    }
  }

  showRange(mods: RunModifiers): void {
    this.hideRange();
    const r = this.getRange(mods);
    if (r <= 0) return;
    this.rangeRing = this.scene.add.graphics();
    this.rangeRing.lineStyle(2, 0xffffff, 0.35);
    this.rangeRing.strokeCircle(this.x, this.y, r);
    this.rangeRing.fillStyle(0xa8d8ff, 0.08);
    this.rangeRing.fillCircle(this.x, this.y, r);
  }

  hideRange(): void {
    this.rangeRing?.destroy();
    this.rangeRing = undefined;
  }

  applyBlockDamage(amount: number): boolean {
    if (!this.def.maxHp) return false;
    this.hp -= amount;
    if (this.hpBar) {
      this.hpBar.width = 36 * Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
      this.hpBar.fillColor = this.hp / this.maxHp > 0.35 ? 0x6bcb8a : 0xff6b8a;
    }
    return this.hp <= 0;
  }

  healBlock(amount: number): void {
    if (!this.def.maxHp) return;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    if (this.hpBar) {
      this.hpBar.width = 36 * (this.hp / this.maxHp);
      this.hpBar.fillColor = 0x6bcb8a;
    }
  }

  refreshBlockHp(mods: RunModifiers): void {
    if (!this.def.maxHp) return;
    const ratio = this.hp / Math.max(1, this.maxHp);
    this.maxHp = Math.round((this.def.maxHp ?? 0) * mods.blockHpMul * (1 + (this.level - 1) * 0.35));
    this.hp = Math.round(this.maxHp * ratio);
  }

  findTarget(enemies: Enemy[], mods: RunModifiers): Enemy | null {
    const range = this.getRange(mods);
    const dmg = this.getDamage(mods);
    if (range <= 0 || dmg <= 0) return null;
    let best: Enemy | null = null;
    let bestDist = Infinity;
    for (const e of enemies) {
      if (e.hp <= 0 || e.reachedEnd) continue;
      const d = Phaser.Math.Distance.Between(this.x, this.y, e.x, e.y);
      if (d <= range && d < bestDist) {
        best = e;
        bestDist = d;
      }
    }
    return best;
  }

  destroy(fromScene?: boolean): void {
    this.hideRange();
    super.destroy(fromScene);
  }
}
