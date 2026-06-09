import { ENEMY_TYPES, MAP_Y, SIDEBAR_X } from './config.js';

export class Enemy {
  constructor(typeKey, waypoints, hpMul = 1, speedMul = 1) {
    const base = ENEMY_TYPES[typeKey];
    this.type = typeKey;
    this.name = base.name;
    this.maxHp = Math.floor(base.hp * hpMul);
    this.hp = this.maxHp;
    this.speed = base.speed * speedMul;
    this.reward = base.reward;
    this.color = base.color;
    this.radius = base.radius;
    this.damage = base.damage;
    this.alive = true;
    this.reachedEnd = false;

    // 路径
    this.waypoints = waypoints;
    this.wpIndex = 0;
    this.x = waypoints[0].x;
    this.y = waypoints[0].y;

    // 减速效果
    this.slowFactor = 1;
    this.slowTimer = 0;
  }

  update() {
    if (!this.alive || this.reachedEnd) return;

    // 更新减速
    if (this.slowTimer > 0) {
      this.slowTimer--;
      if (this.slowTimer === 0) this.slowFactor = 1;
    }

    // 移动到下一个路径点
    const target = this.waypoints[this.wpIndex];
    if (!target) {
      this.reachedEnd = true;
      this.alive = false;
      return;
    }

    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const moveSpeed = this.speed * this.slowFactor;

    if (dist < moveSpeed) {
      this.x = target.x;
      this.y = target.y;
      this.wpIndex++;
    } else {
      this.x += (dx / dist) * moveSpeed;
      this.y += (dy / dist) * moveSpeed;
    }
  }

  takeDamage(dmg) {
    this.hp -= dmg;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
    }
  }

  applySlow(factor, duration) {
    if (factor < this.slowFactor || this.slowFactor === 1) {
      this.slowFactor = factor;
      this.slowTimer = duration;
    }
  }

  getProgress() {
    return this.hp / this.maxHp;
  }

  render(ctx) {
    if (!this.alive) return;

    const { x, y, radius, color } = this;

    // 光晕
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;

    // 主体
    ctx.beginPath();
    if (this.type === 'fast') {
      // 三角形
      ctx.moveTo(x, y - radius);
      ctx.lineTo(x - radius * 0.8, y + radius * 0.6);
      ctx.lineTo(x + radius * 0.8, y + radius * 0.6);
      ctx.closePath();
    } else if (this.type === 'tank') {
      // 正方形
      ctx.rect(x - radius, y - radius, radius * 2, radius * 2);
    } else if (this.type === 'boss') {
      // 五边形
      for (let i = 0; i < 5; i++) {
        const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      // 圆形
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }

    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 血条
    const barW = radius * 2;
    const barH = 4;
    const barY = y - radius - 8;
    const progress = this.getProgress();

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - barW / 2 - 1, barY - 1, barW + 2, barH + 2);
    ctx.fillStyle = progress > 0.5 ? '#4caf50' : progress > 0.25 ? '#ff9800' : '#f44336';
    ctx.fillRect(x - barW / 2, barY, barW * progress, barH);

    // 减速效果
    if (this.slowFactor < 1) {
      ctx.beginPath();
      ctx.arc(x, y, radius + 3, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(33, 150, 243, 0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}
