import Phaser from 'phaser';
import { ENEMIES, type EnemyDef, type EnemyId } from '../data/enemies';
import type { RunModifiers } from '../data/upgrades';
import { enemyTexture } from '../utils/textures';

export class Enemy extends Phaser.GameObjects.Container {
  readonly def: EnemyDef;
  hp: number;
  maxHp: number;
  speed: number;
  pathIndex = 0;
  stunnedUntil = 0;
  slowUntil = 0;
  slowFactor = 1;
  dashUntil = 0;
  patternCd = 0;
  freezeCd = 0;
  reachedEnd = false;
  private barBg: Phaser.GameObjects.Rectangle;
  private barFg: Phaser.GameObjects.Rectangle;
  private sprite: Phaser.GameObjects.Image;
  private path: Phaser.Math.Vector2[];

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    id: EnemyId,
    path: Phaser.Math.Vector2[],
    scaleStats: { hp: number; speed: number },
    mods: RunModifiers,
  ) {
    super(scene, x, y);
    this.def = ENEMIES[id];
    this.path = path;
    this.maxHp = Math.round(this.def.hp * scaleStats.hp);
    this.hp = this.maxHp;
    this.speed = this.def.speed * scaleStats.speed * mods.enemySpeedMul;

    const size = this.def.isBoss ? 72 : 48;
    this.sprite = scene.add.image(0, 0, enemyTexture(id)).setDisplaySize(size, size);
    this.add(this.sprite);

    const w = this.def.isBoss ? 48 : 30;
    this.barBg = scene.add.rectangle(0, -this.def.radius - 10, w, 5, 0x000000, 0.35);
    this.barFg = scene.add.rectangle(-w / 2, -this.def.radius - 10, w, 5, 0x6bcb8a, 1).setOrigin(0, 0.5);
    this.add([this.barBg, this.barFg]);

    scene.add.existing(this);
    scene.tweens.add({
      targets: this.sprite,
      y: this.def.isBoss ? -4 : -2,
      duration: 500 + Math.random() * 200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  takeDamage(amount: number): boolean {
    if (this.def.evadeChance && Math.random() < this.def.evadeChance) {
      this.sprite.setTint(0xffffff);
      this.scene.time.delayedCall(80, () => this.sprite.clearTint());
      return false;
    }
    this.hp -= amount;
    this.sprite.setTint(0xffaaaa);
    this.scene.time.delayedCall(60, () => this.sprite.clearTint());
    this.updateBar();
    return this.hp <= 0;
  }

  applyStun(ms: number): void {
    this.stunnedUntil = Math.max(this.stunnedUntil, this.scene.time.now + ms);
  }

  applySlow(factor: number, ms: number): void {
    this.slowFactor = Math.min(this.slowFactor, 1 - factor);
    this.slowUntil = Math.max(this.slowUntil, this.scene.time.now + ms);
  }

  private updateBar(): void {
    const w = this.def.isBoss ? 48 : 30;
    const ratio = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
    this.barFg.width = w * ratio;
    this.barFg.fillColor = ratio > 0.4 ? 0x6bcb8a : 0xff6b8a;
  }

  updateEnemy(delta: number, now: number): void {
    if (this.reachedEnd || this.hp <= 0) return;

    if (now < this.stunnedUntil) return;

    let spd = this.speed;
    if (now < this.slowUntil) spd *= this.slowFactor;
    else this.slowFactor = 1;

    if (now < this.dashUntil) spd *= 2.2;

    // Boss patterns
    if (this.def.isBoss && this.def.bossPattern && now > this.patternCd) {
      this.runPattern(now);
    }

    const target = this.path[this.pathIndex];
    if (!target) {
      this.reachedEnd = true;
      return;
    }
    const dist = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);
    const step = (spd * delta) / 1000;
    if (dist <= step) {
      this.setPosition(target.x, target.y);
      this.pathIndex += 1;
      if (this.pathIndex >= this.path.length) this.reachedEnd = true;
    } else {
      const angle = Phaser.Math.Angle.Between(this.x, this.y, target.x, target.y);
      this.x += Math.cos(angle) * step;
      this.y += Math.sin(angle) * step;
    }
  }

  private runPattern(now: number): void {
    const p = this.def.bossPattern;
    if (p === 'dash') {
      this.dashUntil = now + 700;
      this.patternCd = now + 4500;
      this.sprite.setTint(0xa0ffe0);
      this.scene.time.delayedCall(700, () => this.sprite.clearTint());
    } else if (p === 'summon') {
      this.patternCd = now + 6000;
      this.emit('boss-summon', this);
    } else if (p === 'cryburst' || p === 'iceburst') {
      this.patternCd = now + (p === 'iceburst' ? 6500 : 7000);
      this.emit(p === 'iceburst' ? 'boss-iceburst' : 'boss-cryburst', this);
      this.scene.tweens.add({
        targets: this.sprite,
        scale: 1.25,
        duration: 200,
        yoyo: true,
      });
    }
  }

  /** Ready to cast freeze on player toys. */
  canCastFreeze(now: number): boolean {
    return !!this.def.freezeRange && this.hp > 0 && !this.reachedEnd && now >= this.freezeCd;
  }

  markFreezeCast(now: number): void {
    this.freezeCd = now + (this.def.freezeCooldownMs ?? 4000);
  }
}
