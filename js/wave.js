import { getWaveConfig, LEVELS } from './config.js';
import { Enemy } from './enemy.js';

export class WaveManager {
  constructor(levelIdx) {
    this.levelIdx = levelIdx;
    const levelData = LEVELS[levelIdx];
    this.totalWaves = levelData.waves;
    this.currentWave = 0;
    this.waypoints = levelData.waypoints;

    // 当前波次状态
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.waveActive = false;
    this.waveComplete = false;
    this.betweenWaves = true;  // 在波次间隔中
    this.allWavesComplete = false;

    // 统计
    this.totalEnemiesInWave = 0;
    this.enemiesSpawned = 0;
    this.enemiesKilled = 0;
  }

  get progress() {
    return `${this.currentWave}/${this.totalWaves}`;
  }

  startNextWave() {
    if (this.allWavesComplete) return null;

    const config = getWaveConfig(this.levelIdx, this.currentWave, this.totalWaves);
    this.spawnQueue = [...config.enemies];
    this.spawnTimer = 0;
    this.spawnInterval = config.spawnInterval;
    this.waveActive = true;
    this.waveComplete = false;
    this.betweenWaves = false;
    this.totalEnemiesInWave = config.enemies.length;
    this.enemiesSpawned = 0;
    this.enemiesKilled = 0;

    return config;
  }

  update() {
    if (!this.waveActive || this.waveComplete) return null;

    // 生成敌人
    if (this.spawnQueue.length > 0) {
      this.spawnTimer++;
      if (this.spawnTimer >= this.spawnInterval) {
        this.spawnTimer = 0;
        const spec = this.spawnQueue.shift();
        const enemy = new Enemy(spec.type, this.waypoints, spec.hpMul, spec.speedMul);
        this.enemiesSpawned++;
        return { type: 'spawn', enemy };
      }
    }

    return null;
  }

  onEnemyKilled() {
    this.enemiesKilled++;
  }

  checkWaveComplete(activeEnemies) {
    if (this.waveComplete) return false;
    if (this.spawnQueue.length === 0 && activeEnemies.length === 0) {
      this.waveComplete = true;
      this.waveActive = false;
      this.betweenWaves = true;
      this.currentWave++;

      if (this.currentWave >= this.totalWaves) {
        this.allWavesComplete = true;
      }
      return true;
    }
    return false;
  }

  getWaveBonus() {
    return 25 + this.currentWave * 5;
  }
}
