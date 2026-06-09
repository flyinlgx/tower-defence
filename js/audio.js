// ========== Web Audio API 音效系统 ==========

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.musicGain = null;
    this.musicOsc = null;
    this._initOnInteraction = () => this._init();
    document.addEventListener('click', this._initOnInteraction, { once: true });
    document.addEventListener('keydown', this._initOnInteraction, { once: true });
  }

  _init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) {
      this.enabled = false;
    }
  }

  _play(nodesFn, duration) {
    if (!this.enabled || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const now = this.ctx.currentTime;
    const masterGain = this.ctx.createGain();
    masterGain.gain.setValueAtTime(0.3, now);
    masterGain.connect(this.ctx.destination);
    nodesFn(this.ctx, now, masterGain, duration);
    masterGain.gain.setValueAtTime(0, now + duration + 0.01);
    setTimeout(() => {
      try { masterGain.disconnect(); } catch (e) { /* ignore */ }
    }, (duration + 0.1) * 1000);
  }

  // ---- 音效 ----

  /** 箭塔射击 - 高频短促 */
  arrowShot() {
    this._play((ctx, now, out) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.linearRampToValueAtTime(1200, now + 0.04);
      g.gain.setValueAtTime(0.6, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g).connect(out);
      osc.start(now); osc.stop(now + 0.1);
    }, 0.1);
  }

  /** 冰塔射击 - 清脆叮当 */
  iceShot() {
    this._play((ctx, now, out) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1800, now);
      osc.frequency.linearRampToValueAtTime(1400, now + 0.12);
      // 轻微颤音
      const vib = ctx.createOscillator();
      const vibG = ctx.createGain();
      vib.frequency.value = 30;
      vibG.gain.value = 40;
      vib.connect(vibG).connect(osc.frequency);
      vib.start(now); vib.stop(now + 0.15);
      g.gain.setValueAtTime(0.4, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g).connect(out);
      osc.start(now); osc.stop(now + 0.2);
    }, 0.2);
  }

  /** 炮塔射击 - 低沉轰鸣 */
  cannonShot() {
    this._play((ctx, now, out) => {
      // 低频音
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.3);
      g.gain.setValueAtTime(0.8, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(g).connect(out);
      osc.start(now); osc.stop(now + 0.4);

      // 噪声层模拟爆炸
      const bufferSize = ctx.sampleRate * 0.25;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.5, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      noise.connect(ng).connect(out);
      noise.start(now);
    }, 0.4);
  }

  /** 雷塔射击 - 电流爆裂 */
  lightningShot() {
    this._play((ctx, now, out) => {
      const bufferSize = ctx.sampleRate * 0.12;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const t = i / bufferSize;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 0.5) * Math.sin(t * 200);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.7, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 3000;
      filter.Q.value = 0.5;
      noise.connect(filter).connect(g).connect(out);
      noise.start(now);
    }, 0.15);
  }

  /** 连锁闪电额外音效 */
  chainLightning() {
    this._play((ctx, now, out) => {
      const bufferSize = ctx.sampleRate * 0.06;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.3, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 2000;
      noise.connect(filter).connect(g).connect(out);
      noise.start(now);
    }, 0.08);
  }

  /** 敌人死亡 */
  enemyDie() {
    this._play((ctx, now, out) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(350, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.12);
      g.gain.setValueAtTime(0.35, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g).connect(out);
      osc.start(now); osc.stop(now + 0.15);
    }, 0.15);
  }

  /** Boss 死亡 */
  bossDie() {
    this._play((ctx, now, out) => {
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + i * 0.08;
        osc.frequency.setValueAtTime(200 - i * 40, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.25);
        g.gain.setValueAtTime(0.3, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(g).connect(out);
        osc.start(t); osc.stop(t + 0.3);
      }
    }, 0.4);
  }

  /** 放置塔 */
  towerPlace() {
    this._play((ctx, now, out) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(250, now);
      osc.frequency.linearRampToValueAtTime(150, now + 0.06);
      g.gain.setValueAtTime(0.5, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g).connect(out);
      osc.start(now); osc.stop(now + 0.15);

      // 小撞击声
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.value = 120;
      g2.gain.setValueAtTime(0.3, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc2.connect(g2).connect(out);
      osc2.start(now); osc2.stop(now + 0.1);
    }, 0.15);
  }

  /** 升级塔 */
  upgrade() {
    this._play((ctx, now, out) => {
      const notes = [523, 659, 784]; // C5, E5, G5
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const t = now + i * 0.08;
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.4, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(g).connect(out);
        osc.start(t); osc.stop(t + 0.25);
      });
    }, 0.4);
  }

  /** 出售塔 */
  sell() {
    this._play((ctx, now, out) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.linearRampToValueAtTime(300, now + 0.15);
      g.gain.setValueAtTime(0.3, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g).connect(out);
      osc.start(now); osc.stop(now + 0.25);
    }, 0.25);
  }

  /** 波次开始 — 号角 */
  waveStart() {
    this._play((ctx, now, out) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.linearRampToValueAtTime(440, now + 0.2);
      osc.frequency.setValueAtTime(440, now + 0.3);
      osc.frequency.linearRampToValueAtTime(550, now + 0.5);
      g.gain.setValueAtTime(0.25, now);
      g.gain.linearRampToValueAtTime(0.35, now + 0.15);
      g.gain.setValueAtTime(0.35, now + 0.4);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      osc.connect(g).connect(out);
      osc.start(now); osc.stop(now + 0.8);
    }, 0.8);
  }

  /** 波次完成 */
  waveComplete() {
    this._play((ctx, now, out) => {
      const notes = [440, 554, 660, 880]; // A4, C#5, E5, A5
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const t = now + i * 0.1;
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.3, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(g).connect(out);
        osc.start(t); osc.stop(t + 0.35);
      });
    }, 0.6);
  }

  /** 关卡完成 — 欢庆 */
  levelComplete() {
    this._play((ctx, now, out) => {
      const melody = [523, 659, 784, 1047, 784, 1047]; // C-E-G-C'-G-C'
      melody.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        const t = now + i * 0.12;
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.35, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        osc.connect(g).connect(out);
        osc.start(t); osc.stop(t + 0.45);
      });
    }, 1.0);
  }

  /** 游戏结束 */
  gameOver() {
    this._play((ctx, now, out) => {
      const notes = [440, 370, 330, 262]; // A4, F#4, E4, C4
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + i * 0.2;
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.25, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(g).connect(out);
        osc.start(t); osc.stop(t + 0.55);
      });
    }, 1.2);
  }

  /** UI 点击 */
  uiClick() {
    this._play((ctx, now, out) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 600;
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(g).connect(out);
      osc.start(now); osc.stop(now + 0.05);
    }, 0.05);
  }

  /** 金币获得 */
  coin() {
    this._play((ctx, now, out) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.linearRampToValueAtTime(1600, now + 0.05);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g).connect(out);
      osc.start(now); osc.stop(now + 0.1);
    }, 0.1);
  }

  /** 切换静音 */
  toggleMute() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  get isMuted() {
    return !this.enabled;
  }
}

// 单例
export const audio = new AudioManager();
