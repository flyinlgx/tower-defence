export class EffectsManager {
  constructor() {
    this.particles = [];
  }

  addExplosion(x, y, radius, color) {
    const count = Math.floor(radius / 5);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 20 + Math.random() * 15,
        maxLife: 35,
        radius: 2 + Math.random() * 3,
        color,
        type: 'circle',
      });
    }
  }

  addIceExplosion(x, y) {
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 2;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 25 + Math.random() * 20,
        maxLife: 45,
        radius: 2 + Math.random() * 4,
        color: '#bbdefb',
        type: 'ice',
      });
    }
  }

  addLightning(x, y) {
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 4;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 8 + Math.random() * 8,
        maxLife: 16,
        radius: 1 + Math.random() * 2,
        color: '#fff176',
        type: 'lightning',
      });
    }
  }

  addChainLightning(x1, y1, x2, y2) {
    this.chainBolts = this.chainBolts || [];
    this.chainBolts.push({
      x1, y1, x2, y2,
      life: 8, maxLife: 8,
    });
    if (!this.chainBolts.alive) this.chainBolts.alive = true;
  }

  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // 更新连锁闪电
    if (this.chainBolts) {
      for (let i = this.chainBolts.length - 1; i >= 0; i--) {
        this.chainBolts[i].life--;
        if (this.chainBolts[i].life <= 0) this.chainBolts.splice(i, 1);
      }
    }
  }

  render(ctx) {
    // 粒子
    for (const p of this.particles) {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 4;

      if (p.type === 'ice') {
        // 冰晶 - 小方块
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 0.2);
        ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // 连锁闪电绘制
    if (this.chainBolts) {
      for (const b of this.chainBolts) {
        const alpha = b.life / b.maxLife;
        this._drawLightningBolt(ctx, b.x1, b.y1, b.x2, b.y2, alpha);
      }
    }
  }

  _drawLightningBolt(ctx, x1, y1, x2, y2, alpha) {
    const segments = 6;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const perpX = -dy / len;
    const perpY = dx / len;
    const wiggle = len * 0.15;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const wx = x1 + dx * t + perpX * (Math.random() - 0.5) * wiggle * 2;
      const wy = y1 + dy * t + perpY * (Math.random() - 0.5) * wiggle * 2;
      ctx.lineTo(wx, wy);
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = `rgba(255, 241, 118, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = '#fff176';
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  clear() {
    this.particles = [];
    if (this.chainBolts) this.chainBolts = [];
  }
}
