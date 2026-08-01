import Phaser from 'phaser';

/** Lightweight combat VFX helpers shared by all attack styles. */
export class CombatFx {
  static ring(
    scene: Phaser.Scene,
    x: number,
    y: number,
    color: number,
    startR: number,
    endR: number,
    duration = 280,
    alpha = 0.55,
  ): void {
    const g = scene.add.graphics().setDepth(28);
    const state = { r: startR, a: alpha };
    const draw = () => {
      g.clear();
      g.lineStyle(3, color, state.a);
      g.strokeCircle(x, y, state.r);
    };
    draw();
    scene.tweens.add({
      targets: state,
      r: endR,
      a: 0,
      duration,
      ease: 'Cubic.easeOut',
      onUpdate: draw,
      onComplete: () => g.destroy(),
    });
  }

  static burst(scene: Phaser.Scene, x: number, y: number, color: number, count = 8): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const dist = 18 + Math.random() * 28;
      const spark = scene.add.circle(x, y, 3 + Math.random() * 3, color, 0.95).setDepth(30);
      scene.tweens.add({
        targets: spark,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 220 + Math.random() * 120,
        onComplete: () => spark.destroy(),
      });
    }
  }

  static beam(
    scene: Phaser.Scene,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    width = 4,
  ): void {
    const g = scene.add.graphics().setDepth(27);
    g.lineStyle(width + 4, 0xffffff, 0.35);
    g.lineBetween(x1, y1, x2, y2);
    g.lineStyle(width, color, 0.95);
    g.lineBetween(x1, y1, x2, y2);
    scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: 140,
      onComplete: () => g.destroy(),
    });
  }

  static floatText(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    color = '#fff8fc',
  ): void {
    const t = scene.add
      .text(x, y, text, {
        fontFamily: 'Nunito, Jua, sans-serif',
        fontSize: '14px',
        color,
        stroke: '#3a2f4a',
        strokeThickness: 3,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(40);
    scene.tweens.add({
      targets: t,
      y: y - 28,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  static recoil(scene: Phaser.Scene, target: Phaser.GameObjects.Container, towardX: number, towardY: number): void {
    const ang = Phaser.Math.Angle.Between(target.x, target.y, towardX, towardY);
    const ox = target.x;
    const oy = target.y;
    scene.tweens.add({
      targets: target,
      x: ox - Math.cos(ang) * 6,
      y: oy - Math.sin(ang) * 6,
      duration: 50,
      yoyo: true,
    });
  }

  static note(scene: Phaser.Scene, x: number, y: number): void {
    const n = scene.add
      .text(x, y, Math.random() > 0.5 ? '♪' : '♫', {
        fontSize: '20px',
        color: '#d7c6ff',
      })
      .setOrigin(0.5)
      .setDepth(29);
    scene.tweens.add({
      targets: n,
      y: y - 40,
      x: x + Phaser.Math.Between(-20, 20),
      alpha: 0,
      duration: 700,
      onComplete: () => n.destroy(),
    });
  }

  static heart(scene: Phaser.Scene, x: number, y: number): void {
    const h = scene.add
      .text(x, y, '♥', { fontSize: '16px', color: '#ff7aaa' })
      .setOrigin(0.5)
      .setDepth(29);
    scene.tweens.add({
      targets: h,
      y: y - 30,
      alpha: 0,
      scale: 1.4,
      duration: 500,
      onComplete: () => h.destroy(),
    });
  }

  static iceFreeze(scene: Phaser.Scene, x: number, y: number): void {
    CombatFx.ring(scene, x, y, 0xa8e8ff, 6, 48, 360, 0.75);
    CombatFx.ring(scene, x, y, 0xffffff, 4, 36, 280, 0.5);
    CombatFx.burst(scene, x, y, 0xd8f6ff, 10);
    const flake = scene.add.text(x, y, '❄', { fontSize: '22px' }).setOrigin(0.5).setDepth(31);
    scene.tweens.add({
      targets: flake,
      y: y - 24,
      alpha: 0,
      scale: 1.5,
      duration: 450,
      onComplete: () => flake.destroy(),
    });
  }

  static shockwave(
    scene: Phaser.Scene,
    x: number,
    y: number,
    color: number,
    radius: number,
  ): void {
    CombatFx.ring(scene, x, y, color, 8, radius, 320, 0.7);
    CombatFx.ring(scene, x, y, 0xffffff, 4, radius * 0.7, 240, 0.35);
  }
}
