import Phaser from 'phaser';

/** Lightweight WebAudio beeps — no external files needed. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  enabled = true;

  setEnabled(on: boolean): void {
    this.enabled = on;
  }

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.04): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  click(): void {
    this.tone(660, 0.08, 'triangle', 0.03);
  }

  place(): void {
    this.tone(520, 0.1, 'square', 0.025);
    this.tone(780, 0.12, 'sine', 0.02);
  }

  hit(): void {
    this.tone(240, 0.05, 'sawtooth', 0.02);
  }

  rattle(): void {
    this.tone(880, 0.05, 'triangle', 0.03);
    this.tone(660, 0.07, 'square', 0.02);
    this.tone(990, 0.06, 'triangle', 0.02);
  }

  laser(): void {
    this.tone(1200, 0.04, 'sawtooth', 0.025);
    this.tone(400, 0.08, 'square', 0.015);
  }

  note(): void {
    this.tone(523, 0.08, 'sine', 0.03);
    this.tone(659, 0.1, 'sine', 0.025);
  }

  slam(): void {
    this.tone(90, 0.12, 'sawtooth', 0.04);
    this.tone(160, 0.08, 'triangle', 0.03);
  }

  heal(): void {
    this.tone(700, 0.08, 'sine', 0.025);
    this.tone(940, 0.1, 'sine', 0.02);
  }

  freeze(): void {
    this.tone(980, 0.1, 'sine', 0.03);
    this.tone(1320, 0.12, 'triangle', 0.025);
    this.tone(560, 0.14, 'sine', 0.02);
  }

  kill(): void {
    this.tone(880, 0.08, 'triangle', 0.03);
    this.tone(1180, 0.1, 'sine', 0.02);
  }

  wave(): void {
    this.tone(392, 0.12, 'sine', 0.03);
    this.tone(523, 0.14, 'sine', 0.03);
    this.tone(659, 0.18, 'sine', 0.03);
  }

  lose(): void {
    this.tone(300, 0.2, 'triangle', 0.04);
    this.tone(220, 0.28, 'triangle', 0.04);
  }

  win(): void {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.15, 'sine', 0.035), i * 90);
    });
  }

  attachUnlock(scene: Phaser.Scene): void {
    scene.input.once('pointerdown', () => this.ensure());
  }
}

export const audio = new AudioManager();
