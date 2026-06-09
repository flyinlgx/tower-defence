import { TOWER_TYPES, LEVELS } from './config.js';
import { STATE } from './game.js';
import { audio } from './audio.js';

export class UIManager {
  constructor(game, storage) {
    this.game = game;
    this.storage = storage;
    this.elements = {};
    this._cacheElements();
    this._bindEvents();

    // 初始化侧边栏塔按钮
    this._buildTowerButtons();
  }

  _cacheElements() {
    const ids = [
      'main-menu', 'level-select', 'howto-panel', 'game-over-panel',
      'level-complete-panel', 'save-panel', 'hud', 'sidebar', 'tower-info-panel',
      'btn-start', 'btn-levels', 'btn-saves', 'btn-howto', 'btn-level-back',
      'btn-howto-back', 'btn-retry', 'btn-menu', 'btn-next-level',
      'btn-level-menu', 'btn-start-wave', 'btn-pause', 'btn-upgrade',
      'btn-sell', 'tower-info-content', 'tower-buttons',
      'hud-lives', 'hud-gold', 'hud-wave', 'hud-enemies',
      'hud-wave-timer', 'game-over-title', 'game-over-stats',
      'level-complete-stats', 'level-list', 'upgrade-cost', 'sell-value',
      'btn-mute', 'save-slots', 'btn-save-back', 'btn-ingame-save', 'btn-speed',
    ];
    for (const id of ids) {
      this.elements[id] = document.getElementById(id);
    }
  }

  _bindEvents() {
    this.elements['btn-start'].addEventListener('click', () => {
      audio.uiClick();
      this.game.startLevel(this.storage.getUnlockedLevel());
      this.showGameUI();
    });

    this.elements['btn-levels'].addEventListener('click', () => { audio.uiClick(); this.showLevelSelect(); });
    this.elements['btn-saves'].addEventListener('click', () => { audio.uiClick(); this.showSavePanel(); });
    this.elements['btn-howto'].addEventListener('click', () => { audio.uiClick(); this.showHowTo(); });
    this.elements['btn-level-back'].addEventListener('click', () => this.showMenu());
    this.elements['btn-save-back'].addEventListener('click', () => {
      if (this._saveFromGame) {
        this.hideAllPanels();
        this.elements['hud'].classList.remove('hidden');
        this.elements['sidebar'].classList.remove('hidden');
        this._saveFromGame = false;
      } else {
        this.showMenu();
      }
    });
    this.elements['btn-howto-back'].addEventListener('click', () => this.showMenu());
    this.elements['btn-retry'].addEventListener('click', () => {
      this.game.startLevel(this.game.levelIdx);
      this.showGameUI();
    });
    this.elements['btn-menu'].addEventListener('click', () => this.showMenu());
    this.elements['btn-next-level'].addEventListener('click', () => {
      const next = this.game.levelIdx + 1;
      if (next < LEVELS.length) {
        this.storage.unlockLevel(next);
        this.game.startLevel(next);
        this.showGameUI();
      } else {
        this.showMenu();
      }
    });
    this.elements['btn-level-menu'].addEventListener('click', () => this.showMenu());

    this.elements['btn-start-wave'].addEventListener('click', () => {
      audio.uiClick();
      this.game.startWave();
    });

    this.elements['btn-pause'].addEventListener('click', () => {
      audio.uiClick();
      this.game.togglePause();
      this.elements['btn-pause'].textContent = this.game.isPaused ? '▶️ 继续' : '⏯️ 暂停';
    });

    this.elements['btn-upgrade'].addEventListener('click', () => {
      audio.uiClick();
      if (!this.game.selectedTower) return;
      const result = this.game.upgradeTower(this.game.selectedTower);
      if (result?.error) {
        this._flashMessage(result.error);
      }
      this.updateTowerInfo();
    });

    this.elements['btn-sell'].addEventListener('click', () => {
      audio.uiClick();
      if (!this.game.selectedTower) return;
      const value = this.game.sellTower(this.game.selectedTower);
      this._flashMessage(`出售获得 ${value} 💰`);
      this.hideTowerInfo();
    });

    // 静音按钮
    this.elements['btn-mute'].addEventListener('click', () => {
      audio.uiClick();
      const enabled = audio.toggleMute();
      this.elements['btn-mute'].textContent = enabled ? '🔊 音效' : '🔇 静音';
    });

    // 速度切换按钮
    this.elements['btn-speed'].addEventListener('click', () => {
      audio.uiClick();
      const spd = this.game.toggleSpeed();
      const btn = this.elements['btn-speed'];
      if (spd === 3) {
        btn.textContent = '⏩ 3x';
        btn.classList.add('fast');
      } else {
        btn.textContent = '⏩ 1x';
        btn.classList.remove('fast');
      }
    });

    // 游戏内保存按钮
    this.elements['btn-ingame-save'].addEventListener('click', () => {
      audio.uiClick();
      if (this.game.state === STATE.PLAYING) this.game.pause();
      this._saveFromGame = true;
      this.showSavePanel();
    });

    // 键盘事件
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (this.game.state === STATE.PLAYING || this.game.state === STATE.PAUSED) {
          this.game.togglePause();
          this.elements['btn-pause'].textContent = this.game.isPaused ? '▶️ 继续' : '⏯️ 暂停';
        }
      }
      if (e.code === 'Escape') {
        this.game.deselectAll();
        this.hideTowerInfo();
        this._updateTowerSelection();
      }
      // 快捷键：U 升级, S 出售
      if (e.code === 'KeyU' && this.game.selectedTower) {
        e.preventDefault();
        const result = this.game.upgradeTower(this.game.selectedTower);
        if (result?.error) this._flashMessage(result.error);
        this.updateTowerInfo();
      }
      if (e.code === 'KeyF' && (this.game.state === STATE.PLAYING || this.game.state === STATE.PAUSED)) {
        e.preventDefault();
        const spd = this.game.toggleSpeed();
        const btn = this.elements['btn-speed'];
        if (spd === 3) {
          btn.textContent = '⏩ 3x';
          btn.classList.add('fast');
        } else {
          btn.textContent = '⏩ 1x';
          btn.classList.remove('fast');
        }
      }
      if (e.code === 'KeyS' && this.game.selectedTower) {
        e.preventDefault();
        const value = this.game.sellTower(this.game.selectedTower);
        this._flashMessage(`出售获得 ${value} 💰`);
        this.hideTowerInfo();
      }
    });

    // 游戏状态变化回调
    this.game.onStateChange = (state) => {
      if (state === STATE.GAME_OVER) this.showGameOver();
      if (state === STATE.LEVEL_COMPLETE) this.showLevelComplete();
    };
  }

  _buildTowerButtons() {
    const container = this.elements['tower-buttons'];
    container.innerHTML = '';

    for (const [key, data] of Object.entries(TOWER_TYPES)) {
      const aps = (60 / data.fireRate).toFixed(1);
      const special = data.slowFactor ? '❄️减速' : data.splashRadius ? '💥溅射' : data.chainCount ? '⚡连锁' : '🎯精准';

      const btn = document.createElement('div');
      btn.className = 'tower-btn';
      btn.dataset.type = key;
      btn.innerHTML = `
        <div class="tower-btn-icon" style="background:${data.color};box-shadow:0 0 6px ${data.color};"></div>
        <div class="tower-btn-info">
          <div class="tower-btn-name">${data.name} <span style="font-size:10px;">${special}</span></div>
          <div class="tower-btn-cost">${data.cost}💰 | 伤${data.damage} 程${data.range} ${aps}/s</div>
        </div>
      `;
      btn.addEventListener('click', () => {
        if (this.game.state !== STATE.PLAYING) return;
        audio.uiClick();
        this.game.selectTowerType(key);
        this.hideTowerInfo();
        this._updateTowerSelection();
      });
      container.appendChild(btn);
    }
  }

  _updateTowerSelection() {
    const btns = this.elements['tower-buttons'].children;
    for (const btn of btns) {
      btn.classList.toggle('selected', btn.dataset.type === this.game.selectedTowerType);
    }
  }

  showGameUI() {
    this.hideAllPanels();
    this.elements['hud'].classList.remove('hidden');
    this.elements['sidebar'].classList.remove('hidden');
    this.hideTowerInfo();
    this.elements['btn-pause'].textContent = '⏯️ 暂停';
    this.elements['btn-speed'].textContent = '⏩ 1x';
    this.elements['btn-speed'].classList.remove('fast');
    this._updateTowerSelection();
  }

  hideAllPanels() {
    const panels = ['main-menu', 'level-select', 'howto-panel', 'game-over-panel', 'level-complete-panel', 'save-panel'];
    for (const id of panels) {
      this.elements[id].classList.add('hidden');
    }
  }

  showMenu() {
    this.game.state = STATE.MENU;
    this.hideAllPanels();
    this.elements['main-menu'].classList.remove('hidden');
    this.elements['hud'].classList.add('hidden');
    this.elements['sidebar'].classList.add('hidden');
  }

  showLevelSelect() {
    this.hideAllPanels();
    this.elements['level-select'].classList.remove('hidden');

    const list = this.elements['level-list'];
    list.innerHTML = '';

    for (let i = 0; i < LEVELS.length; i++) {
      const lv = LEVELS[i];
      const unlocked = this.storage.isLevelUnlocked(i);
      const highScore = this.storage.getHighScore(i);

      const item = document.createElement('div');
      item.className = 'level-item' + (unlocked ? '' : ' locked');
      item.innerHTML = `
        <span>🏰 ${lv.name}</span>
        <span style="font-size:12px;color:#aaa;">${lv.waves} 波</span>
        <span class="level-stars">${highScore > 0 ? '⭐' + highScore : (unlocked ? '🆕' : '🔒')}</span>
      `;

      if (unlocked) {
        item.addEventListener('click', () => {
          this.game.startLevel(i);
          this.showGameUI();
        });
      }

      list.appendChild(item);
    }
  }

  showHowTo() {
    this.hideAllPanels();
    this.elements['howto-panel'].classList.remove('hidden');
  }

  showSavePanel() {
    this.hideAllPanels();
    this.elements['save-panel'].classList.remove('hidden');
    this._renderSaveSlots();
  }

  _renderSaveSlots() {
    const container = this.elements['save-slots'];
    const slots = this.storage.getAllSlots();
    const isInGame = this.game.state === STATE.PLAYING || this.game.state === STATE.PAUSED;

    container.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const slot = slots[i];
      const div = document.createElement('div');
      div.className = 'save-slot' + (slot ? '' : ' empty');

      if (slot) {
        const dt = new Date(slot.timestamp);
        const timeStr = `${dt.getMonth() + 1}/${dt.getDate()} ${dt.getHours()}:${String(dt.getMinutes()).padStart(2, '0')}`;
        div.innerHTML = `
          <div class="save-slot-icon">💾</div>
          <div class="save-slot-info">
            <div class="save-slot-title">存档 ${i + 1} — ${slot.levelName || '关卡' + (slot.levelIdx + 1)}</div>
            <div class="save-slot-detail">💰${slot.gold}  ❤️${slot.lives}  ⭐${slot.score}</div>
            <div class="save-slot-wave">🌊 第${slot.currentWave}波  |  🏗️${(slot.towers || []).length}座塔</div>
            <div class="save-slot-time">🕐 ${timeStr}</div>
          </div>
          <div class="save-slot-actions">
            <button class="btn-load-slot" data-action="load" data-slot="${i}">📂 读取</button>
            <button class="btn-delete-slot" data-action="delete" data-slot="${i}">🗑️</button>
          </div>
        `;
      } else {
        div.innerHTML = `
          <div class="save-slot-icon">📁</div>
          <div class="save-slot-info">
            <div class="save-slot-title">存档 ${i + 1} — 空</div>
            <div class="save-slot-detail">${isInGame ? '点击保存当前进度' : '进入游戏后可保存'}</div>
          </div>
        `;
        if (isInGame) {
          div.addEventListener('click', () => {
            audio.uiClick();
            this._doSave(i);
          });
        }
      }

      container.appendChild(div);
    }

    // 为已有存档绑定按钮事件
    container.querySelectorAll('button[data-action="load"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        audio.uiClick();
        this._doLoad(parseInt(btn.dataset.slot));
      });
    });
    container.querySelectorAll('button[data-action="delete"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        audio.uiClick();
        this._doDelete(parseInt(btn.dataset.slot));
      });
    });
  }

  _doSave(slotIdx) {
    const data = this.game.getSaveData();
    if (!data) {
      this._flashMessage('无法保存：游戏未开始');
      return;
    }
    const levelData = LEVELS[this.game.levelIdx];
    data.levelName = levelData.name;
    this.storage.saveGame(slotIdx, data);
    this._flashMessage(`✅ 已保存至存档 ${slotIdx + 1}`);
    this._renderSaveSlots();
  }

  _doLoad(slotIdx) {
    const slot = this.storage.getSlot(slotIdx);
    if (!slot) return;
    this.game.loadSaveData(slot);
    this._saveFromGame = false;
    this.showGameUI();
  }

  _doDelete(slotIdx) {
    this.storage.deleteSlot(slotIdx);
    this._flashMessage(`🗑️ 已删除存档 ${slotIdx + 1}`);
    this._renderSaveSlots();
  }

  showGameOver() {
    this.elements['game-over-title'].textContent = this.game.lives <= 0 ? '💀 防线失守' : '💀 游戏结束';
    this.elements['game-over-stats'].textContent =
      `关卡: ${LEVELS[this.game.levelIdx].name} | 波次: ${this.game.waveManager.currentWave}/${this.game.waveManager.totalWaves} | 得分: ${this.game.score}`;
    this.showOverlay('game-over-panel');

    // 保存分数
    this.storage.setHighScore(this.game.levelIdx, this.game.score);
  }

  showLevelComplete() {
    this.storage.unlockLevel(this.game.levelIdx + 1);
    this.storage.setHighScore(this.game.levelIdx, this.game.score);

    this.elements['level-complete-stats'].textContent =
      `关卡: ${LEVELS[this.game.levelIdx].name} | 剩余生命: ❤️${this.game.lives} | 最终金币: 💰${this.game.gold} | 得分: ${this.game.score}`;

    const hasNext = this.game.levelIdx + 1 < LEVELS.length;
    this.elements['btn-next-level'].style.display = hasNext ? '' : 'none';
    this.showOverlay('level-complete-panel');
  }

  showOverlay(panelId) {
    this.hideAllPanels();
    this.elements[panelId].classList.remove('hidden');
  }

  updateTowerInfo() {
    const tower = this.game.selectedTower;
    if (!tower) {
      this.hideTowerInfo();
      return;
    }

    const panel = this.elements['tower-info-panel'];
    panel.classList.remove('hidden');

    const upgCost = tower.getUpgradeCost();
    const aps = (60 / tower.fireRate).toFixed(1);
    let infoHTML = `
      <div style="color:${tower.color};font-size:15px;font-weight:bold;margin-bottom:4px;">${tower.getDisplayName()} ${'★'.repeat(tower.level)}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;font-size:12px;">
        <div>⚔️ 伤害: <b>${tower.damage}</b></div>
        <div>🎯 射程: <b>${tower.range}px</b></div>
        <div>⏱️ 攻速: <b>${aps}/s</b></div>
    `;
    if (tower.slowFactor) infoHTML += `<div>❄️ 减速: <b style="color:#2196f3;">${Math.round((1 - tower.slowFactor) * 100)}%</b></div>`;
    if (tower.splashRadius) infoHTML += `<div>💥 溅射: <b style="color:#f44336;">${tower.splashRadius}px</b></div>`;
    if (tower.chainCount) infoHTML += `<div>⚡ 连锁: <b style="color:#ffeb3b;">${tower.chainCount}目标</b></div>`;
    infoHTML += `</div>`;

    // 下一级升级预览（显示增量）
    if (tower.level < 2) {
      const base = TOWER_TYPES[tower.type];
      const nextUpg = base.upgrades[tower.level];
      const nextAps = (60 / (nextUpg.fireRate ?? tower.fireRate)).toFixed(1);
      const dmgDelta = (nextUpg.damage ?? tower.damage) - tower.damage;
      const rngDelta = (nextUpg.range ?? tower.range) - tower.range;
      const curAps = (60 / tower.fireRate).toFixed(1);
      infoHTML += `
        <div style="margin-top:8px;padding-top:6px;border-top:1px solid #555;font-size:11px;">
          <div style="color:#ffd700;font-weight:bold;margin-bottom:3px;">⬆️ 升级至 Lv.${tower.level + 2} — 💰${nextUpg.cost}</div>
          <div>⚔️ 伤害: ${tower.damage} → <b style="color:#4caf50;">${nextUpg.damage ?? tower.damage}</b> <span style="color:#4caf50;">(+${dmgDelta})</span></div>
          <div>🎯 射程: ${tower.range} → <b style="color:#4caf50;">${nextUpg.range ?? tower.range}</b> <span style="color:#4caf50;">(+${rngDelta})</span></div>
          <div>⏱️ 攻速: ${curAps} → <b style="color:#4caf50;">${nextAps}</b>/秒</div>`;
      if (nextUpg.slowFactor !== undefined && tower.slowFactor) {
        const curSlow = Math.round((1 - tower.slowFactor) * 100);
        const nextSlow = Math.round((1 - nextUpg.slowFactor) * 100);
        infoHTML += `<div>❄️ 减速: ${curSlow}% → <b style="color:#2196f3;">${nextSlow}%</b></div>`;
      }
      if (nextUpg.splashRadius !== undefined && tower.splashRadius) {
        infoHTML += `<div>💥 溅射: ${tower.splashRadius} → <b style="color:#f44336;">${nextUpg.splashRadius}</b>px</div>`;
      }
      if (nextUpg.chainCount !== undefined && tower.chainCount) {
        infoHTML += `<div>⚡ 连锁: ${tower.chainCount} → <b style="color:#ffeb3b;">${nextUpg.chainCount}</b>目标</div>`;
      }
      infoHTML += `<div style="color:#aaa;font-style:italic;margin-top:2px;">${nextUpg.desc}</div>`;
      infoHTML += `</div>`;
    } else {
      infoHTML += `<div style="margin-top:6px;color:#ffd700;text-align:center;font-weight:bold;">⭐ 已满级</div>`;
    }

    this.elements['tower-info-content'].innerHTML = infoHTML;

    const canUpgrade = tower.level < 2;
    this.elements['btn-upgrade'].disabled = !canUpgrade || this.game.gold < upgCost;
    this.elements['upgrade-cost'].textContent = canUpgrade ? upgCost : 'MAX';

    const sellVal = tower.getSellValue();
    this.elements['sell-value'].textContent = sellVal;
  }

  hideTowerInfo() {
    this.elements['tower-info-panel'].classList.add('hidden');
  }

  updateHUD() {
    const g = this.game;
    const wm = g.waveManager;
    this.elements['hud-lives'].textContent = g.lives;
    this.elements['hud-gold'].textContent = g.gold;
    this.elements['hud-wave'].textContent = wm ? wm.progress : '0/0';
    this.elements['hud-enemies'].textContent = g.enemies.length;

    // 波次计时器
    if (wm && wm.betweenWaves && !wm.allWavesComplete) {
      this.elements['hud-wave-timer'].textContent = '准备就绪';
      this.elements['btn-start-wave'].style.display = '';
    } else if (wm && wm.waveActive) {
      this.elements['hud-wave-timer'].textContent = `剩余 ${wm.spawnQueue.length + g.enemies.length}`;
      this.elements['btn-start-wave'].style.display = 'none';
    } else if (wm && wm.allWavesComplete) {
      this.elements['hud-wave-timer'].textContent = '全部完成!';
      this.elements['btn-start-wave'].style.display = 'none';
    }
  }

  _flashMessage(msg) {
    // 简单的控制台提示（可优化为屏幕上短暂提示）
    const el = document.createElement('div');
    el.textContent = msg;
    el.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#ffd700;font-size:20px;font-weight:bold;pointer-events:none;z-index:100;text-shadow:0 0 10px rgba(0,0,0,0.8);';
    document.getElementById('game-container').appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }
}
