const STORAGE_KEY = 'tower_defense_geo_save';

const DEFAULT_SAVE = {
  unlockedLevel: 0,
  highScores: {},
  saveSlots: [null, null, null, null, null],  // 5个存档位
};

export class StorageManager {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        return { ...DEFAULT_SAVE, ...data, saveSlots: data.saveSlots || [null, null, null, null, null] };
      }
    } catch (e) { /* ignore */ }
    return { ...DEFAULT_SAVE };
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) { /* ignore */ }
  }

  // ---- 进度 ----
  getUnlockedLevel() { return this.data.unlockedLevel; }
  unlockLevel(levelIdx) {
    if (levelIdx > this.data.unlockedLevel) {
      this.data.unlockedLevel = levelIdx;
      this._save();
    }
  }
  isLevelUnlocked(levelIdx) { return levelIdx <= this.data.unlockedLevel; }
  getHighScore(levelIdx) { return this.data.highScores[levelIdx] || 0; }
  setHighScore(levelIdx, score) {
    if (score > (this.data.highScores[levelIdx] || 0)) {
      this.data.highScores[levelIdx] = score;
      this._save();
    }
  }

  // ---- 存档槽 ----
  getSlot(slotIdx) {
    if (slotIdx < 0 || slotIdx > 4) return null;
    return this.data.saveSlots[slotIdx] || null;
  }

  getAllSlots() {
    return this.data.saveSlots.map((s, i) => s ? { ...s, slotIdx: i } : null);
  }

  saveGame(slotIdx, gameData) {
    if (slotIdx < 0 || slotIdx > 4) return false;
    this.data.saveSlots[slotIdx] = {
      ...gameData,
      timestamp: Date.now(),
    };
    this._save();
    return true;
  }

  deleteSlot(slotIdx) {
    if (slotIdx < 0 || slotIdx > 4) return false;
    this.data.saveSlots[slotIdx] = null;
    this._save();
    return true;
  }

  resetAll() {
    this.data = { ...DEFAULT_SAVE };
    this._save();
  }
}
