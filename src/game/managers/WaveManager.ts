import { WAVES, WAVES_PER_STAGE, waveScale, type WaveDef } from '../data/waves';
import type { EnemyId } from '../data/enemies';
import type { RunModifiers } from '../data/upgrades';
import { Enemy } from '../entities/Enemy';

export type WavePhase = 'prep' | 'spawning' | 'combat' | 'clear';

export class WaveManager {
  waveIndex = 0;
  phase: WavePhase = 'prep';
  prepLeft = 0;
  private spawnQueue: { id: EnemyId; at: number }[] = [];
  private elapsed = 0;
  private activeCount = 0;

  get current(): WaveDef {
    return WAVES[this.waveIndex];
  }

  /** Global wave number 1..30 */
  get waveNumber(): number {
    return this.waveIndex + 1;
  }

  get stage(): 1 | 2 {
    return this.current.stage;
  }

  /** Wave within current stage 1..15 */
  get stageWave(): number {
    return ((this.waveNumber - 1) % WAVES_PER_STAGE) + 1;
  }

  get isLast(): boolean {
    return this.waveIndex >= WAVES.length - 1;
  }

  /** True when the wave just cleared was the end of stage 1 (wave 15). */
  get clearedStage1(): boolean {
    return this.waveNumber === WAVES_PER_STAGE;
  }

  get enteringStage2(): boolean {
    return this.waveNumber === WAVES_PER_STAGE && !this.isLast;
  }

  startPrep(seconds: number): void {
    this.phase = 'prep';
    this.prepLeft = seconds;
    this.elapsed = 0;
    this.spawnQueue = [];
  }

  beginWave(): void {
    this.phase = 'spawning';
    this.elapsed = 0;
    this.spawnQueue = [];
    const wave = this.current;
    for (const g of wave.groups) {
      const base = g.delayMs ?? 0;
      for (let i = 0; i < g.count; i++) {
        this.spawnQueue.push({ id: g.enemyId, at: base + i * g.intervalMs });
      }
    }
    this.spawnQueue.sort((a, b) => a.at - b.at);
  }

  update(
    delta: number,
    spawnFn: (id: EnemyId) => Enemy,
  ): { spawned: Enemy[]; justCleared: boolean; prepTick?: number } {
    const spawned: Enemy[] = [];
    const justCleared = false;

    if (this.phase === 'prep') {
      this.prepLeft -= delta / 1000;
      if (this.prepLeft <= 0) {
        this.beginWave();
      }
      return { spawned, justCleared, prepTick: Math.ceil(Math.max(0, this.prepLeft)) };
    }

    if (this.phase === 'spawning' || this.phase === 'combat') {
      this.elapsed += delta;
      while (this.spawnQueue.length && this.spawnQueue[0].at <= this.elapsed) {
        const item = this.spawnQueue.shift()!;
        const e = spawnFn(item.id);
        spawned.push(e);
        this.activeCount += 1;
      }
      if (this.spawnQueue.length === 0) this.phase = 'combat';
    }

    return { spawned, justCleared };
  }

  onEnemyRemoved(): void {
    this.activeCount = Math.max(0, this.activeCount - 1);
  }

  checkClear(aliveEnemies: number): boolean {
    if (this.phase === 'combat' && this.spawnQueue.length === 0 && aliveEnemies === 0) {
      this.phase = 'clear';
      return true;
    }
    return false;
  }

  advance(): boolean {
    if (this.isLast) return false;
    this.waveIndex += 1;
    return true;
  }

  scaleFor(modsIgnored?: RunModifiers) {
    void modsIgnored;
    return waveScale(this.waveNumber);
  }
}
