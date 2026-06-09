import { LEVELS, TOWER_TYPES, WAVE_BONUS, SIDEBAR_X, MAP_Y, CELL_SIZE, MAP_W, MAP_H } from './config.js';
import { GameMap } from './map.js';
import { Tower } from './tower.js';
import { WaveManager } from './wave.js';
import { ProjectileManager } from './projectile.js';
import { EffectsManager } from './effects.js';
import { audio } from './audio.js';

// 游戏状态
export const STATE = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_COMPLETE: 'level_complete',
  GAME_OVER: 'game_over',
};

export class Game {
  constructor() {
    this.state = STATE.MENU;
    this.levelIdx = 0;
    this.gold = 200;
    this.lives = 20;
    this.score = 0;

    this.map = null;
    this.waveManager = null;
    this.projectiles = new ProjectileManager();
    this.effects = new EffectsManager();
    this.enemies = [];

    // 交互
    this.selectedTowerType = null;
    this.selectedTower = null;       // 已放置的塔 (用于查看/升级)
    this.hoveredCell = null;
    this.mouseX = 0;
    this.mouseY = 0;

    // 速度
    this.speedMultiplier = 1;

    // 回调
    this.onStateChange = null;
  }

  get isPlaying() { return this.state === STATE.PLAYING; }
  get isPaused() { return this.state === STATE.PAUSED; }

  toggleSpeed() {
    this.speedMultiplier = this.speedMultiplier === 1 ? 3 : 1;
    return this.speedMultiplier;
  }

  startLevel(levelIdx) {
    const levelData = LEVELS[levelIdx];
    this.levelIdx = levelIdx;
    this.state = STATE.PLAYING;
    this.gold = levelData.startGold;
    this.lives = levelData.startLives;
    this.score = 0;

    this.speedMultiplier = 1;
    this.map = new GameMap(levelData);
    this.waveManager = new WaveManager(levelIdx);
    this.projectiles.clear();
    this.effects.clear();
    this.enemies = [];
    this.selectedTowerType = null;
    this.selectedTower = null;
    this.hoveredCell = null;

    this._notifyStateChange();
  }

  getSaveData() {
    if (!this.map || !this.waveManager) return null;
    const towers = this.map.getAllTowers().map(t => ({
      type: t.type,
      col: t.gridCol,
      row: t.gridRow,
      level: t.level,
    }));
    return {
      levelIdx: this.levelIdx,
      gold: this.gold,
      lives: this.lives,
      score: this.score,
      currentWave: this.waveManager.currentWave,
      towers,
    };
  }

  loadSaveData(data) {
    const levelData = LEVELS[data.levelIdx];
    this.levelIdx = data.levelIdx;
    this.state = STATE.PLAYING;
    this.gold = data.gold;
    this.lives = data.lives;
    this.score = data.score;

    this.map = new GameMap(levelData);
    this.waveManager = new WaveManager(data.levelIdx);
    this.waveManager.currentWave = data.currentWave;
    this.waveManager.betweenWaves = true;
    this.waveManager.waveActive = false;
    this.waveManager.waveComplete = false;
    this.waveManager.allWavesComplete = false;

    this.projectiles.clear();
    this.effects.clear();
    this.enemies = [];
    this.selectedTowerType = null;
    this.selectedTower = null;
    this.hoveredCell = null;

    // 重建塔
    for (const td of (data.towers || [])) {
      const tower = new Tower(td.type, td.col, td.row);
      tower.level = td.level;
      tower._updateStats();
      this.map.placeTower(td.col, td.row, tower);
    }

    this._notifyStateChange();
  }

  selectTowerType(typeKey) {
    this.selectedTowerType = typeKey;
    this.selectedTower = null;
  }

  deselectAll() {
    this.selectedTowerType = null;
    this.selectedTower = null;
  }

  selectPlacedTower(col, row) {
    const tower = this.map.getTower(col, row);
    if (tower) {
      this.selectedTower = tower;
      this.selectedTowerType = null;
      return tower;
    } else {
      this.selectedTower = null;
      return null;
    }
  }

  tryPlaceTower(col, row) {
    if (!this.selectedTowerType) return null;
    if (this.state !== STATE.PLAYING) return null;

    const typeData = TOWER_TYPES[this.selectedTowerType];
    if (this.gold < typeData.cost) return { error: '金币不足' };
    if (!this.map.isBuildable(col, row)) return { error: '此处不可建造' };

    this.gold -= typeData.cost;
    const tower = new Tower(this.selectedTowerType, col, row);
    this.map.placeTower(col, row, tower);
    audio.towerPlace();
    return tower;
  }

  upgradeTower(tower) {
    const cost = tower.getUpgradeCost();
    if (this.gold < cost) return { error: '金币不足' };
    if (tower.level >= 2) return { error: '已满级' };

    this.gold -= cost;
    tower.upgrade();
    audio.upgrade();
    return tower;
  }

  sellTower(tower) {
    const value = tower.getSellValue();
    this.gold += value;
    this.map.removeTower(tower.gridCol, tower.gridRow);
    if (this.selectedTower === tower) this.selectedTower = null;
    audio.sell();
    return value;
  }

  startWave() {
    if (!this.waveManager.betweenWaves) return;
    if (this.waveManager.allWavesComplete) return;
    this.waveManager.startNextWave();
    audio.waveStart();
  }

  pause() {
    if (this.state === STATE.PLAYING) {
      this.state = STATE.PAUSED;
      this._notifyStateChange();
    }
  }

  resume() {
    if (this.state === STATE.PAUSED) {
      this.state = STATE.PLAYING;
      this._notifyStateChange();
    }
  }

  togglePause() {
    if (this.state === STATE.PLAYING) this.pause();
    else if (this.state === STATE.PAUSED) this.resume();
  }

  update() {
    if (this.state !== STATE.PLAYING) return;

    // 更新波次
    const spawnResult = this.waveManager.update();
    if (spawnResult?.type === 'spawn') {
      this.enemies.push(spawnResult.enemy);
    }

    // 更新敌人
    for (const enemy of this.enemies) {
      if (enemy.alive) {
        enemy.update();
        if (enemy.reachedEnd) {
          this.lives -= enemy.damage;
          if (this.lives <= 0) {
            this.lives = 0;
            this.state = STATE.GAME_OVER;
            audio.gameOver();
            this._notifyStateChange();
            return;
          }
        }
      }
    }

    // 清理死亡/到达终点的敌人
    this.enemies = this.enemies.filter(e => e.alive);

    // 更新塔
    const towers = this.map.getAllTowers();
    for (const tower of towers) {
      tower.update(this.enemies);
      if (tower.canFire()) {
        const proj = tower.fire();
        if (proj) {
          this.projectiles.add(proj);
          // 塔射击音效
          switch (tower.type) {
            case 'arrow': audio.arrowShot(); break;
            case 'ice': audio.iceShot(); break;
            case 'cannon': audio.cannonShot(); break;
            case 'lightning': audio.lightningShot(); break;
          }
        }
      }
    }

    // 更新投射物
    this.projectiles.update(this.enemies, this.effects);

    // 更新特效
    this.effects.update();

    // 金币获取：检查被击杀的敌人，发放奖励
    let deathSoundCount = 0;
    for (const enemy of this.enemies) {
      if (!enemy.alive && !enemy.reachedEnd && !enemy._rewarded) {
        this.gold += enemy.reward;
        this.score += enemy.reward;
        enemy._rewarded = true;
        this.waveManager.onEnemyKilled();
        // 敌人死亡音效 (限制同时播放数量)
        if (deathSoundCount < 3) {
          if (enemy.type === 'boss') audio.bossDie();
          else audio.enemyDie();
          deathSoundCount++;
        }
      }
    }

    // 清理死亡敌人（奖励已在上方发放）
    this.enemies = this.enemies.filter(e => e.alive);

    // 检查波次完成
    if (this.waveManager.checkWaveComplete(this.enemies)) {
      const bonus = this.waveManager.getWaveBonus();
      this.gold += bonus;
      this.score += bonus;

      if (this.waveManager.allWavesComplete) {
        this.state = STATE.LEVEL_COMPLETE;
        audio.levelComplete();
        this._notifyStateChange();
      } else {
        audio.waveComplete();
      }
    }
  }

  render(ctx) {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;

    // 清屏
    ctx.fillStyle = '#0f3460';
    ctx.fillRect(0, 0, W, H);

    // HUD 背景
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, W, MAP_Y);

    // 地图
    if (this.map) {
      this.map.render(ctx);

      // 悬停高亮 + 放置预览
      if (this.hoveredCell && this.selectedTowerType && this.state === STATE.PLAYING) {
        const { col, row } = this.hoveredCell;
        const x = col * CELL_SIZE;
        const y = MAP_Y + row * CELL_SIZE;
        const cx = x + CELL_SIZE / 2;
        const cy = y + CELL_SIZE / 2;
        const canBuild = this.map.isBuildable(col, row);
        const canAfford = this.gold >= TOWER_TYPES[this.selectedTowerType].cost;
        const typeData = TOWER_TYPES[this.selectedTowerType];

        // 射程圈
        ctx.beginPath();
        ctx.arc(cx, cy, typeData.range, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fill();
        ctx.strokeStyle = canBuild && canAfford
          ? 'rgba(76,175,80,0.5)'
          : 'rgba(244,67,54,0.5)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // 格子高亮
        ctx.fillStyle = canBuild && canAfford
          ? 'rgba(76,175,80,0.3)'
          : 'rgba(244,67,54,0.3)';
        ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
        ctx.strokeStyle = canBuild && canAfford ? '#4caf50' : '#f44336';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);

        // 浮动属性提示
        const aps = (60 / typeData.fireRate).toFixed(1);
        const lines = [
          `${typeData.name} 💰${typeData.cost}`,
          `伤害: ${typeData.damage}`,
          `射程: ${typeData.range}px`,
          `攻速: ${aps}/秒`,
        ];
        if (typeData.slowFactor) lines.push(`减速: ${Math.round((1 - typeData.slowFactor) * 100)}%`);
        if (typeData.splashRadius) lines.push(`溅射: ${typeData.splashRadius}px`);
        if (typeData.chainCount) lines.push(`连锁: ${typeData.chainCount}目标`);

        // 浮窗位置（在光标右侧，避免超出屏幕）
        let tipX = this.mouseX + 20;
        let tipY = this.mouseY - 10;
        const tipW = 140;
        const tipH = 16 * lines.length + 16;
        if (tipX + tipW > SIDEBAR_X) tipX = this.mouseX - tipW - 20;
        if (tipY + tipH > H) tipY = H - tipH - 5;
        if (tipY < MAP_Y) tipY = MAP_Y + 5;

        // 背景
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeStyle = typeData.color;
        ctx.lineWidth = 1.5;
        this._roundRect(ctx, tipX, tipY, tipW, tipH, 6);
        ctx.fill();
        ctx.stroke();

        // 文字
        ctx.fillStyle = '#fff';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        for (let i = 0; i < lines.length; i++) {
          ctx.fillStyle = i === 0 ? typeData.color : '#ccc';
          ctx.fillText(lines[i], tipX + 10, tipY + 14 + i * 16);
        }
      }

      // 路径起点和终点
      if (this.map.waypoints.length > 0) {
        const start = this.map.waypoints[0];
        const end = this.map.waypoints[this.map.waypoints.length - 1];

        ctx.fillStyle = '#4caf50';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('入口', start.x, start.y - 16);

        ctx.fillStyle = '#f44336';
        ctx.fillText('终点', end.x, end.y - 16);
      }

      // 塔
      for (const tower of this.map.getAllTowers()) {
        tower.render(ctx, tower === this.selectedTower);
      }

      // 选中塔的弹出菜单
      if (this.selectedTower && this.state === STATE.PLAYING) {
        this._renderTowerPopup(ctx, this.selectedTower);
      }
    }

    // 敌人
    for (const enemy of this.enemies) {
      enemy.render(ctx);
    }

    // 投射物
    this.projectiles.render(ctx);

    // 特效
    this.effects.render(ctx);

    // 侧边栏背景
    ctx.fillStyle = 'rgba(22, 33, 62, 0.95)';
    ctx.fillRect(SIDEBAR_X, MAP_Y, W - SIDEBAR_X, H - MAP_Y);
    ctx.strokeStyle = '#e94560';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(SIDEBAR_X, MAP_Y);
    ctx.lineTo(SIDEBAR_X, H);
    ctx.stroke();
  }

  setHoveredCell(col, row) {
    if (col >= 0 && col < (MAP_W / CELL_SIZE) && row >= 0 && row < (MAP_H / CELL_SIZE)) {
      this.hoveredCell = { col, row };
    } else {
      this.hoveredCell = null;
    }
  }

  _renderTowerPopup(ctx, tower) {
    const aps = (60 / tower.fireRate).toFixed(1);
    const upgCost = tower.getUpgradeCost();
    const sellVal = tower.getSellValue();
    const canUpgrade = tower.level < 2 && this.gold >= upgCost;
    const isMax = tower.level >= 2;

    // 弹窗尺寸
    const pw = 185;
    const ph = isMax ? 110 : 148;
    const pad = 10;

    // 位置：塔右侧/上方，防止超出屏幕
    let px = tower.x + 30;
    let py = tower.y - ph / 2;
    if (px + pw > SIDEBAR_X - 5) px = tower.x - pw - 30;
    if (py < MAP_Y + 5) py = MAP_Y + 5;
    if (py + ph > ctx.canvas.height - 5) py = ctx.canvas.height - ph - 5;

    // 连接线
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(tower.x, tower.y);
    ctx.lineTo(px + pw / 2, py + ph / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.92)';
    ctx.strokeStyle = tower.color;
    ctx.lineWidth = 2;
    this._roundRect(ctx, px, py, pw, ph, 8);
    ctx.fill();
    ctx.stroke();

    // 标题
    ctx.fillStyle = tower.color;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${tower.getDisplayName()}`, px + pad, py + 20);

    // 星级
    ctx.fillStyle = '#ffd700';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('★'.repeat(tower.level + 1), px + pw - pad, py + 20);

    // 属性行
    const statsY = py + 42;
    ctx.fillStyle = '#ccc';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    const stats = [
      `⚔️ 伤害: ${tower.damage}  🎯 射程: ${tower.range}`,
      `⏱️ 攻速: ${aps}/s`,
    ];
    if (tower.slowFactor) stats.push(`❄️ 减速: ${Math.round((1 - tower.slowFactor) * 100)}%`);
    if (tower.splashRadius) stats.push(`💥 溅射: ${tower.splashRadius}px`);
    if (tower.chainCount) stats.push(`⚡ 连锁: ${tower.chainCount}目标`);

    for (let i = 0; i < stats.length; i++) {
      ctx.fillText(stats[i], px + pad, statsY + i * 16);
    }

    // 按钮区域
    if (!isMax) {
      const btnY = statsY + stats.length * 16 + 6;
      const btnW = (pw - pad * 3) / 2;
      const btnH = 30;

      // 升级按钮
      const upgX = px + pad;
      const upgBtnY = btnY;
      ctx.fillStyle = canUpgrade ? '#4caf50' : '#555';
      this._roundRect(ctx, upgX, upgBtnY, btnW, btnH, 5);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⬆️ 升级`, upgX + btnW / 2, upgBtnY + 14);
      ctx.font = '10px sans-serif';
      ctx.fillText(`💰${upgCost}`, upgX + btnW / 2, upgBtnY + 26);

      // 出售按钮
      const sellX = upgX + btnW + pad;
      ctx.fillStyle = '#ff9800';
      this._roundRect(ctx, sellX, upgBtnY, btnW, btnH, 5);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`💲 出售`, sellX + btnW / 2, upgBtnY + 14);
      ctx.font = '10px sans-serif';
      ctx.fillText(`💰${sellVal}`, sellX + btnW / 2, upgBtnY + 26);

      // 保存按钮边界（用于点击检测）
      this._popupBtns = {
        upgrade: { x: upgX, y: upgBtnY, w: btnW, h: btnH },
        sell: { x: sellX, y: upgBtnY, w: btnW, h: btnH },
      };
    } else {
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⭐ 已满级 ⭐', px + pw / 2, statsY + stats.length * 16 + 22);
      this._popupBtns = null;
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  _notifyStateChange() {
    if (this.onStateChange) this.onStateChange(this.state);
  }
}
