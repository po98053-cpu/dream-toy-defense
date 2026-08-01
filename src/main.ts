import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './game/data/gameConfig';
import { BootScene } from './game/scenes/BootScene';
import { TitleScene } from './game/scenes/TitleScene';
import { GameScene } from './game/scenes/GameScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#2a2438',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    expandParent: true,
  },
  input: {
    activePointers: 3,
    windowEvents: true,
  },
  scene: [BootScene, TitleScene, GameScene],
  render: {
    antialias: true,
    pixelArt: false,
    powerPreference: 'high-performance',
  },
  audio: {
    disableWebAudio: false,
  },
  disableContextMenu: true,
  banner: false,
};

const game = new Phaser.Game(config);

// Hide rotate hint once the user turns landscape or taps through
const hint = document.getElementById('rotate-hint');
const hideHint = () => {
  if (!hint) return;
  if (window.matchMedia('(orientation: landscape)').matches || window.innerWidth > window.innerHeight) {
    hint.style.display = 'none';
  }
};
window.addEventListener('orientationchange', () => setTimeout(hideHint, 200));
window.addEventListener('resize', hideHint);
hint?.addEventListener('pointerdown', () => {
  if (hint) hint.style.display = 'none';
});
// Allow dismissing after a moment so portrait play is still possible
setTimeout(() => {
  if (hint) hint.style.pointerEvents = 'auto';
}, 800);

declare global {
  interface Window {
    __TOY_GAME__?: Phaser.Game;
  }
}
window.__TOY_GAME__ = game;
