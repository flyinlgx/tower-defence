// ========== 塔防游戏配置文件 ==========

// 画布尺寸
export const CANVAS_W = 960;
export const CANVAS_H = 640;

// 地图区域 (左边)
export const MAP_X = 0;
export const MAP_Y = 36;  // HUD 高度
export const MAP_W = 760;
export const MAP_H = 604;

// 网格
export const CELL_SIZE = 40;
export const COLS = Math.floor(MAP_W / CELL_SIZE);  // 19
export const ROWS = Math.floor(MAP_H / CELL_SIZE);  // 15

// 侧边栏
export const SIDEBAR_X = MAP_W;
export const SIDEBAR_W = CANVAS_W - MAP_W;

// 地图格类型
export const CELL_PATH = 0;
export const CELL_BUILDABLE = 1;
export const CELL_BLOCKED = 2;

// ========== 塔配置 ==========
export const TOWER_TYPES = {
  arrow: {
    id: 'arrow',
    name: '箭塔',
    cost: 50,
    damage: 15,
    range: 165,
    fireRate: 50,       // 帧数间隔（60fps基准）
    bulletSpeed: 6,
    color: '#4caf50',
    bulletColor: '#8bc34a',
    bulletRadius: 3,
    description: '快速攻击，基础伤害',
    upgrades: [
      { damage: 22, range: 190, fireRate: 42, cost: 40, desc: '伤害+7 射程+25 攻速↑' },
      { damage: 33, range: 220, fireRate: 33, cost: 80, desc: '伤害+11 射程+30 攻速↑↑' },
    ],
  },
  ice: {
    id: 'ice',
    name: '冰塔',
    cost: 75,
    damage: 8,
    range: 95,
    fireRate: 75,
    bulletSpeed: 4,
    color: '#2196f3',
    bulletColor: '#bbdefb',
    bulletRadius: 4,
    slowFactor: 0.5,
    slowDuration: 120,  // 帧
    description: '减速敌人',
    upgrades: [
      { damage: 12, range: 110, fireRate: 68, slowFactor: 0.4, cost: 50, desc: '伤害+4 射程+15 减速↑' },
      { damage: 18, range: 130, fireRate: 58, slowFactor: 0.25, cost: 95, desc: '伤害+6 射程+20 减速↑↑' },
    ],
  },
  cannon: {
    id: 'cannon',
    name: '炮塔',
    cost: 100,
    damage: 40,
    range: 85,
    fireRate: 130,
    bulletSpeed: 3,
    color: '#f44336',
    bulletColor: '#ff5722',
    bulletRadius: 5,
    splashRadius: 45,
    description: '范围溅射伤害',
    upgrades: [
      { damage: 58, range: 100, splashRadius: 55, fireRate: 115, cost: 65, desc: '伤害+18 射程+15 溅射↑' },
      { damage: 85, range: 120, splashRadius: 70, fireRate: 95, cost: 120, desc: '伤害+27 射程+20 溅射↑↑' },
    ],
  },
  lightning: {
    id: 'lightning',
    name: '雷塔',
    cost: 85,
    damage: 18,
    range: 130,
    fireRate: 90,
    bulletSpeed: 8,
    color: '#ffeb3b',
    bulletColor: '#fff176',
    bulletRadius: 2,
    chainCount: 3,
    chainRange: 100,
    description: '连锁闪电攻击',
    upgrades: [
      { damage: 27, range: 150, chainCount: 4, fireRate: 78, cost: 55, desc: '伤害+9 射程+20 连锁+1' },
      { damage: 40, range: 175, chainCount: 5, fireRate: 65, cost: 105, desc: '伤害+13 射程+25 连锁+1' },
    ],
  },
};

// ========== 敌人配置 ==========
export const ENEMY_TYPES = {
  normal: {
    id: 'normal', name: '普通', hp: 80, speed: 1.2, reward: 10,
    color: '#e91e63', radius: 9, damage: 1,
  },
  fast: {
    id: 'fast', name: '快速', hp: 45, speed: 2.8, reward: 15,
    color: '#ff9800', radius: 7, damage: 1,
  },
  tank: {
    id: 'tank', name: '坦克', hp: 280, speed: 0.7, reward: 30,
    color: '#9c27b0', radius: 14, damage: 2,
  },
  boss: {
    id: 'boss', name: 'Boss', hp: 1200, speed: 0.55, reward: 150,
    color: '#ffffff', radius: 22, damage: 5,
  },
};

// ========== 游戏平衡参数 ==========
export const START_GOLD = 200;
export const START_LIVES = 20;
export const SELL_REFUND_RATIO = 0.6;
export const WAVE_BONUS = 25;
export const MAX_TOWER_LEVEL = 3;  // 0,1,2 → Lv.1,2,3

// ========== 关卡地图定义 ==========
// 0=path, 1=buildable, 2=blocked

function makeEmptyMap() {
  const map = [];
  for (let r = 0; r < ROWS; r++) {
    map[r] = new Array(COLS).fill(CELL_BUILDABLE);
  }
  return map;
}

function carvePath(map, waypoints) {
  // 在路径点之间画路径 (Bresenham 简化版，路径格宽 1)
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [c1, r1] = waypoints[i];
    const [c2, r2] = waypoints[i + 1];
    const dc = Math.abs(c2 - c1);
    const dr = Math.abs(r2 - r1);
    const steps = Math.max(dc, dr);
    for (let s = 0; s <= steps; s++) {
      const t = steps === 0 ? 0 : s / steps;
      const c = Math.round(c1 + (c2 - c1) * t);
      const r = Math.round(r1 + (r2 - r1) * t);
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
        // 同时标记路径及相邻格为 blocked (作为边界)
        map[r][c] = CELL_PATH;
      }
    }
  }
  // 路径周边设为 blocked 作为装饰/边界
  const blocked = new Set();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (map[r][c] === CELL_PATH) continue;
      // 检查是否紧邻路径
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && map[nr][nc] === CELL_PATH) {
          blocked.add(`${r},${c}`);
        }
      }
    }
  }
  for (const key of blocked) {
    const [r, c] = key.split(',').map(Number);
    map[r][c] = CELL_BLOCKED;
  }
  return map;
}

// 将 waypoint 网格坐标转为像素坐标 (单元格中心)
function waypointsToPixels(wps) {
  return wps.map(([c, r]) => ({
    x: c * CELL_SIZE + CELL_SIZE / 2,
    y: MAP_Y + r * CELL_SIZE + CELL_SIZE / 2,
  }));
}

// 关卡 1: 草原 — S 形路径
const WPS1_GRID = [[0,2],[6,2],[6,7],[14,7],[14,12],[8,12],[8,3],[18,3],[18,14]];
const map1 = makeEmptyMap();
carvePath(map1, WPS1_GRID);

// 关卡 2: 沙漠 — 双路径交错
const WPS2_GRID = [[0,7],[4,7],[4,2],[10,2],[10,12],[16,12],[16,5],[18,5]];
const map2 = makeEmptyMap();
carvePath(map2, WPS2_GRID);

// 关卡 3: 雪地 — 多拐弯长路径
const WPS3_GRID = [[0,1],[5,1],[5,8],[2,8],[2,5],[9,5],[9,13],[15,13],[15,3],[18,3]];
const map3 = makeEmptyMap();
carvePath(map3, WPS3_GRID);

// 关卡 4: 火山 — 交叉路径
const WPS4_GRID = [[0,4],[7,4],[7,10],[3,10],[3,6],[14,6],[14,13],[10,13],[10,1],[18,1]];
const map4 = makeEmptyMap();
carvePath(map4, WPS4_GRID);

// 关卡 5: 最终 — 复杂迂回
const WPS5_GRID = [[0,7],[3,7],[3,2],[8,2],[8,9],[13,9],[13,3],[17,3],[17,10],[5,10],[5,13],[17,13]];
const map5 = makeEmptyMap();
carvePath(map5, WPS5_GRID);

export const LEVELS = [
  {
    id: 0, name: '草原防线', bgColor: '#1b5e20',
    map: map1, waypointsGrid: WPS1_GRID, waypoints: waypointsToPixels(WPS1_GRID),
    waves: 10, startGold: 200, startLives: 20,
    difficultyMul: 1.0,
  },
  {
    id: 1, name: '沙漠要塞', bgColor: '#e65100',
    map: map2, waypointsGrid: WPS2_GRID, waypoints: waypointsToPixels(WPS2_GRID),
    waves: 15, startGold: 220, startLives: 18,
    difficultyMul: 1.25,
  },
  {
    id: 2, name: '冰封峡谷', bgColor: '#01579b',
    map: map3, waypointsGrid: WPS3_GRID, waypoints: waypointsToPixels(WPS3_GRID),
    waves: 20, startGold: 250, startLives: 15,
    difficultyMul: 1.5,
  },
  {
    id: 3, name: '火山地狱', bgColor: '#bf360c',
    map: map4, waypointsGrid: WPS4_GRID, waypoints: waypointsToPixels(WPS4_GRID),
    waves: 25, startGold: 280, startLives: 12,
    difficultyMul: 1.8,
  },
  {
    id: 4, name: '终极防线', bgColor: '#311b92',
    map: map5, waypointsGrid: WPS5_GRID, waypoints: waypointsToPixels(WPS5_GRID),
    waves: 30, startGold: 300, startLives: 10,
    difficultyMul: 2.2,
  },
];

// 波次生成参数
export function getWaveConfig(levelIdx, waveIdx, totalWaves) {
  const diff = LEVELS[levelIdx].difficultyMul;
  const progress = waveIdx / totalWaves;  // 0..1
  const count = Math.floor(5 + progress * 15 * diff);
  const hpMul = 1 + progress * 1.5 * diff;
  const speedMul = 1 + progress * 0.3;

  // 敌人组合
  const enemies = [];
  const types = ['normal', 'fast', 'tank'];
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    let type;
    if (progress > 0.7 && r < 0.1 * diff) type = 'boss';
    else if (progress > 0.4 && r < 0.25) type = 'tank';
    else if (r < 0.45) type = 'fast';
    else type = 'normal';
    enemies.push({ type, hpMul, speedMul });
  }

  // Boss 波：每5波一个 Boss
  if ((waveIdx + 1) % 5 === 0) {
    enemies.push({ type: 'boss', hpMul: hpMul * 1.5, speedMul });
  }

  return { enemies, spawnInterval: Math.max(15, 40 - progress * 20) };
}
