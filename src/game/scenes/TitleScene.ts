import Phaser from 'phaser';
import { COLORS, DIFFICULTY, GAME_HEIGHT, GAME_WIDTH, type DifficultyId } from '../data/gameConfig';
import { t, type Lang } from '../data/i18n';
import { audio } from '../managers/AudioManager';
import {
  loadMeta,
  loadSettings,
  META_COSTS,
  saveMeta,
  saveSettings,
  type SettingsState,
} from '../managers/SaveManager';

export class TitleScene extends Phaser.Scene {
  private settings!: SettingsState;
  private root?: Phaser.GameObjects.Container;

  constructor() {
    super('TitleScene');
  }

  create(): void {
    this.settings = loadSettings();
    audio.setEnabled(this.settings.sound);
    audio.attachUnlock(this);
    this.drawBackground();
    this.renderMain();
  }

  private drawBackground(): void {
    const g = this.add.graphics();
    g.fillGradientStyle(0x3d3158, 0x3d3158, 0x1e1730, 0x1e1730, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    // Soft nursery glow
    g.fillStyle(0xffb7d5, 0.15);
    g.fillCircle(GAME_WIDTH * 0.3, GAME_HEIGHT * 0.35, 180);
    g.fillStyle(0xa8d8ff, 0.18);
    g.fillCircle(GAME_WIDTH * 0.7, GAME_HEIGHT * 0.4, 200);
    g.fillStyle(0xffe6a7, 0.12);
    g.fillCircle(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.7, 220);

    // Floating toys decoration
    const toys = ['unit-rattle', 'unit-robot', 'unit-teddy', 'unit-musicbox', 'unit-block'];
    toys.forEach((key, i) => {
      const img = this.add.image(140 + i * 220, 560, key).setAlpha(0.92).setDisplaySize(72, 72);
      this.tweens.add({
        targets: img,
        y: img.y - 12,
        duration: 1200 + i * 100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });
  }

  private clearUi(): void {
    this.root?.destroy(true);
    this.root = undefined;
  }

  private renderMain(): void {
    this.clearUi();
    const L = this.settings.lang;
    const root = this.add.container(0, 0);
    this.root = root;

    const title = this.add
      .text(GAME_WIDTH / 2, 150, t(L, 'title'), {
        fontFamily: 'Jua, Nunito, sans-serif',
        fontSize: '64px',
        color: '#fff8fc',
        stroke: '#4a3b5c',
        strokeThickness: 8,
      })
      .setOrigin(0.5);
    const sub = this.add
      .text(GAME_WIDTH / 2, 215, t(L, 'titleEnSub'), {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '22px',
        color: '#ffd76a',
      })
      .setOrigin(0.5);
    const tag = this.add
      .text(GAME_WIDTH / 2, 255, t(L, 'tagline'), {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '18px',
        color: '#e8d9f5',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: title,
      scale: 1.04,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    root.add([title, sub, tag]);
    root.add(this.mkBtn(GAME_WIDTH / 2, 340, 'btn', t(L, 'start'), () => this.startGame()));
    root.add(this.mkBtn(GAME_WIDTH / 2, 410, 'btn-alt', t(L, 'howto'), () => this.renderHowto()));
    root.add(this.mkBtn(GAME_WIDTH / 2, 480, 'btn-alt', t(L, 'options'), () => this.renderOptions()));

    const meta = loadMeta();
    root.add(
      this.add
        .text(GAME_WIDTH / 2, 640, `Best Wave ${meta.bestWave}  ·  Wins ${meta.wins}  ·  Bank ★${meta.stardustBank}`, {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '14px',
          color: '#cbb8e0',
        })
        .setOrigin(0.5),
    );
  }

  private mkBtn(
    x: number,
    y: number,
    tex: string,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const img = this.add
      .image(0, 0, tex)
      .setDisplaySize(260, 64)
      .setInteractive(
        new Phaser.Geom.Rectangle(-140, -40, 280, 80),
        Phaser.Geom.Rectangle.Contains,
      );
    const text = this.add
      .text(0, 0, label, {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '24px',
        color: '#4a3b5c',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    img.on('pointerover', () => {
      img.setTint(0xffe8f4);
      c.setScale(1.05);
    });
    img.on('pointerout', () => {
      img.clearTint();
      c.setScale(1);
    });
    img.on('pointerdown', () => {
      audio.click();
      onClick();
    });
    c.add([img, text]);
    return c;
  }

  private startGame(): void {
    if (!this.settings.seenTutorial) {
      this.renderTutorial(true);
      return;
    }
    this.scene.start('GameScene');
  }

  private renderTutorial(thenStart: boolean): void {
    this.clearUi();
    const L = this.settings.lang;
    const root = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.root = root;
    root.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1e1730, 0.55).setInteractive());
    root.add(this.add.image(0, 0, 'panel').setScale(1.4, 1.35));
    root.add(
      this.add
        .text(0, -150, t(L, 'tutorialTitle'), {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '28px',
          color: '#4a3b5c',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
    root.add(
      this.add
        .text(0, -20, t(L, 'tutorialBody'), {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '16px',
          color: '#5a4a6a',
          align: 'left',
          lineSpacing: 8,
          wordWrap: { width: 420 },
        })
        .setOrigin(0.5),
    );
    root.add(
      this.mkBtn(0, 140, 'btn', t(L, 'gotIt'), () => {
        this.settings.seenTutorial = true;
        saveSettings(this.settings);
        if (thenStart) this.scene.start('GameScene');
        else this.renderMain();
      }),
    );
  }

  private renderHowto(): void {
    this.clearUi();
    const L = this.settings.lang;
    const root = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.root = root;
    root.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1e1730, 0.55).setInteractive());
    root.add(this.add.image(0, 0, 'panel').setScale(1.35, 1.25));
    root.add(
      this.add
        .text(0, -120, t(L, 'howto'), {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '28px',
          color: '#4a3b5c',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
    root.add(
      this.add
        .text(0, -10, t(L, 'howToBody'), {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '17px',
          color: '#5a4a6a',
          align: 'center',
          lineSpacing: 10,
          wordWrap: { width: 400 },
        })
        .setOrigin(0.5),
    );
    root.add(this.mkBtn(0, 120, 'btn-alt', t(L, 'close'), () => this.renderMain()));
  }

  private renderOptions(): void {
    this.clearUi();
    const L = this.settings.lang;
    const root = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.root = root;
    root.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1e1730, 0.55).setInteractive());
    root.add(this.add.image(0, 0, 'panel').setScale(1.45, 1.55));
    root.add(
      this.add
        .text(0, -200, t(L, 'options'), {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '28px',
          color: '#4a3b5c',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );

    const soundLabel = this.settings.sound ? t(L, 'soundOn') : t(L, 'soundOff');
    root.add(
      this.mkBtn(0, -130, 'btn', soundLabel, () => {
        this.settings.sound = !this.settings.sound;
        audio.setEnabled(this.settings.sound);
        saveSettings(this.settings);
        this.renderOptions();
      }),
    );

    root.add(
      this.mkBtn(0, -60, 'btn-alt', `${t(L, 'language')}: ${L === 'ko' ? '한국어' : 'English'}`, () => {
        this.settings.lang = (this.settings.lang === 'ko' ? 'en' : 'ko') as Lang;
        saveSettings(this.settings);
        this.renderOptions();
      }),
    );

    const diffs: DifficultyId[] = ['easy', 'normal', 'hard'];
    const di = diffs.indexOf(this.settings.difficulty);
    root.add(
      this.mkBtn(
        0,
        10,
        'btn-alt',
        `${t(L, 'difficulty')}: ${t(L, DIFFICULTY[this.settings.difficulty].labelKey as 'diffEasy')}`,
        () => {
          this.settings.difficulty = diffs[(di + 1) % diffs.length];
          saveSettings(this.settings);
          this.renderOptions();
        },
      ),
    );

    root.add(
      this.mkBtn(0, 80, 'btn', t(L, 'permanent'), () => this.renderMeta()),
    );
    root.add(this.mkBtn(0, 160, 'btn-alt', t(L, 'close'), () => this.renderMain()));
  }

  private renderMeta(): void {
    this.clearUi();
    const L = this.settings.lang;
    const meta = loadMeta();
    const root = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.root = root;
    root.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1e1730, 0.55).setInteractive());
    root.add(this.add.image(0, 0, 'panel').setScale(1.5, 1.55));
    root.add(
      this.add
        .text(0, -200, `${t(L, 'permanent')}  ★${meta.stardustBank}`, {
          fontFamily: 'Nunito, Jua, sans-serif',
          fontSize: '24px',
          color: '#4a3b5c',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );

    const row = (
      y: number,
      label: string,
      level: number,
      costs: number[],
      onBuy: () => void,
    ) => {
      const cost = costs[level] ?? null;
      const txt = cost == null ? t(L, 'owned') : `${t(L, 'buy')} ★${cost}`;
      root.add(
        this.add
          .text(-180, y, `${label} (Lv ${level})`, {
            fontFamily: 'Nunito, sans-serif',
            fontSize: '15px',
            color: '#4a3b5c',
          })
          .setOrigin(0, 0.5),
      );
      const b = this.add
        .text(120, y, txt, {
          fontFamily: 'Nunito, sans-serif',
          fontSize: '14px',
          color: '#4a3b5c',
          backgroundColor: '#ffe6a7',
          padding: { x: 10, y: 6 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      b.on('pointerdown', () => {
        if (cost == null || meta.stardustBank < cost) return;
        meta.stardustBank -= cost;
        onBuy();
        saveMeta(meta);
        audio.click();
        this.renderMeta();
      });
      root.add(b);
    };

    row(-110, t(L, 'metaAttack', { n: 5 }), meta.attackLevel, META_COSTS.attack, () => {
      meta.attackLevel += 1;
    });
    row(-50, t(L, 'metaStart', { n: 15 }), meta.startDustLevel, META_COSTS.startDust, () => {
      meta.startDustLevel += 1;
    });
    row(10, t(L, 'metaSleep', { n: 10 }), meta.sleepLevel, META_COSTS.sleep, () => {
      meta.sleepLevel += 1;
    });

    root.add(this.mkBtn(0, 120, 'btn-alt', t(L, 'close'), () => this.renderOptions()));
  }
}
