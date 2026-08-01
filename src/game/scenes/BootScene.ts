import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../data/gameConfig';
import { generatePlaceholderTextures, punchStudioBackground } from '../utils/textures';

const REAL_ART_KEYS = [
  'unit-rattle',
  'unit-robot',
  'unit-musicbox',
  'unit-block',
  'unit-teddy',
  'enemy-dust',
  'enemy-slime',
  'enemy-mosquito',
  'enemy-crycloud',
  'enemy-diaper',
  'enemy-nightmare',
  'enemy-mosquitoqueen',
  'enemy-blankething',
  'bed',
] as const;

export class BootScene extends Phaser.Scene {
  private loadFailed = new Set<string>();

  constructor() {
    super('BootScene');
  }

  preload(): void {
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      this.loadFailed.add(file.key);
    });
    for (const key of REAL_ART_KEYS) {
      this.load.image(`raw-${key}`, `assets/${key}.png`);
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.night);

    // Procedural tiles/UI/FX + canvas fallback characters
    generatePlaceholderTextures(this);

    // Overlay realist PNGs where load succeeded
    for (const key of REAL_ART_KEYS) {
      const rawKey = `raw-${key}`;
      if (this.loadFailed.has(rawKey) || !this.textures.exists(rawKey)) continue;
      // Move raw image onto gameplay key, then punch cream background
      if (this.textures.exists(key)) this.textures.remove(key);
      // Create texture from raw image source
      const img = this.textures.get(rawKey).getSourceImage() as HTMLImageElement;
      const canvas = this.textures.createCanvas(key, img.width, img.height);
      if (!canvas) continue;
      canvas.getContext().drawImage(img, 0, 0);
      canvas.refresh();
      punchStudioBackground(this, key);
      this.textures.remove(rawKey);
    }

    const label = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '★', {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '48px',
        color: '#ffd76a',
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: label,
      scale: 1.2,
      alpha: 0.5,
      duration: 400,
      yoyo: true,
      onComplete: () => this.scene.start('TitleScene'),
    });
  }
}
