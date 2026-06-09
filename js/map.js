import { CELL_SIZE, CELL_PATH, CELL_BUILDABLE, CELL_BLOCKED, MAP_Y, COLS, ROWS, SIDEBAR_X } from './config.js';

export class GameMap {
  constructor(levelData) {
    this.grid = levelData.map.map(r => [...r]);  // 深拷贝
    this.waypoints = levelData.waypoints;
    this.bgColor = levelData.bgColor;
    this.towers = new Map();  // key: "col,row" → tower
  }

  getCell(col, row) {
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
    return this.grid[row][col];
  }

  isBuildable(col, row) {
    return this.getCell(col, row) === CELL_BUILDABLE && !this.towers.has(`${col},${row}`);
  }

  placeTower(col, row, tower) {
    const key = `${col},${row}`;
    if (this.towers.has(key)) return false;
    this.towers.set(key, tower);
    tower.gridCol = col;
    tower.gridRow = row;
    tower.x = col * CELL_SIZE + CELL_SIZE / 2;
    tower.y = MAP_Y + row * CELL_SIZE + CELL_SIZE / 2;
    return true;
  }

  removeTower(col, row) {
    const key = `${col},${row}`;
    return this.towers.delete(key);
  }

  getTower(col, row) {
    return this.towers.get(`${col},${row}`);
  }

  getAllTowers() {
    return [...this.towers.values()];
  }

  // 获取某个射程范围内的所有敌人
  getEnemiesInRange(x, y, range, enemies) {
    return enemies.filter(e => {
      const dx = e.x - x;
      const dy = e.y - y;
      return Math.sqrt(dx * dx + dy * dy) <= range && e.alive;
    });
  }

  render(ctx) {
    // 背景
    ctx.fillStyle = this.bgColor;
    ctx.fillRect(0, MAP_Y, SIDEBAR_X, ctx.canvas.height - MAP_Y);

    // 网格线
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 0.5;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * CELL_SIZE;
        const y = MAP_Y + r * CELL_SIZE;
        ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
      }
    }

    // 格子渲染
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * CELL_SIZE;
        const y = MAP_Y + r * CELL_SIZE;
        const cell = this.grid[r][c];

        if (cell === CELL_PATH) {
          ctx.fillStyle = '#3e2723';
          ctx.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
        } else if (cell === CELL_BUILDABLE) {
          ctx.fillStyle = 'rgba(76, 175, 80, 0.15)';
          ctx.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
        } else if (cell === CELL_BLOCKED) {
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
        }
      }
    }
  }

  // 网格坐标 ← 像素坐标
  pixelToGrid(px, py) {
    const col = Math.floor(px / CELL_SIZE);
    const row = Math.floor((py - MAP_Y) / CELL_SIZE);
    return { col, row };
  }
}
