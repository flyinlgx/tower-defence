import { SIDEBAR_X } from './config.js';
import { audio } from './audio.js';

export class ProjectileManager {
  constructor() {
    this.projectiles = [];
  }

  add(proj) {
    this.projectiles.push({
      ...proj,
      startX: proj.x,
      startY: proj.y,
      hitTargets: new Set(),
    });
  }

  update(enemies, effectsManager) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];

      // 检查目标是否还存在
      if (!p.target || !p.target.alive) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // 移向目标
      const dx = p.target.x - p.x;
      const dy = p.target.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < p.speed + p.target.radius) {
        // 命中！
        this._onHit(p, p.target, enemies, effectsManager);

        // 连锁闪电
        if (p.chainCount && p.chainCount > 1) {
          this._chainLightning(p, p.target, enemies, effectsManager);
        }

        this.projectiles.splice(i, 1);
      } else {
        p.x += (dx / dist) * p.speed;
        p.y += (dy / dist) * p.speed;
      }
    }
  }

  _onHit(p, target, allEnemies, effects) {
    // 溅射伤害
    if (p.splashRadius) {
      for (const e of allEnemies) {
        if (!e.alive) continue;
        const dx = e.x - target.x;
        const dy = e.y - target.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= p.splashRadius) {
          const falloff = 1 - (dist / p.splashRadius) * 0.5;
          e.takeDamage(Math.floor(p.damage * falloff));
        }
      }
      effects.addExplosion(target.x, target.y, p.splashRadius, '#ff5722');
    } else {
      target.takeDamage(p.damage);
    }

    // 减速效果
    if (p.slowFactor && p.slowDuration) {
      if (p.splashRadius) {
        for (const e of allEnemies) {
          if (!e.alive) continue;
          const dx = e.x - target.x;
          const dy = e.y - target.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist <= p.splashRadius) {
            e.applySlow(p.slowFactor, p.slowDuration);
          }
        }
      } else {
        target.applySlow(p.slowFactor, p.slowDuration);
      }
      effects.addIceExplosion(target.x, target.y);
    }

    // 闪电命中特效
    if (p.chainCount) {
      effects.addLightning(target.x, target.y);
    }
  }

  _chainLightning(p, firstTarget, allEnemies, effects) {
    audio.chainLightning();
    let lastTarget = firstTarget;
    const hitSet = new Set([firstTarget]);
    let chainsLeft = p.chainCount - 1;

    for (let c = 0; c < chainsLeft; c++) {
      let nearest = null;
      let nearestDist = p.chainRange || 120;

      for (const e of allEnemies) {
        if (!e.alive || hitSet.has(e)) continue;
        const dx = e.x - lastTarget.x;
        const dy = e.y - lastTarget.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearest = e;
        }
      }

      if (nearest) {
        nearest.takeDamage(Math.floor(p.damage * 0.7));
        hitSet.add(nearest);

        // 连锁闪电特效线
        effects.addChainLightning(lastTarget.x, lastTarget.y, nearest.x, nearest.y);
        effects.addLightning(nearest.x, nearest.y);

        // 连锁减速
        if (p.slowFactor) {
          nearest.applySlow(p.slowFactor, p.slowDuration);
        }

        lastTarget = nearest;
      } else {
        break;
      }
    }
  }

  render(ctx) {
    for (const p of this.projectiles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;

      // 拖尾
      ctx.beginPath();
      ctx.moveTo(p.startX, p.startY);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = p.radius;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }
  }

  clear() {
    this.projectiles = [];
  }
}
