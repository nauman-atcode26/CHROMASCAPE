const KEYS = {
  API_KEY: 'chromascape_pexels_api_key',
  FAVORITES: 'chromascape_favorites_v1',
  DEVICE_MODE: 'chromascape_device_mode',
};

export const storage = {
  getApiKey() {
    return localStorage.getItem(KEYS.API_KEY) || '';
  },

  setApiKey(key) {
    if (key && key.trim()) {
      localStorage.setItem(KEYS.API_KEY, key.trim());
    } else {
      localStorage.removeItem(KEYS.API_KEY);
    }
  },

  getDeviceMode() {
    return localStorage.getItem(KEYS.DEVICE_MODE) || 'all';
  },

  setDeviceMode(mode) {
    localStorage.setItem(KEYS.DEVICE_MODE, mode);
  },

  getFavorites() {
    try {
      const raw = localStorage.getItem(KEYS.FAVORITES);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveFavorites(items) {
    try {
      localStorage.setItem(KEYS.FAVORITES, JSON.stringify(items));
    } catch {
      // Ignore quota errors
    }
  },

  isFavorite(id) {
    return this.getFavorites().some((item) => String(item.id) === String(id));
  },

  toggleFavorite(wallpaper) {
    const current = this.getFavorites();
    const exists = current.some((item) => String(item.id) === String(wallpaper.id));
    const next = exists
      ? current.filter((item) => String(item.id) !== String(wallpaper.id))
      : [wallpaper, ...current];
    this.saveFavorites(next);
    return { saved: !exists, items: next };
  },

  clearFavorites() {
    this.saveFavorites([]);
    return [];
  },
};
