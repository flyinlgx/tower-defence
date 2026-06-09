import { TOWER_TYPES, CELL_SIZE } from './config.js';

export class Tower {
  constructor(typeKey, col, row) {
    const base = TOWER_TYPES[typeKey];
    this.type = typeKey;
    this.name = base.name;
    this.level = 0;  // 0=1级, 1=2级, 2=3级
    this.gridCol = col;
    this.gridRow = row;
    this.x = 0;  // 由 map.placeTower 设置
    this.y = 0;

    this.color = base.color;
    this.fireCooldown = 0;
    this.target = null;
    this.angle = 0;  // 炮口朝向

    // 动态属性
    this._updateStats();
  }

  _updateStats() {
    const base = TOWER_TYPES[this.type];
    const upg = this.level > 0 ? base.upgrades[this.level - 1] : null;

    this.damage = upg?.damage ?? base.damage;
    this.range = upg?.range ?? base.range;
    this.fireRate = upg?.fireRate ?? base.fireRate;
    this.bulletSpeed = upg?.bulletSpeed ?? base.bulletSpeed;
    this.bulletColor = upg?.bulletColor ?? base.bulletColor;
    this.bulletRadius = upg?.bulletRadius ?? base.bulletRadius;

    // 特殊属性
    this.slowFactor = upg?.slowFactor ?? base.slowFactor ?? null;
    this.slowDuration = upg?.slowDuration ?? base.slowDuration ?? null;
    this.splashRadius = upg?.splashRadius ?? base.splashRadius ?? null;
    this.chainCount = upg?.chainCount ?? base.chainCount ?? null;
    this.chainRange = upg?.chainRange ?? base.chainRange ?? null;
  }

  getUpgradeCost() {
    if (this.level >= 2) return Infinity;
    return TOWER_TYPES[this.type].upgrades[this.level].cost;
  }

  getSellValue() {
    let total = TOWER_TYPES[this.type].cost;
    for (let i = 0; i < this.level; i++) {
      total += TOWER_TYPES[this.type].upgrades[i].cost;
    }
    return Math.floor(total * 0.6);
  }

  upgrade() {
    if (this.level >= 2) return false;
    this.level++;
    this._updateStats();
    return true;
  }

  getDisplayName() {
    return `${this.name} Lv.${this.level + 1}`;
  }

  update(enemies) {
    if (this.fireCooldown > 0) {
      this.fireCooldown--;
    }

    // 寻找目标
    this.target = this._findTarget(enemies);
    if (this.target) {
      this.angle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
    }
  }

  _findTarget(enemies) {
    let best = null;
    let bestProgress = -1;

    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = e.x - this.x;
      const dy = e.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= this.range) {
        // 优先打进度最大的 (最接近终点的)
        const progress = e.wpIndex / e.waypoints.length + (1 - e.getProgress()) * 0.01;
        if (progress > bestProgress) {
          bestProgress = progress;
          best = e;
        }
      }
    }
    return best;
  }

  canFire() {
    return this.fireCooldown <= 0 && this.target !== null;
  }

  fire() {
    this.fireCooldown = this.fireRate;
    const projectile = {
      x: this.x,
      y: this.y,
      target: this.target,
      damage: this.damage,
      speed: this.bulletSpeed,
      color: this.bulletColor,
      radius: this.bulletRadius,
      towerType: this.type,
      splashRadius: this.splashRadius,
      slowFactor: this.slowFactor,
      slowDuration: this.slowDuration,
      chainCount: this.chainCount,
      chainRange: this.chainRange,
    };
    return projectile;
  }

  render(ctx, isSelected = false) {
    const { x, y, color } = this;
    const size = CELL_SIZE * 0.35;

    // 射程范围 (选中时显示)
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(x, y, this.range, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 底座
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - size, y - size, size * 2, size * 2);

    // 塔主体
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = isSelected ? 12 : 4;

    // 用不同形状区分不同类型
    ctx.beginPath();
    if (this.type === 'arrow') {
      // 菱形
      ctx.moveTo(x, y - size);
      ctx.lineTo(x + size, y);
      ctx.lineTo(x, y + size);
      ctx.lineTo(x - size, y);
    } else if (this.type === 'ice') {
      // 六边形
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = x + Math.cos(a) * size;
        const py = y + Math.sin(a) * size;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    } else if (this.type === 'cannon') {
      // 正方形
      ctx.rect(x - size * 0.8, y - size * 0.8, size * 1.6, size * 1.6);
    } else if (this.type === 'lightning') {
      // 星形
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i - Math.PI / 2;
        const r = i % 2 === 0 ? size : size * 0.5;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 炮口方向指示
    if (this.target) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      const tipX = x + Math.cos(this.angle) * size * 0.9;
      const tipY = y + Math.sin(this.angle) * size * 0.9;
      ctx.lineTo(tipX, tipY);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 等级标记
    if (this.level > 0) {
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★'.repeat(this.level), x, y - size - 6);
    }
  }
}
