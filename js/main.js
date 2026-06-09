import { CANVAS_W, CANVAS_H, MAP_Y, CELL_SIZE, SIDEBAR_X, MAP_W } from './config.js';
import { Game, STATE } from './game.js';
import { UIManager } from './ui.js';
import { StorageManager } from './storage.js';

// ========== 初始化 ==========
const canvas = document.getElementById('game-canvas');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const storage = new StorageManager();
const game = new Game();
const ui = new UIManager(game, storage);

// ========== 鼠标事件 ==========
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_W / rect.width;
  const scaleY = CANVAS_H / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  game.mouseX = mx;
  game.mouseY = my;

  // 更新悬停格
  if (mx < SIDEBAR_X && my > MAP_Y) {
    const col = Math.floor(mx / CELL_SIZE);
    const row = Math.floor((my - MAP_Y) / CELL_SIZE);
    game.setHoveredCell(col, row);
  } else {
    game.setHoveredCell(-1, -1);
  }
});

canvas.addEventListener('click', (e) => {
  if (game.state !== STATE.PLAYING) return;

  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_W / rect.width;
  const scaleY = CANVAS_H / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  // 检查是否点击了弹出菜单按钮
  const popupBtns = game._popupBtns;
  if (popupBtns) {
    const hit = (b) => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h;
    if (hit(popupBtns.upgrade)) {
      const result = game.upgradeTower(game.selectedTower);
      if (result?.error) ui._flashMessage(result.error);
      ui.updateTowerInfo();
      return;
    }
    if (hit(popupBtns.sell)) {
      const value = game.sellTower(game.selectedTower);
      ui._flashMessage(`出售获得 ${value} 💰`);
      ui.hideTowerInfo();
      return;
    }
  }

  // 点击地图区域
  if (mx < SIDEBAR_X && my > MAP_Y) {
    const col = Math.floor(mx / CELL_SIZE);
    const row = Math.floor((my - MAP_Y) / CELL_SIZE);

    // 如果已选中塔类型 → 尝试建造
    if (game.selectedTowerType) {
      const result = game.tryPlaceTower(col, row);
      if (result?.error) {
        ui._flashMessage(result.error);
      } else if (result) {
        // 建造成功，保持选择以便连续放置
        ui._updateTowerSelection();
      }
    } else {
      // 点击查看已放置的塔
      const tower = game.selectPlacedTower(col, row);
      if (tower) {
        ui.updateTowerInfo();
      } else {
        game.deselectAll();
        ui.hideTowerInfo();
        ui._updateTowerSelection();
      }
    }
  } else if (mx >= SIDEBAR_X) {
    // 点击侧边栏区域不处理（由 HTML overlay 处理）
  }
});

// 右键取消选择
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  game.deselectAll();
  ui.hideTowerInfo();
  ui._updateTowerSelection();
});

// ========== 游戏循环 ==========
let lastTime = 0;
let frameAccum = 0;

function gameLoop(timestamp) {
  const dt = timestamp - lastTime;
  lastTime = timestamp;

  // 固定 60fps 更新
  frameAccum += dt;
  const TARGET_FRAME = 1000 / 60;

  while (frameAccum >= TARGET_FRAME) {
    frameAccum -= TARGET_FRAME;
    for (let i = 0; i < game.speedMultiplier; i++) {
      game.update();
    }
  }

  // 渲染
  game.render(ctx);

  // 更新 HUD
  if (game.state === STATE.PLAYING || game.state === STATE.PAUSED) {
    ui.updateHUD();
  }

  // 暂停遮罩
  if (game.state === STATE.PAUSED) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⏸️ 已暂停', CANVAS_W / 2, CANVAS_H / 2);
  }

  requestAnimationFrame(gameLoop);
}

// ========== 初始状态 ==========
ui.showMenu();
requestAnimationFrame(gameLoop);
