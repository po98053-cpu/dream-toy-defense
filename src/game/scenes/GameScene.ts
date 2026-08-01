import Phaser from 'phaser';
import {
  COLORS,
  DIFFICULTY,
  GAME_HEIGHT,
  GAME_WIDTH,
  GRID_COLS,
  GRID_ROWS,
  PREP_SECONDS,
  SLEEP_MAX,
  WAVES_PER_STAGE,
} from '../data/gameConfig';
import { t } from '../data/i18n';
import { UNIT_ORDER, UNITS, type UnitId } from '../data/units';
import {
  createBaseModifiers,
  pickThreeUpgrades,
  type RogueUpgrade,
  type RunModifiers,
  type UpgradeId,
} from '../data/upgrades';
import { Enemy } from '../entities/Enemy';
import { Projectile } from '../entities/Projectile';
import { ToyUnit } from '../entities/ToyUnit';
import { audio } from '../managers/AudioManager';
import { loadMeta, loadSettings, metaBonuses, saveMeta, type SettingsState } from '../managers/SaveManager';
import { WaveManager } from '../managers/WaveManager';
import { MapSystem } from '../systems/MapSystem';
import { tileToWorld, worldToTile } from '../utils/textures';
import { isTouchPreferred } from '../utils/platform';
import { CombatFx } from '../systems/CombatFx';
import type { EnemyId } from '../data/enemies';

type OverlayMode = 'none' | 'upgrade' | 'pause' | 'over' | 'win' | 'event' | 'stage';

/** Bottom shop / touch chrome height */
const SHOP_ZONE = 108;

export class GameScene extends Phaser.Scene {
  private settings!: SettingsState;
  private map = new MapSystem();
  private waves = new WaveManager();
  private mods: RunModifiers = createBaseModifiers();
  private units: ToyUnit[] = [];
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private stardust = 100;
  private sleep = SLEEP_MAX;
  private sleepMax = SLEEP_MAX;
  private selectedUnitId: UnitId | null = null;
  private selectedToy: ToyUnit | null = null;
  private hoverTile: Phaser.GameObjects.Image | null = null;
  private hud!: {
    wave: Phaser.GameObjects.Text;
    dust: Phaser.GameObjects.Text;
    sleep: Phaser.GameObjects.Text;
    sleepBar: Phaser.GameObjects.Rectangle;
    prep: Phaser.GameObjects.Text;
    hint: Phaser.GameObjects.Text;
  };
  private shopButtons: Phaser.GameObjects.Container[] = [];
  private overlayMode: OverlayMode = 'none';
  private overlayLayer?: Phaser.GameObjects.Container;
  private usedUpgrades = new Set<UpgradeId>();
  private moonBuffUntil = 0;
  private cryAuraSlow = 0;
  private globalEnemySpeedMul = 1;
  private paused = false;
  private metaDamageMul = 1;
  private ended = false;
  private pendingStage2 = false;
  private mapLayer?: Phaser.GameObjects.Container;
  private placeGhosts: Phaser.GameObjects.Image[] = [];
  private cancelBtn?: Phaser.GameObjects.Container;
  private touchMode = false;

  constructor() {
    super('GameScene');
  }

  init(): void {
    this.settings = loadSettings();
    audio.setEnabled(this.settings.sound);
    this.map = new MapSystem();
    this.waves = new WaveManager();
    this.mods = createBaseModifiers();
    this.units = [];
    this.enemies = [];
    this.projectiles = [];
    this.selectedUnitId = null;
    this.selectedToy = null;
    this.overlayMode = 'none';
    this.usedUpgrades.clear();
    this.moonBuffUntil = 0;
    this.cryAuraSlow = 0;
    this.globalEnemySpeedMul = 1;
    this.paused = false;
    this.ended = false;
    this.pendingStage2 = false;

    const meta = loadMeta();
    const bonus = metaBonuses(meta);
    const diff = DIFFICULTY[this.settings.difficulty];
    this.metaDamageMul = bonus.damageMul;
    this.stardust = diff.startStardust + bonus.startDust;
    this.sleepMax = SLEEP_MAX + bonus.sleepBonus;
    this.sleep = this.sleepMax;
  }

  create(): void {
    audio.attachUnlock(this);
    this.touchMode = isTouchPreferred();
    this.input.addPointer(2);
    this.cameras.main.setBackgroundColor(COLORS.night);
    // Soft room gradient backdrop
    const bg = this.add.graphics().setDepth(-1);
    bg.fillGradientStyle(0x3a2f55, 0x3a2f55, 0x1f1830, 0x1f1830, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    bg.fillStyle(0xfff4e8, 0.12);
    bg.fillRoundedRect(40, 48, GAME_WIDTH - 80, GAME_HEIGHT - 120, 24);

    this.mapLayer = this.add.container(0, 0).setDepth(0);
    this.map.draw(this, this.mapLayer);
    this.hoverTile = this.add.image(0, 0, 'tile-ok').setDepth(3).setVisible(false);

    this.buildHud();
    this.buildShop();
    this.waves.startPrep(PREP_SECONDS);
    this.updateHud();

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onPointerMove(p));
    // pointerup is more reliable on mobile than down (avoids scroll/gesture conflicts)
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDuration() > 450) return; // ignore long-press / drag leftovers
      this.onPointerDown(p);
    });

    this.events.on('shutdown', () => {
      this.clearPlaceGhosts();
      this.units.forEach((u) => u.destroy());
      this.enemies.forEach((e) => e.destroy());
    });
  }

  private lang() {
    return this.settings.lang;
  }

  private buildHud(): void {
    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Nunito, Jua, sans-serif',
      fontSize: this.touchMode ? '18px' : '20px',
      color: '#fff8fc',
    };
    this.add.rectangle(GAME_WIDTH / 2, 30, GAME_WIDTH - 24, 52, 0x2a2438, 0.78).setStrokeStyle(2, 0xd7c6ff, 0.5);

    this.hud = {
      wave: this.add.text(28, 14, '', style).setDepth(50),
      dust: this.add.text(280, 14, '', { ...style, color: '#ffd76a' }).setDepth(50),
      sleep: this.add.text(500, 14, '', { ...style, color: '#a8d8ff' }).setDepth(50),
      sleepBar: this.add.rectangle(720, 30, 160, 16, 0x6bcb8a, 1).setDepth(50).setOrigin(0, 0.5),
      prep: this.add.text(GAME_WIDTH / 2, 100, '', {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '28px',
        color: '#ffe6a7',
        stroke: '#4a3b5c',
        strokeThickness: 4,
      }).setOrigin(0.5).setDepth(50),
      hint: this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - SHOP_ZONE - 18, '', {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: this.touchMode ? '15px' : '16px',
        color: '#1a1220',
        backgroundColor: '#fff8fc',
        padding: { x: 12, y: 6 },
      }).setOrigin(0.5).setDepth(50),
    };
    this.add.rectangle(720, 30, 160, 16, 0x000000, 0.35).setDepth(49).setOrigin(0, 0.5);

    // Large pause hit target for thumbs
    const pauseHit = this.add
      .rectangle(GAME_WIDTH - 44, 30, 64, 48, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true })
      .setDepth(50);
    const pauseBtn = this.add.text(GAME_WIDTH - 44, 30, '⏸', { fontSize: '28px' }).setOrigin(0.5).setDepth(51);
    pauseHit.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event.stopPropagation();
      this.togglePause();
    });
    void pauseBtn;
  }

  private buildShop(): void {
    const barY = GAME_HEIGHT - SHOP_ZONE / 2;
    this.add
      .rectangle(GAME_WIDTH / 2, barY, GAME_WIDTH - 12, SHOP_ZONE - 8, 0x2a2438, 0.9)
      .setStrokeStyle(2, 0xffb7d5, 0.5)
      .setDepth(40);
    this.shopButtons = [];
    const btnW = 138;
    const gap = (GAME_WIDTH - 40 - btnW * 5) / 4;
    UNIT_ORDER.forEach((id, i) => {
      const def = UNITS[id];
      const x = 30 + btnW / 2 + i * (btnW + gap);
      const c = this.add.container(x, barY).setDepth(41);
      const bg = this.add
        .rectangle(0, 0, btnW, 78, def.color, 0.95)
        .setStrokeStyle(3, 0xffffff, 0.55)
        .setInteractive(
          new Phaser.Geom.Rectangle(-10, -10, btnW + 20, 98),
          Phaser.Geom.Rectangle.Contains,
        );
      const icon = this.add.image(-42, 0, `unit-${id}`).setDisplaySize(44, 44);
      const name = this.add
        .text(-12, -16, this.lang() === 'ko' ? def.nameKo : def.nameEn, {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '13px',
          color: '#4a3b5c',
          fontStyle: 'bold',
        })
        .setOrigin(0, 0.5);
      const cost = this.add
        .text(-12, 12, `★ ${def.cost}`, {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '14px',
          color: '#6a4a20',
        })
        .setOrigin(0, 0.5);
      c.add([bg, icon, name, cost]);
      bg.on('pointerdown', (p: Phaser.Input.Pointer) => {
        p.event.stopPropagation();
        this.selectShopUnit(id);
      });
      this.shopButtons.push(c);
    });

    // Cancel placement button (shown while a shop unit is selected)
    this.cancelBtn = this.add.container(GAME_WIDTH - 70, GAME_HEIGHT - SHOP_ZONE - 42).setDepth(52).setVisible(false);
    const cbg = this.add
      .rectangle(0, 0, 120, 40, 0xff6b8a, 0.95)
      .setStrokeStyle(2, 0xffffff, 0.5)
      .setInteractive({ useHandCursor: true });
    const ctx = this.add
      .text(0, 0, t(this.lang(), 'cancelPlace'), {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '14px',
        color: '#fff8fc',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.cancelBtn.add([cbg, ctx]);
    cbg.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event.stopPropagation();
      this.clearShopSelection();
    });
  }

  private selectShopUnit(id: UnitId): void {
    audio.click();
    this.selectedUnitId = id;
    this.selectedToy?.hideRange();
    this.selectedToy = null;
    const def = UNITS[id];
    this.hud.hint.setText(
      this.touchMode
        ? `${t(this.lang(), 'placeHintMobile')} · ${this.lang() === 'ko' ? def.descKo : def.descEn}`
        : t(this.lang(), 'placeHint'),
    );
    this.refreshShopSelection();
    this.showPlaceGhosts(id);
    this.cancelBtn?.setVisible(true);
  }

  private clearShopSelection(): void {
    this.selectedUnitId = null;
    this.clearPlaceGhosts();
    this.hoverTile?.setVisible(false);
    this.cancelBtn?.setVisible(false);
    this.refreshShopSelection();
    this.hud.hint.setText('');
  }

  private refreshShopSelection(): void {
    UNIT_ORDER.forEach((id, i) => {
      const c = this.shopButtons[i];
      const bg = c?.list[0] as Phaser.GameObjects.Rectangle | undefined;
      if (!bg) return;
      if (this.selectedUnitId === id) {
        bg.setStrokeStyle(4, 0xffd76a, 1);
        c.setScale(1.06);
      } else {
        bg.setStrokeStyle(3, 0xffffff, 0.55);
        c.setScale(1);
      }
    });
  }

  private showPlaceGhosts(id: UnitId): void {
    this.clearPlaceGhosts();
    const isBlock = id === 'block';
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (!this.map.canPlace(c, r, isBlock)) continue;
        const { x, y } = tileToWorld(c, r);
        const g = this.add.image(x, y, 'tile-ok').setDepth(2).setAlpha(0.55);
        this.placeGhosts.push(g);
      }
    }
  }

  private clearPlaceGhosts(): void {
    this.placeGhosts.forEach((g) => g.destroy());
    this.placeGhosts = [];
  }

  private updateHud(): void {
    const L = this.lang();
    this.hud.wave.setText(
      `${t(L, 'stage')} ${this.waves.stage} · ${t(L, 'wave')} ${this.waves.stageWave}/${WAVES_PER_STAGE}`,
    );
    this.hud.dust.setText(`★ ${t(L, 'stardust')}: ${Math.floor(this.stardust)}`);
    this.hud.sleep.setText(`${t(L, 'sleep')}`);
    const ratio = Phaser.Math.Clamp(this.sleep / this.sleepMax, 0, 1);
    this.hud.sleepBar.width = 160 * ratio;
    this.hud.sleepBar.fillColor = ratio > 0.35 ? 0x6bcb8a : 0xff6b8a;
  }

  private onPointerMove(p: Phaser.Input.Pointer): void {
    if (this.overlayMode !== 'none' || !this.selectedUnitId || !this.hoverTile) return;
    const tile = worldToTile(p.x, p.y);
    if (!tile) {
      this.hoverTile.setVisible(false);
      return;
    }
    const isBlock = this.selectedUnitId === 'block';
    const ok = this.map.canPlace(tile.col, tile.row, isBlock);
    const { x, y } = tileToWorld(tile.col, tile.row);
    this.hoverTile.setTexture(ok ? 'tile-ok' : 'tile-no').setPosition(x, y).setVisible(true);
  }

  private onPointerDown(p: Phaser.Input.Pointer): void {
    if (this.overlayMode !== 'none' || this.ended) return;
    // Ignore HUD shop bar / cancel chrome for map placement
    if (p.y > GAME_HEIGHT - SHOP_ZONE - 50) return;

    const tile = worldToTile(p.x, p.y);
    if (this.selectedUnitId && tile) {
      this.tryPlace(tile.col, tile.row, this.selectedUnitId);
      return;
    }

    // Larger thumb hit radius on touch
    const hitR = this.touchMode ? 42 : 30;
    const hit = this.units.find((u) => Phaser.Math.Distance.Between(u.x, u.y, p.x, p.y) < hitR);
    if (hit) {
      this.selectedToy?.hideRange();
      this.selectedToy = hit;
      hit.showRange(this.mods);
      this.showUnitPopup(hit);
    }
  }

  private tryPlace(col: number, row: number, id: UnitId): void {
    const def = UNITS[id];
    if (this.stardust < def.cost) {
      this.flashHint(t(this.lang(), 'notEnough'));
      return;
    }
    if (!this.map.canPlace(col, row, id === 'block')) {
      this.flashHint(t(this.lang(), 'blockedTile'));
      return;
    }
    const { x, y } = tileToWorld(col, row);
    const unit = new ToyUnit(this, col, row, x, y, id);
    unit.refreshBlockHp(this.mods);
    this.map.occupy(col, row);
    this.units.push(unit);
    this.stardust -= def.cost;
    audio.place();
    this.clearShopSelection();
    this.updateHud();
    this.spawnSparks(x, y);

    unit.on('pointerdown', (ev: Phaser.Input.Pointer) => {
      ev.event.stopPropagation();
      this.selectedToy?.hideRange();
      this.selectedToy = unit;
      unit.showRange(this.mods);
      this.showUnitPopup(unit);
    });
  }

  private showUnitPopup(unit: ToyUnit): void {
    this.overlayLayer?.destroy();
    const L = this.lang();
    const panel = this.add.container(unit.x, Math.max(90, unit.y - 80)).setDepth(80);
    const bg = this.add.rectangle(0, 0, 200, 88, 0xfff8fc, 0.96).setStrokeStyle(2, 0xd7c6ff);
    const info = this.add
      .text(0, -24, `${L === 'ko' ? unit.def.nameKo : unit.def.nameEn} Lv.${unit.level}`, {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '15px',
        color: '#4a3b5c',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    const upCost = unit.def.upgradeCost * unit.level;
    const up = this.add
      .text(-45, 16, `${t(L, 'upgradeUnit')} ★${upCost}`, {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '14px',
        color: '#6a4a20',
        backgroundColor: '#ffe6a7',
        padding: { x: 10, y: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    const sell = this.add
      .text(55, 16, t(L, 'sell'), {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '14px',
        color: '#fff',
        backgroundColor: '#ff6b8a',
        padding: { x: 12, y: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    up.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event.stopPropagation();
      if (this.stardust < upCost) {
        this.flashHint(t(L, 'notEnough'));
        return;
      }
      this.stardust -= upCost;
      unit.level += 1;
      unit.refreshBlockHp(this.mods);
      audio.click();
      this.updateHud();
      panel.destroy();
      this.overlayLayer = undefined;
    });
    sell.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event.stopPropagation();
      const refund = Math.floor(unit.def.cost * 0.5);
      this.stardust += refund;
      this.map.free(unit.col, unit.row);
      this.units = this.units.filter((u) => u !== unit);
      unit.destroy();
      this.selectedToy = null;
      audio.click();
      this.updateHud();
      panel.destroy();
      this.overlayLayer = undefined;
    });
    panel.add([bg, info, up, sell]);
    this.overlayLayer = panel;
    this.time.delayedCall(5000, () => {
      if (this.overlayLayer === panel) {
        panel.destroy();
        this.overlayLayer = undefined;
      }
    });
  }

  private flashHint(msg: string): void {
    this.hud.hint.setText(msg);
    this.tweens.add({ targets: this.hud.hint, alpha: 0.3, yoyo: true, duration: 120, repeat: 2 });
  }

  private spawnSparks(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const s = this.add.image(x, y, 'spark').setDepth(30);
      this.tweens.add({
        targets: s,
        x: x + Phaser.Math.Between(-40, 40),
        y: y + Phaser.Math.Between(-40, 40),
        alpha: 0,
        duration: 400,
        onComplete: () => s.destroy(),
      });
    }
  }

  private spawnEnemy(id: EnemyId): Enemy {
    const route = this.map.pickRoute();
    const start = route[0];
    const diff = DIFFICULTY[this.settings.difficulty];
    const scale = this.waves.scaleFor();
    const e = new Enemy(
      this,
      start.x,
      start.y,
      id,
      route,
      { hp: scale.hp * diff.hpMul, speed: scale.speed * diff.speedMul * this.globalEnemySpeedMul },
      this.mods,
    );
    e.setDepth(20);
    e.on('boss-summon', () => {
      for (let i = 0; i < 3; i++) this.enemies.push(this.spawnEnemy('dust'));
    });
    e.on('boss-cryburst', () => {
      this.cryAuraSlow = 0.4;
      this.time.delayedCall(2500, () => {
        this.cryAuraSlow = 0;
      });
      this.cameras.main.shake(200, 0.004);
    });
    e.on('boss-iceburst', () => {
      this.cryAuraSlow = 0.35;
      this.time.delayedCall(2200, () => {
        this.cryAuraSlow = 0;
      });
      this.castFreezeFromEnemy(e, true);
      this.cameras.main.shake(220, 0.005);
    });
    return e;
  }

  update(_t: number, delta: number): void {
    if (
      this.paused ||
      this.ended ||
      this.overlayMode === 'upgrade' ||
      this.overlayMode === 'stage' ||
      this.overlayMode === 'over' ||
      this.overlayMode === 'win'
    ) {
      return;
    }

    // Temp path block expiry
    if (this.map.temporaryBlock && this.time.now > this.map.temporaryBlock.until) {
      this.map.temporaryBlock = null;
    }

    const waveResult = this.waves.update(delta, (id) => {
      const e = this.spawnEnemy(id);
      this.enemies.push(e);
      return e;
    });
    if (waveResult.prepTick !== undefined) {
      this.hud.prep.setText(
        this.waves.phase === 'prep'
          ? `${t(this.lang(), 'nextWave')}… ${waveResult.prepTick}`
          : this.waves.current.isBoss
            ? 'BOSS!'
            : '',
      );
      this.hud.prep.setVisible(this.waves.phase === 'prep' || !!this.waves.current.isBoss);
    } else {
      this.hud.prep.setVisible(false);
    }

    const now = this.time.now;
    const moon = now < this.moonBuffUntil ? 1.35 : 1;

    // Units attack / support
    for (const unit of this.units) {
      if (unit.isFrozen(now)) continue;

      // Passive auras (teddy heal / slow) always tick
      if (unit.def.id === 'teddy') {
        const heal =
          (unit.def.healPerSec ?? 0) *
          this.mods.teddyHealMul *
          (delta / 1000) *
          (1 + (unit.level - 1) * 0.15);
        for (const other of this.units) {
          if (other.def.id === 'block' && Phaser.Math.Distance.Between(unit.x, unit.y, other.x, other.y) < 130) {
            other.healBlock(heal);
          }
        }
        const slow = (unit.def.slowAmount ?? 0) + this.mods.teddySlowBonus;
        for (const e of this.enemies) {
          if (e.hp > 0 && Phaser.Math.Distance.Between(unit.x, unit.y, e.x, e.y) <= (unit.def.slowRadius ?? 120)) {
            e.applySlow(slow, 400);
          }
        }
      }

      // Music box aura for fire rate is applied when attackers shoot
      let aura = 1;
      for (const mb of this.units) {
        if (mb.def.id !== 'musicbox' || mb.isFrozen(now)) continue;
        const r = mb.getRange(this.mods);
        if (Phaser.Math.Distance.Between(unit.x, unit.y, mb.x, mb.y) <= r) {
          aura += (mb.def.buffAtkSpeed ?? 0) * (1 + (mb.level - 1) * 0.1);
        }
      }
      let auraFirePenalty = 1 - this.cryAuraSlow;
      for (const cloud of this.enemies) {
        if (cloud.def.id === 'crycloud' && cloud.hp > 0) {
          const ar = cloud.def.auraRadius ?? 0;
          if (Phaser.Math.Distance.Between(unit.x, unit.y, cloud.x, cloud.y) <= ar) {
            auraFirePenalty = Math.min(auraFirePenalty, 1 - (cloud.def.auraSlowAllies ?? 0));
          }
        }
      }

      const canAttack =
        unit.def.fireRate > 0 ||
        unit.def.id === 'rattle' ||
        unit.def.id === 'robot' ||
        unit.def.id === 'musicbox' ||
        unit.def.id === 'teddy' ||
        unit.def.id === 'block';
      if (!canAttack) continue;

      unit.cooldown -= delta;
      if (unit.cooldown > 0) continue;

      const rate = unit.getFireRate(this.mods, aura * auraFirePenalty) || unit.def.fireRate;
      if (rate <= 0) continue;
      const dmg = unit.getDamage(this.mods, moon) * this.metaDamageMul;
      const fired = this.fireUnitAttack(unit, dmg);
      unit.cooldown = fired ? 1000 / Math.max(0.15, rate) : 120;
    }

    // Enemy freeze casts (ice sprite / cry cloud / bosses)
    this.processEnemyFreezes(now);

    // Projectiles
    for (const p of this.projectiles) p.updateProj(delta, this.enemies);
    this.projectiles = this.projectiles.filter((p) => {
      if (p.done) {
        p.destroy();
        return false;
      }
      return true;
    });

    // Enemies move + block collision / thorns
    for (const e of this.enemies) {
      e.updateEnemy(delta, now);
      for (const u of [...this.units]) {
        if (u.def.id !== 'block' || u.hp <= 0 || u.isFrozen(now)) continue;
        if (Phaser.Math.Distance.Between(e.x, e.y, u.x, u.y) < 28) {
          const contactDps = 12 * (delta / 1000) * (e.def.isBoss ? 3 : 1);
          const deadBlock = u.applyBlockDamage(contactDps);
          e.applySlow(0.7, 200);
          // Thorns reflect
          const thorns = (u.def.thorns ?? 0) * (1 + (u.level - 1) * 0.15);
          if (thorns > 0) {
            const td = contactDps * 8 * thorns; // convert tick into punchy reflect
            if (td > 0.4) {
              const dead = e.takeDamage(td);
              CombatFx.burst(this, e.x, e.y, 0xff8f6b, 4);
              if (dead) this.killEnemy(e);
            }
          }
          if (deadBlock) {
            this.map.free(u.col, u.row);
            this.units = this.units.filter((x) => x !== u);
            u.destroy();
            CombatFx.shockwave(this, u.x, u.y, 0xffd0b5, 50);
          }
        }
      }
      if (e.reachedEnd) {
        this.sleep -= e.def.sleepDamage;
        this.spawnSparks(e.x, e.y);
        e.destroy();
        this.enemies = this.enemies.filter((x) => x !== e);
        this.waves.onEnemyRemoved();
        this.cameras.main.shake(100, 0.005);
        this.updateHud();
        if (this.sleep <= 0) this.endGame(false);
      }
    }

    if (this.waves.checkClear(this.enemies.length)) {
      this.onWaveCleared();
    }
  }

  private processEnemyFreezes(now: number): void {
    for (const e of this.enemies) {
      if (!e.canCastFreeze(now)) continue;
      // Need at least one toy in range
      const range = e.def.freezeRange ?? 0;
      const candidates = this.units.filter(
        (u) => !u.isFrozen(now) && Phaser.Math.Distance.Between(e.x, e.y, u.x, u.y) <= range,
      );
      if (!candidates.length) continue;
      this.castFreezeFromEnemy(e, false);
    }
  }

  private castFreezeFromEnemy(e: Enemy, forceBurst: boolean): void {
    const now = this.time.now;
    const range = e.def.freezeRange ?? 160;
    const dur = e.def.freezeDurationMs ?? 3000;
    const maxTargets = forceBurst ? Math.max(3, e.def.freezeTargets ?? 3) : (e.def.freezeTargets ?? 1);
    const candidates = this.units
      .filter((u) => Phaser.Math.Distance.Between(e.x, e.y, u.x, u.y) <= range)
      .sort(
        (a, b) =>
          Phaser.Math.Distance.Between(e.x, e.y, a.x, a.y) -
          Phaser.Math.Distance.Between(e.x, e.y, b.x, b.y),
      )
      .slice(0, maxTargets);
    if (!candidates.length) {
      if (!forceBurst) return;
    }
    e.markFreezeCast(now);
    audio.freeze();
    CombatFx.iceFreeze(this, e.x, e.y);
    CombatFx.beam(this, e.x, e.y, candidates[0]?.x ?? e.x, candidates[0]?.y ?? e.y, 0xa8e8ff, 3);
    for (const u of candidates) {
      u.applyFreeze(dur);
      CombatFx.iceFreeze(this, u.x, u.y);
      CombatFx.floatText(this, u.x, u.y - 20, '❄ FREEZE', '#a8e8ff');
    }
    if (candidates.length) {
      this.flashHint(
        this.lang() === 'ko'
          ? `${e.def.nameKo}의 얼음! 장난감이 잠시 멈췄어요`
          : `${e.def.nameEn} froze your toys!`,
      );
    }
  }

  private fireUnitAttack(unit: ToyUnit, dmg: number): boolean {
    switch (unit.def.id) {
      case 'rattle':
        return this.attackRattle(unit, dmg);
      case 'robot':
        return this.attackRobot(unit, dmg);
      case 'musicbox':
        return this.attackMusicbox(unit, dmg);
      case 'block':
        return this.attackBlockSlam(unit, dmg);
      case 'teddy':
        return this.attackTeddy(unit, dmg);
      default:
        return false;
    }
  }

  private applyHit(
    enemy: Enemy,
    damage: number,
    opts?: { stunChance?: number; stunMs?: number; slow?: number; label?: string; color?: string },
  ): void {
    if (enemy.hp <= 0) return;
    audio.hit();
    const dead = enemy.takeDamage(damage);
    CombatFx.burst(this, enemy.x, enemy.y, 0xffe6a7, 5);
    CombatFx.floatText(this, enemy.x, enemy.y - 12, `-${Math.round(damage)}`, opts?.color ?? '#fff8fc');
    if (opts?.stunChance && Math.random() < opts.stunChance) {
      enemy.applyStun(opts.stunMs ?? 600);
      CombatFx.floatText(this, enemy.x + 10, enemy.y - 24, 'stun!', '#ffe6a7');
    }
    if (opts?.slow) enemy.applySlow(opts.slow, 700);
    if (dead) this.killEnemy(enemy);
  }

  /** Sonic pulse: splash ring + optional bounce shot */
  private attackRattle(unit: ToyUnit, dmg: number): boolean {
    const target = unit.findTarget(this.enemies, this.mods);
    if (!target) return false;
    audio.rattle();
    CombatFx.recoil(this, unit, target.x, target.y);
    CombatFx.shockwave(this, unit.x, unit.y, 0xff9ec4, unit.getRange(this.mods) * 0.55);

    // Instant splash on nearby foes
    const splashR = 55 + unit.level * 6;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dist = Phaser.Math.Distance.Between(unit.x, unit.y, e.x, e.y);
      if (dist <= splashR) {
        this.applyHit(e, dmg * (e === target ? 1 : 0.55), {
          stunChance: unit.getStunChance(this.mods) * (e === target ? 1 : 0.5),
          stunMs: unit.def.stunMs,
          color: '#ffb7d5',
        });
      }
    }

    // Follow-up wobble projectile
    const proj = new Projectile(
      this,
      unit.x,
      unit.y,
      target,
      unit.def.projectileSpeed,
      dmg * 0.6,
      (enemy, damage) => this.applyHit(enemy, damage, { color: '#ffd76a' }),
      { style: 'wave', tint: 0xff9ec4, splashR: 36, onSplash: (x, y) => CombatFx.ring(this, x, y, 0xffb7d5, 6, 40) },
    );
    this.projectiles.push(proj);
    return true;
  }

  /** Laser bolt with pierce + beam telegraph */
  private attackRobot(unit: ToyUnit, dmg: number): boolean {
    const target = unit.findTarget(this.enemies, this.mods);
    if (!target) return false;
    audio.laser();
    CombatFx.recoil(this, unit, target.x, target.y);
    CombatFx.beam(this, unit.x, unit.y, target.x, target.y, 0x8ec8ff, 5);
    CombatFx.burst(this, unit.x, unit.y, 0xffffff, 6);

    const proj = new Projectile(
      this,
      unit.x,
      unit.y,
      target,
      unit.def.projectileSpeed,
      dmg,
      (enemy, damage) => this.applyHit(enemy, damage, { color: '#a8d8ff' }),
      {
        style: 'bolt',
        tint: 0x8ec8ff,
        pierceLeft: 1 + Math.floor((unit.level - 1) / 2),
        scale: 1.1,
      },
    );
    this.projectiles.push(proj);
    return true;
  }

  /** Music pulse: notes + aura damage */
  private attackMusicbox(unit: ToyUnit, dmg: number): boolean {
    const r = unit.getRange(this.mods);
    audio.note();
    CombatFx.ring(this, unit.x, unit.y, 0xd7c6ff, 10, r, 400, 0.45);
    for (let i = 0; i < 3; i++) {
      this.time.delayedCall(i * 70, () => CombatFx.note(this, unit.x + Phaser.Math.Between(-20, 20), unit.y - 10));
    }
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      if (Phaser.Math.Distance.Between(unit.x, unit.y, e.x, e.y) <= r) {
        this.applyHit(e, dmg, { slow: 0.12, color: '#d7c6ff' });
      }
    }
    return true;
  }

  /** Ground slam around the block */
  private attackBlockSlam(unit: ToyUnit, dmg: number): boolean {
    const r = unit.getRange(this.mods);
    const foes = this.enemies.filter(
      (e) => e.hp > 0 && Phaser.Math.Distance.Between(unit.x, unit.y, e.x, e.y) <= r,
    );
    if (!foes.length) return false;
    audio.slam();
    this.cameras.main.shake(80, 0.003);
    CombatFx.shockwave(this, unit.x, unit.y, 0xff8f6b, r);
    CombatFx.burst(this, unit.x, unit.y, 0xffd0b5, 10);
    for (const e of foes) {
      this.applyHit(e, dmg, { slow: 0.35, color: '#ff8f6b' });
      // Knock visual
      const ang = Phaser.Math.Angle.Between(unit.x, unit.y, e.x, e.y);
      this.tweens.add({
        targets: e,
        x: e.x + Math.cos(ang) * 10,
        y: e.y + Math.sin(ang) * 10,
        duration: 80,
        yoyo: true,
      });
    }
    return true;
  }

  /** Heart shot + heal pulse */
  private attackTeddy(unit: ToyUnit, dmg: number): boolean {
    const target = unit.findTarget(this.enemies, this.mods);
    audio.heal();
    CombatFx.heart(this, unit.x, unit.y - 8);
    CombatFx.ring(this, unit.x, unit.y, 0xffb7d5, 8, 50, 300, 0.4);
    // Heal pulse on nearby blocks
    for (const other of this.units) {
      if (other.def.id === 'block' && Phaser.Math.Distance.Between(unit.x, unit.y, other.x, other.y) < 130) {
        other.healBlock(4 + unit.level);
        CombatFx.floatText(this, other.x, other.y - 18, '+♥', '#ff7aaa');
      }
    }
    if (!target) return true; // heal pulse still counts
    CombatFx.recoil(this, unit, target.x, target.y);
    const proj = new Projectile(
      this,
      unit.x,
      unit.y,
      target,
      unit.def.projectileSpeed,
      dmg,
      (enemy, damage) =>
        this.applyHit(enemy, damage, {
          slow: (unit.def.slowAmount ?? 0.28) + 0.1,
          color: '#ff7aaa',
        }),
      { style: 'heart', splashR: 28, onSplash: (x, y) => CombatFx.heart(this, x, y) },
    );
    this.projectiles.push(proj);
    return true;
  }

  private killEnemy(enemy: Enemy): void {
    const diff = DIFFICULTY[this.settings.difficulty];
    const scale = this.waves.scaleFor();
    const reward = Math.round(enemy.def.reward * scale.reward * diff.rewardMul * this.mods.stardustMul);
    this.stardust += reward;
    audio.kill();
    this.spawnSparks(enemy.x, enemy.y);
    enemy.destroy();
    this.enemies = this.enemies.filter((e) => e !== enemy);
    this.waves.onEnemyRemoved();
    this.updateHud();
  }

  private onWaveCleared(): void {
    audio.wave();
    const meta = loadMeta();
    meta.bestWave = Math.max(meta.bestWave, this.waves.waveNumber);
    saveMeta(meta);

    if (this.waves.isLast) {
      this.endGame(true);
      return;
    }

    // After stage-1 finale, queue map transition once upgrade is picked
    if (this.waves.clearedStage1) {
      this.pendingStage2 = true;
    }

    if (Math.random() < (this.waves.current.eventChance ?? 0.3) && !this.pendingStage2) {
      this.triggerRandomEvent();
    }

    this.showUpgradeOverlay();
  }

  private triggerRandomEvent(): void {
    const roll = Math.random();
    const L = this.lang();
    if (roll < 0.33) {
      this.globalEnemySpeedMul = 1.2;
      this.time.delayedCall(8000, () => {
        this.globalEnemySpeedMul = 1;
      });
      this.flashHint(t(L, 'eventMom'));
    } else if (roll < 0.66) {
      const tile = this.map.randomPathTile();
      if (tile) {
        this.map.temporaryBlock = { col: tile.col, row: tile.row, until: this.time.now + 6000 };
      }
      this.flashHint(t(L, 'eventToss'));
    } else {
      this.moonBuffUntil = this.time.now + 10000;
      this.flashHint(t(L, 'eventMoon'));
    }
  }

  private showUpgradeOverlay(): void {
    this.overlayMode = 'upgrade';
    this.overlayLayer?.destroy();
    const L = this.lang();
    const choices = pickThreeUpgrades(this.usedUpgrades);
    // Safety: never soft-lock if the catalog fails to produce choices
    if (choices.length === 0) {
      this.overlayMode = 'none';
      this.waves.advance();
      if (this.pendingStage2) {
        this.showStage2Intro();
      } else {
        this.waves.startPrep(this.waves.current.prepSeconds ?? PREP_SECONDS);
        this.updateHud();
      }
      return;
    }
    const root = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2).setDepth(100);
    const veil = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1f1830, 0.55).setInteractive();
    const panel = this.add.image(0, -20, 'panel').setScale(1.35, 1.2);
    const title = this.add
      .text(0, -140, t(L, 'waveClear'), {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '32px',
        color: '#4a3b5c',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    const sub = this.add
      .text(0, -100, t(L, 'pickUpgrade'), {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '16px',
        color: '#6a5a7a',
      })
      .setOrigin(0.5);
    root.add([veil, panel, title, sub]);

    choices.forEach((up, i) => {
      const y = -40 + i * 78;
      const btn = this.add
        .image(0, y, 'btn')
        .setDisplaySize(380, 64)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(0, y, L === 'ko' ? up.textKo : up.textEn, {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '18px',
          color: '#4a3b5c',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      btn.on('pointerover', () => btn.setTint(0xffe0ef));
      btn.on('pointerout', () => btn.clearTint());
      btn.on('pointerdown', (p: Phaser.Input.Pointer) => {
        p.event.stopPropagation();
        this.applyUpgrade(up, root);
      });
      root.add([btn, label]);
    });
    this.overlayLayer = root;
  }

  private applyUpgrade(up: RogueUpgrade, root: Phaser.GameObjects.Container): void {
    audio.click();
    up.apply(this.mods);
    this.usedUpgrades.add(up.id);
    if (up.id === 'bedHeal') this.sleep = Math.min(this.sleepMax, this.sleep + 20);
    if (up.id === 'startDust') this.stardust += 40;
    this.units.forEach((u) => u.refreshBlockHp(this.mods));
    root.destroy();
    this.overlayLayer = undefined;
    this.overlayMode = 'none';
    this.waves.advance();
    if (this.pendingStage2) {
      this.showStage2Intro();
      return;
    }
    this.waves.startPrep(this.waves.current.prepSeconds ?? PREP_SECONDS);
    this.updateHud();
  }

  private showStage2Intro(): void {
    this.overlayMode = 'stage';
    this.overlayLayer?.destroy();
    const L = this.lang();
    const root = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2).setDepth(110);
    root.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x120c22, 0.7).setInteractive());
    root.add(this.add.image(0, -10, 'panel').setScale(1.45, 1.35));
    root.add(
      this.add
        .text(0, -130, t(L, 'stageClear'), {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '26px',
          color: '#4a3b5c',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
    root.add(
      this.add
        .text(0, -80, t(L, 'stage2Title'), {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '30px',
          color: '#6a3d8a',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
    root.add(
      this.add
        .text(0, 10, t(L, 'stage2Body'), {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '16px',
          color: '#5a4a6a',
          align: 'center',
          lineSpacing: 8,
          wordWrap: { width: 400 },
        })
        .setOrigin(0.5),
    );
    const btn = this.add.image(0, 130, 'btn').setInteractive({ useHandCursor: true });
    const tx = this.add
      .text(0, 130, t(L, 'stage2Go'), {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '20px',
        color: '#4a3b5c',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    btn.on('pointerdown', () => {
      audio.click();
      root.destroy();
      this.overlayLayer = undefined;
      this.beginStage2();
    });
    root.add([btn, tx]);
    this.overlayLayer = root;
  }

  private beginStage2(): void {
    this.pendingStage2 = false;
    this.overlayMode = 'none';
    this.clearShopSelection();

    this.map.loadStage(2);
    this.map.draw(this, this.mapLayer);

    let refund = 0;
    const kept: ToyUnit[] = [];
    for (const u of this.units) {
      const kind = this.map.tiles[u.row]?.[u.col];
      const stillOk =
        kind === 'floor' || (u.def.id === 'block' && kind === 'path');
      if (stillOk) {
        this.map.occupy(u.col, u.row);
        const p = tileToWorld(u.col, u.row);
        u.setPosition(p.x, p.y);
        kept.push(u);
      } else {
        refund += Math.floor(u.def.cost * 0.6);
        u.destroy();
      }
    }
    this.units = kept;
    this.selectedToy = null;
    this.stardust += 80 + refund;
    this.sleep = Math.min(this.sleepMax, this.sleep + 30);
    this.cameras.main.flash(400, 40, 20, 70);
    this.waves.startPrep(this.waves.current.prepSeconds ?? PREP_SECONDS);
    this.updateHud();
    this.flashHint(this.lang() === 'ko' ? this.map.layout.nameKo : this.map.layout.nameEn);
  }

  private togglePause(): void {
    if (this.overlayMode === 'upgrade' || this.ended) return;
    if (this.overlayMode === 'pause') {
      this.overlayLayer?.destroy();
      this.overlayLayer = undefined;
      this.overlayMode = 'none';
      this.paused = false;
      return;
    }
    this.paused = true;
    this.overlayMode = 'pause';
    const L = this.lang();
    const root = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2).setDepth(100);
    root.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1f1830, 0.55).setInteractive());
    root.add(this.add.image(0, 0, 'panel'));
    root.add(
      this.add
        .text(0, -80, t(L, 'pause'), {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '28px',
          color: '#4a3b5c',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
    const mk = (y: number, label: string, fn: () => void) => {
      const b = this.add.image(0, y, 'btn-alt').setInteractive({ useHandCursor: true });
      const tx = this.add
        .text(0, y, label, {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '18px',
          color: '#4a3b5c',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      b.on('pointerdown', fn);
      root.add([b, tx]);
    };
    mk(-10, t(L, 'resume'), () => this.togglePause());
    mk(55, t(L, 'toTitle'), () => this.scene.start('TitleScene'));
    this.overlayLayer = root;
  }

  private endGame(win: boolean): void {
    this.ended = true;
    this.overlayMode = win ? 'win' : 'over';
    if (win) audio.win();
    else audio.lose();
    const meta = loadMeta();
    if (win) {
      meta.wins += 1;
      meta.stardustBank += 50;
    } else {
      meta.stardustBank += Math.floor(this.waves.waveNumber * 3);
    }
    meta.bestWave = Math.max(meta.bestWave, this.waves.waveNumber);
    saveMeta(meta);

    const L = this.lang();
    const root = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2).setDepth(120);
    root.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1f1830, 0.6).setInteractive());
    root.add(this.add.image(0, 0, 'panel').setScale(1.2));
    root.add(
      this.add
        .text(0, -70, win ? t(L, 'victory') : t(L, 'gameOver'), {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '28px',
          color: '#4a3b5c',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 340 },
        })
        .setOrigin(0.5),
    );
    const mk = (y: number, tex: string, label: string, fn: () => void) => {
      const b = this.add.image(0, y, tex).setInteractive({ useHandCursor: true });
      const tx = this.add
        .text(0, y, label, {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '18px',
          color: '#4a3b5c',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      b.on('pointerdown', () => {
        audio.click();
        fn();
      });
      root.add([b, tx]);
    };
    mk(10, 'btn', t(L, 'retry'), () => this.scene.restart());
    mk(75, 'btn-alt', t(L, 'toTitle'), () => this.scene.start('TitleScene'));
    this.overlayLayer = root;
  }
}
