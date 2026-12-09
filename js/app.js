import { CATEGORIES, COLOR_FILTERS, CURATED_SHOWCASE } from './data/curatedFallback.js';
import {
  detectServerProxy,
  fetchWallpapers,
  getLastRateLimit,
  isLiveMode,
  verifyApiKey,
} from './services/pexelsApi.js';
import { storage } from './services/storage.js';
import {
  exportEditedWallpaper,
  renderDeviceMockup,
  updateMockupTweaks,
} from './components/DevicePreview.js';

const state = {
  deviceMode: storage.getDeviceMode(), // 'all' | 'mobile' | 'desktop'
  category: 'curated',
  color: 'all',
  query: '',
  page: 1,
  hasMore: false,
  loading: false,
  wallpapers: [],
  activeIndex: -1,
  mockupMode: 'mobile-lock',
  tweaks: { dim: 0, blur: 0, mono: false },
  savedFilter: 'all',
  heroDesktopItem: CURATED_SHOWCASE[0],
  heroMobileItem: CURATED_SHOWCASE[1],
};

// DOM Elements
const els = {
  auraPrimary: document.getElementById('auraPrimary'),
  auraSecondary: document.getElementById('auraSecondary'),
  brandReset: document.getElementById('brandReset'),
  openSavedBtn: document.getElementById('openSavedBtn'),
  savedCount: document.getElementById('savedCount'),
  openApiModalBtn: document.getElementById('openApiModalBtn'),
  apiStatusDot: document.getElementById('apiStatusDot'),
  apiStatusLabel: document.getElementById('apiStatusLabel'),

  searchForm: document.getElementById('searchForm'),
  searchInput: document.getElementById('searchInput'),
  deviceTabs: document.querySelectorAll('.device-tab'),
  categoryBar: document.getElementById('categoryBar'),
  colorPalette: document.getElementById('colorPalette'),
  activeModeChip: document.getElementById('activeModeChip'),
  resultsCount: document.getElementById('resultsCount'),
  shuffleBtn: document.getElementById('shuffleBtn'),

  heroDesktopCard: document.getElementById('heroDesktopCard'),
  heroDesktopImg: document.getElementById('heroDesktopImg'),
  heroDesktopTitle: document.getElementById('heroDesktopTitle'),
  heroMobileCard: document.getElementById('heroMobileCard'),
  heroMobileImg: document.getElementById('heroMobileImg'),
  heroMobileClock: document.getElementById('heroMobileClock'),

  galleryGrid: document.getElementById('galleryGrid'),
  emptyState: document.getElementById('emptyState'),
  resetFiltersBtn: document.getElementById('resetFiltersBtn'),
  loadMoreWrap: document.getElementById('loadMoreWrap'),
  loadMoreBtn: document.getElementById('loadMoreBtn'),

  // Studio Modal
  studioModal: document.getElementById('studioModal'),
  closeStudioBtn: document.getElementById('closeStudioBtn'),
  mockupTabs: document.querySelectorAll('.mockup-tab'),
  mockupViewport: document.getElementById('mockupViewport'),
  prevWallBtn: document.getElementById('prevWallBtn'),
  nextWallBtn: document.getElementById('nextWallBtn'),
  studioOrientBadge: document.getElementById('studioOrientBadge'),
  studioResBadge: document.getElementById('studioResBadge'),
  studioTitle: document.getElementById('studioTitle'),
  studioPhotographer: document.getElementById('studioPhotographer'),
  studioPexelsLink: document.getElementById('studioPexelsLink'),
  copyHexBtn: document.getElementById('copyHexBtn'),
  studioColorDot: document.getElementById('studioColorDot'),
  studioHexText: document.getElementById('studioHexText'),
  studioFavBtn: document.getElementById('studioFavBtn'),
  studioFavText: document.getElementById('studioFavText'),
  dimSlider: document.getElementById('dimSlider'),
  dimValLabel: document.getElementById('dimValLabel'),
  blurSlider: document.getElementById('blurSlider'),
  blurValLabel: document.getElementById('blurValLabel'),
  monoToggle: document.getElementById('monoToggle'),
  resetTweaksBtn: document.getElementById('resetTweaksBtn'),
  downloadBtns: document.querySelectorAll('.dl-btn'),
  downloadEditedBtn: document.getElementById('downloadEditedBtn'),

  // Saved Drawer
  savedDrawer: document.getElementById('savedDrawer'),
  closeDrawerBtn: document.getElementById('closeDrawerBtn'),
  drawerSubtitle: document.getElementById('drawerSubtitle'),
  drawerFilters: document.querySelectorAll('.drawer-filter'),
  clearSavedBtn: document.getElementById('clearSavedBtn'),
  savedList: document.getElementById('savedList'),

  // API Modal
  apiModal: document.getElementById('apiModal'),
  closeApiModalBtn: document.getElementById('closeApiModalBtn'),
  apiKeyForm: document.getElementById('apiKeyForm'),
  apiKeyInput: document.getElementById('apiKeyInput'),
  toggleKeyVisBtn: document.getElementById('toggleKeyVisBtn'),
  apiFeedback: document.getElementById('apiFeedback'),
  saveApiKeyBtn: document.getElementById('saveApiKeyBtn'),
  useDemoModeBtn: document.getElementById('useDemoModeBtn'),
  rateLimitInfo: document.getElementById('rateLimitInfo'),

  toastStack: document.getElementById('toastStack'),
};

/* =========================================================
   INITIALIZATION
   ========================================================= */
async function init() {
  renderCategories();
  renderColorPalette();
  syncDeviceTabs();
  updateHeroClock();
  setInterval(updateHeroClock, 30000);
  updateSavedCount();

  await detectServerProxy();
  updateApiStatusUI();
  hydrateHeroShowcase();
  bindEvents();

  await loadGallery({ reset: true });
}

function updateHeroClock() {
  const now = new Date();
  els.heroMobileClock.textContent = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function hydrateHeroShowcase() {
  const desktopItem = CURATED_SHOWCASE.find((w) => w.orientation === 'landscape') || CURATED_SHOWCASE[0];
  const mobileItem = CURATED_SHOWCASE.find((w) => w.orientation === 'portrait') || CURATED_SHOWCASE[1];

  state.heroDesktopItem = desktopItem;
  state.heroMobileItem = mobileItem;

  els.heroDesktopImg.src = desktopItem.src.landscape;
  els.heroDesktopImg.alt = desktopItem.title;
  els.heroDesktopTitle.textContent = desktopItem.title;

  els.heroMobileImg.src = mobileItem.src.portrait;
  els.heroMobileImg.alt = mobileItem.title;
}

/* =========================================================
   UI RENDERING: FILTERS & STATUS
   ========================================================= */
function renderCategories() {
  els.categoryBar.innerHTML = CATEGORIES.map(
    (cat) => `
    <button
      class="cat-chip ${state.category === cat.id ? 'active' : ''}"
      data-category="${cat.id}"
      type="button"
    >
      ${cat.label}
    </button>
  `
  ).join('');
}

function renderColorPalette() {
  const orbs = COLOR_FILTERS.map((c) => {
    const isAll = c.id === 'all';
    const style = isAll ? '' : `style="background-color: ${c.hex};"`;
    return `
      <button
        class="color-orb ${isAll ? 'color-orb-all' : ''} ${state.color === c.id ? 'active' : ''}"
        data-color="${c.id}"
        title="${c.label}"
        aria-label="Filter by ${c.label}"
        type="button"
        ${style}
      ></button>
    `;
  }).join('');

  els.colorPalette.innerHTML = `<span class="palette-label">Hue</span>${orbs}`;
}

function syncDeviceTabs() {
  els.deviceTabs.forEach((btn) => {
    const active = btn.dataset.device === state.deviceMode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  els.galleryGrid.dataset.device = state.deviceMode;

  const modeLabels = {
    all: 'All Screens',
    mobile: 'Mobile 9:16',
    desktop: 'Desktop 16:9',
  };
  els.activeModeChip.textContent = modeLabels[state.deviceMode] || 'All Screens';
}

function updateApiStatusUI() {
  const live = isLiveMode();
  els.apiStatusDot.classList.toggle('live', live);
  els.apiStatusLabel.textContent = live ? 'Pexels Live' : 'Demo Showcase';

  const existingKey = storage.getApiKey();
  if (existingKey) {
    els.apiKeyInput.value = existingKey;
  }

  const rl = getLastRateLimit();
  els.rateLimitInfo.textContent = rl
    ? `Quota remaining: ${rl.remaining} / ${rl.limit} requests`
    : '';
}

function updateSavedCount() {
  const items = storage.getFavorites();
  els.savedCount.textContent = String(items.length);
}

/* =========================================================
   GALLERY LOADING & RENDERING
   ========================================================= */
async function loadGallery({ reset = false } = {}) {
  if (state.loading) return;
  state.loading = true;

  if (reset) {
    state.page = 1;
    state.wallpapers = [];
    renderSkeletons(8);
  } else {
    els.loadMoreBtn.disabled = true;
    els.loadMoreBtn.querySelector('span').textContent = 'Loading...';
  }

  try {
    const res = await fetchWallpapers({
      query: state.query,
      category: state.category,
      color: state.color,
      deviceMode: state.deviceMode,
      page: state.page,
      perPage: 24,
    });

    if (reset) {
      state.wallpapers = res.items;
    } else {
      const existingIds = new Set(state.wallpapers.map((w) => String(w.id)));
      const uniqueNew = res.items.filter((w) => !existingIds.has(String(w.id)));
      state.wallpapers = [...state.wallpapers, ...uniqueNew];
    }

    state.hasMore = res.hasMore;
    renderGallery();
    updateApiStatusUI();

    const countText = `${state.wallpapers.length}${res.totalResults > state.wallpapers.length ? ` of ${res.totalResults.toLocaleString()}` : ''} wallpapers`;
    els.resultsCount.textContent = countText;
  } catch (err) {
    if (err.message === 'INVALID_KEY') {
      showToast('Invalid Pexels API key — switched back to Demo Showcase.');
      storage.setApiKey('');
      updateApiStatusUI();
      state.loading = false;
      return loadGallery({ reset: true });
    }
    if (err.message === 'RATE_LIMIT') {
      showToast('Pexels API rate limit reached. Try again shortly.');
    } else {
      showToast('Could not fetch from Pexels API. Showing Showcase.');
    }
    renderGallery();
  } finally {
    state.loading = false;
    els.loadMoreBtn.disabled = false;
    els.loadMoreBtn.querySelector('span').textContent = 'Load More Wallpapers';
  }
}

function renderSkeletons(count = 8) {
  els.emptyState.classList.add('hidden');
  els.loadMoreWrap.classList.add('hidden');
  els.galleryGrid.innerHTML = Array.from({ length: count })
    .map(() => `<div class="skeleton-card" aria-hidden="true"></div>`)
    .join('');
}

function getCardImageUrl(item) {
  if (state.deviceMode === 'mobile') {
    return item.src.portrait || item.src.large;
  }
  if (state.deviceMode === 'desktop') {
    return item.src.landscape || item.src.large2x;
  }
  return item.orientation === 'portrait'
    ? item.src.portrait || item.src.large
    : item.src.landscape || item.src.large2x;
}

function renderGallery() {
  if (!state.wallpapers.length) {
    els.galleryGrid.innerHTML = '';
    els.emptyState.classList.remove('hidden');
    els.loadMoreWrap.classList.add('hidden');
    return;
  }

  els.emptyState.classList.add('hidden');
  els.loadMoreWrap.classList.toggle('hidden', !state.hasMore);

  const favIds = new Set(storage.getFavorites().map((f) => String(f.id)));

  els.galleryGrid.innerHTML = state.wallpapers
    .map((item, idx) => {
      const isPortrait =
        state.deviceMode === 'mobile' ||
        (state.deviceMode === 'all' && item.orientation === 'portrait');
      const isFeaturedWide =
        state.deviceMode === 'all' && !isPortrait && idx % 5 === 0;

      const cardClasses = [
        'wall-card',
        isPortrait ? 'is-portrait' : 'is-landscape',
        isFeaturedWide ? 'featured-wide' : '',
      ]
        .filter(Boolean)
        .join(' ');

      const badgeLabel =
        state.deviceMode === 'mobile'
          ? 'MOBILE 9:16'
          : state.deviceMode === 'desktop'
          ? 'DESKTOP 16:9'
          : item.orientation === 'portrait'
          ? 'MOBILE 9:16'
          : 'DESKTOP 16:9';

      const isSaved = favIds.has(String(item.id));
      const imgUrl = getCardImageUrl(item);

      return `
      <article
        class="${cardClasses}"
        data-index="${idx}"
        data-id="${item.id}"
        style="background-color: ${item.avg_color || '#141622'}; animation-delay: ${Math.min(idx % 12, 8) * 35}ms;"
        tabindex="0"
        aria-label="${escapeHtml(item.title)}"
      >
        <img
          class="wall-img"
          src="${imgUrl}"
          alt="${escapeHtml(item.title)}"
          loading="lazy"
          decoding="async"
        />
        <div class="wall-top-badges">
          <span class="device-badge">${badgeLabel}</span>
          <button
            class="card-fav-btn ${isSaved ? 'saved' : ''}"
            data-action="fav"
            data-index="${idx}"
            type="button"
            aria-label="${isSaved ? 'Remove from saved' : 'Save wallpaper'}"
          >
            <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        </div>

        <div class="wall-overlay">
          <div class="wall-title">${escapeHtml(item.title)}</div>
          <div class="wall-meta-bar">
            <span class="wall-author">by ${escapeHtml(item.photographer)}</span>
            <div class="wall-actions">
              <button
                class="card-mini-btn"
                data-action="quick-dl"
                data-index="${idx}"
                type="button"
                title="Quick Download"
              >
                <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                <span>Get</span>
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
    })
    .join('');
}

/* =========================================================
   AMBIENT AURA ADAPTATION
   ========================================================= */
function setAmbientAura(hex) {
  if (!hex || !hex.startsWith('#')) return;
  const rgb = hexToRgb(hex);
  if (!rgb) return;
  els.auraPrimary.style.background = `radial-gradient(circle, rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16) 0%, transparent 72%)`;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return null;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return null;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/* =========================================================
   STUDIO LIGHTBOX & DEVICE PREVIEW
   ========================================================= */
function openStudioByItem(item, indexInList = -1) {
  state.activeIndex = indexInList;
  state.activeItem = item;

  // Smart default mockup mode based on current device tab or photo orientation
  if (state.deviceMode === 'desktop') {
    state.mockupMode = 'desktop';
  } else if (state.deviceMode === 'mobile') {
    state.mockupMode = 'mobile-lock';
  } else {
    state.mockupMode = item.orientation === 'landscape' ? 'desktop' : 'mobile-lock';
  }

  resetTweaks(false);
  hydrateStudioModal(item);
  els.studioModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function hydrateStudioModal(item) {
  setAmbientAura(item.avg_color);

  els.studioTitle.textContent = item.title;
  els.studioPhotographer.textContent = item.photographer;
  els.studioPhotographer.href = item.photographer_url || item.url;
  els.studioPexelsLink.href = item.url;

  els.studioOrientBadge.textContent =
    item.orientation === 'portrait' ? 'NATIVE PORTRAIT 9:16' : 'NATIVE WIDESCREEN 16:9';
  els.studioResBadge.textContent = `${item.width} × ${item.height}`;

  els.studioColorDot.style.backgroundColor = item.avg_color;
  els.studioHexText.textContent = item.avg_color.toUpperCase();

  const saved = storage.isFavorite(item.id);
  els.studioFavBtn.classList.toggle('saved', saved);
  els.studioFavText.textContent = saved ? 'Saved' : 'Save';

  els.mockupTabs.forEach((t) => {
    t.classList.toggle('active', t.dataset.mockup === state.mockupMode);
  });

  const canNav = state.activeIndex >= 0 && state.wallpapers.length > 1;
  els.prevWallBtn.disabled = !canNav;
  els.nextWallBtn.disabled = !canNav;

  renderDeviceMockup(els.mockupViewport, item, state.mockupMode, state.tweaks);
}

function closeStudioModal() {
  els.studioModal.classList.add('hidden');
  document.body.style.overflow = '';
}

function resetTweaks(rerender = true) {
  state.tweaks = { dim: 0, blur: 0, mono: false };
  els.dimSlider.value = '0';
  els.dimValLabel.textContent = '0%';
  els.blurSlider.value = '0';
  els.blurValLabel.textContent = '0px';
  els.monoToggle.checked = false;
  if (rerender && state.activeItem) {
    updateMockupTweaks(els.mockupViewport, state.tweaks);
  }
}

/* =========================================================
   DOWNLOAD ENGINE
   ========================================================= */
async function downloadWallpaperPreset(item, preset) {
  let url = item.src.original;
  let filename = `chromascape-${item.id}-original.jpg`;

  if (preset === 'mobile') {
    url = item.src.mobilePro || item.src.portrait;
    filename = `chromascape-${item.id}-mobile-1290x2796.jpg`;
  } else if (preset === 'desktop') {
    url = item.src.desktop4k || item.src.landscape;
    filename = `chromascape-${item.id}-desktop-4k.jpg`;
  } else if (preset === 'ultrawide') {
    url = item.src.ultrawide || item.src.landscape;
    filename = `chromascape-${item.id}-ultrawide-3440x1440.jpg`;
  }

  showToast(`Preparing ${preset.toUpperCase()} download...`);

  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('Fetch failed');
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
    showToast(`Downloaded ${filename}`);
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast('Opened full-resolution image in new tab.');
  }
}

/* =========================================================
   SAVED FAVORITES DRAWER
   ========================================================= */
function openSavedDrawer() {
  renderSavedList();
  els.savedDrawer.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeSavedDrawer() {
  els.savedDrawer.classList.add('hidden');
  if (els.studioModal.classList.contains('hidden')) {
    document.body.style.overflow = '';
  }
}

function renderSavedList() {
  const all = storage.getFavorites();
  const filtered = all.filter((item) => {
    if (state.savedFilter === 'mobile') return item.orientation === 'portrait';
    if (state.savedFilter === 'desktop') return item.orientation === 'landscape';
    return true;
  });

  els.drawerSubtitle.textContent = `${all.length} wallpaper${all.length === 1 ? '' : 's'} saved locally`;

  if (!filtered.length) {
    els.savedList.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 48px 12px; color: var(--text-muted); font-size: 0.88rem;">
        No saved wallpapers in this view yet. Tap the heart icon on any wallpaper to curate your collection.
      </div>
    `;
    return;
  }

  els.savedList.innerHTML = filtered
    .map(
      (item) => `
    <div class="saved-item" data-saved-id="${item.id}" style="background-color: ${item.avg_color || '#141622'};">
      <img src="${item.src.portrait || item.src.large}" alt="${escapeHtml(item.title)}" loading="lazy" />
      <button class="saved-remove-btn" data-remove-id="${item.id}" type="button" title="Remove">
        &times;
      </button>
    </div>
  `
    )
    .join('');
}

/* =========================================================
   EVENT BINDINGS
   ========================================================= */
function bindEvents() {
  // Brand reset
  els.brandReset.addEventListener('click', (e) => {
    e.preventDefault();
    resetAllFilters();
  });

  // Search form
  els.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.query = els.searchInput.value.trim();
    loadGallery({ reset: true });
  });

  // Device Switcher
  els.deviceTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const nextMode = tab.dataset.device;
      if (nextMode === state.deviceMode) return;
      state.deviceMode = nextMode;
      storage.setDeviceMode(nextMode);
      syncDeviceTabs();
      loadGallery({ reset: true });
    });
  });

  // Category Chips
  els.categoryBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.cat-chip');
    if (!btn) return;
    state.category = btn.dataset.category;
    renderCategories();
    loadGallery({ reset: true });
  });

  // Color Palette
  els.colorPalette.addEventListener('click', (e) => {
    const orb = e.target.closest('.color-orb');
    if (!orb) return;
    state.color = orb.dataset.color;
    renderColorPalette();
    loadGallery({ reset: true });
  });

  // Shuffle / Surprise Me
  els.shuffleBtn.addEventListener('click', () => {
    const pool = CATEGORIES.filter((c) => c.id !== state.category);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    state.category = pick.id;
    state.query = '';
    els.searchInput.value = '';
    renderCategories();
    showToast(`Exploring "${pick.label}" vibe`);
    loadGallery({ reset: true });
  });

  // Reset filters
  els.resetFiltersBtn.addEventListener('click', resetAllFilters);

  // Load More
  els.loadMoreBtn.addEventListener('click', () => {
    state.page += 1;
    loadGallery({ reset: false });
  });

  // Hero stage cards
  els.heroDesktopCard.addEventListener('click', () => {
    state.deviceMode = 'desktop';
    openStudioByItem(state.heroDesktopItem, -1);
  });
  els.heroMobileCard.addEventListener('click', () => {
    state.deviceMode = 'mobile';
    openStudioByItem(state.heroMobileItem, -1);
  });

  // Gallery Grid delegation (Hover aura, fav toggle, quick download, open Studio)
  els.galleryGrid.addEventListener('pointerover', (e) => {
    const card = e.target.closest('.wall-card');
    if (!card) return;
    const item = state.wallpapers[Number(card.dataset.index)];
    if (item && item.avg_color) setAmbientAura(item.avg_color);
  });

  els.galleryGrid.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-action]');
    const card = e.target.closest('.wall-card');
    if (!card) return;
    const idx = Number(card.dataset.index);
    const item = state.wallpapers[idx];
    if (!item) return;

    if (actionBtn) {
      e.stopPropagation();
      const action = actionBtn.dataset.action;
      if (action === 'fav') {
        const { saved } = storage.toggleFavorite(item);
        actionBtn.classList.toggle('saved', saved);
        updateSavedCount();
        showToast(saved ? 'Saved to collection' : 'Removed from collection');
      } else if (action === 'quick-dl') {
        const preset =
          state.deviceMode === 'mobile'
            ? 'mobile'
            : state.deviceMode === 'desktop'
            ? 'desktop'
            : item.orientation === 'portrait'
            ? 'mobile'
            : 'desktop';
        downloadWallpaperPreset(item, preset);
      }
      return;
    }

    openStudioByItem(item, idx);
  });

  els.galleryGrid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const card = e.target.closest('.wall-card');
      if (!card) return;
      const idx = Number(card.dataset.index);
      if (state.wallpapers[idx]) openStudioByItem(state.wallpapers[idx], idx);
    }
  });

  // Studio Modal Controls
  els.closeStudioBtn.addEventListener('click', closeStudioModal);
  els.studioModal.addEventListener('click', (e) => {
    if (e.target === els.studioModal) closeStudioModal();
  });

  els.mockupTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.mockupMode = tab.dataset.mockup;
      els.mockupTabs.forEach((t) => t.classList.toggle('active', t === tab));
      if (state.activeItem) {
        renderDeviceMockup(els.mockupViewport, state.activeItem, state.mockupMode, state.tweaks);
      }
    });
  });

  els.prevWallBtn.addEventListener('click', () => stepStudio(-1));
  els.nextWallBtn.addEventListener('click', () => stepStudio(1));

  els.copyHexBtn.addEventListener('click', async () => {
    const hex = els.studioHexText.textContent;
    try {
      await navigator.clipboard.writeText(hex);
      showToast(`Copied ${hex} to clipboard`);
    } catch {
      showToast(`Color: ${hex}`);
    }
  });

  els.studioFavBtn.addEventListener('click', () => {
    if (!state.activeItem) return;
    const { saved } = storage.toggleFavorite(state.activeItem);
    els.studioFavBtn.classList.toggle('saved', saved);
    els.studioFavText.textContent = saved ? 'Saved' : 'Save';
    updateSavedCount();
    renderGallery();
    showToast(saved ? 'Saved to collection' : 'Removed from collection');
  });

  // Studio Tweaks Sliders
  els.dimSlider.addEventListener('input', () => {
    state.tweaks.dim = Number(els.dimSlider.value);
    els.dimValLabel.textContent = `${state.tweaks.dim}%`;
    updateMockupTweaks(els.mockupViewport, state.tweaks);
  });

  els.blurSlider.addEventListener('input', () => {
    state.tweaks.blur = Number(els.blurSlider.value);
    els.blurValLabel.textContent = `${state.tweaks.blur}px`;
    updateMockupTweaks(els.mockupViewport, state.tweaks);
  });

  els.monoToggle.addEventListener('change', () => {
    state.tweaks.mono = els.monoToggle.checked;
    updateMockupTweaks(els.mockupViewport, state.tweaks);
  });

  els.resetTweaksBtn.addEventListener('click', () => resetTweaks(true));

  // Studio Downloads
  els.downloadBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.activeItem) {
        downloadWallpaperPreset(state.activeItem, btn.dataset.preset);
      }
    });
  });

  els.downloadEditedBtn.addEventListener('click', async () => {
    if (!state.activeItem) return;
    showToast('Rendering custom studio PNG...');
    try {
      await exportEditedWallpaper(state.activeItem, state.mockupMode, state.tweaks);
      showToast('Exported custom PNG with studio tweaks!');
    } catch {
      showToast('Custom export blocked by CORS — use direct resolution buttons above.');
    }
  });

  // Saved Drawer
  els.openSavedBtn.addEventListener('click', openSavedDrawer);
  els.closeDrawerBtn.addEventListener('click', closeSavedDrawer);
  els.savedDrawer.addEventListener('click', (e) => {
    if (e.target === els.savedDrawer) closeSavedDrawer();
  });

  els.drawerFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.savedFilter = btn.dataset.savedFilter;
      els.drawerFilters.forEach((b) => b.classList.toggle('active', b === btn));
      renderSavedList();
    });
  });

  els.clearSavedBtn.addEventListener('click', () => {
    storage.clearFavorites();
    updateSavedCount();
    renderSavedList();
    renderGallery();
    showToast('Cleared saved collection');
  });

  els.savedList.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('[data-remove-id]');
    if (removeBtn) {
      e.stopPropagation();
      const targetId = removeBtn.dataset.removeId;
      const item = storage.getFavorites().find((f) => String(f.id) === String(targetId));
      if (item) storage.toggleFavorite(item);
      updateSavedCount();
      renderSavedList();
      renderGallery();
      return;
    }

    const card = e.target.closest('[data-saved-id]');
    if (card) {
      const targetId = card.dataset.savedId;
      const item = storage.getFavorites().find((f) => String(f.id) === String(targetId));
      if (item) {
        closeSavedDrawer();
        openStudioByItem(item, -1);
      }
    }
  });

  // API Modal
  els.openApiModalBtn.addEventListener('click', () => {
    els.apiFeedback.textContent = '';
    els.apiFeedback.className = 'api-feedback';
    els.apiModal.classList.remove('hidden');
  });
  els.closeApiModalBtn.addEventListener('click', () => els.apiModal.classList.add('hidden'));
  els.apiModal.addEventListener('click', (e) => {
    if (e.target === els.apiModal) els.apiModal.classList.add('hidden');
  });

  els.toggleKeyVisBtn.addEventListener('click', () => {
    const isPwd = els.apiKeyInput.type === 'password';
    els.apiKeyInput.type = isPwd ? 'text' : 'password';
    els.toggleKeyVisBtn.textContent = isPwd ? 'Hide' : 'Show';
  });

  els.apiKeyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = els.apiKeyInput.value.trim();
    if (!key) {
      els.apiFeedback.textContent = 'Please paste a Pexels API key first.';
      els.apiFeedback.className = 'api-feedback error';
      return;
    }

    els.saveApiKeyBtn.disabled = true;
    els.saveApiKeyBtn.textContent = 'Verifying...';
    els.apiFeedback.textContent = 'Connecting to Pexels API v1...';
    els.apiFeedback.className = 'api-feedback';

    try {
      await verifyApiKey(key);
      storage.setApiKey(key);
      updateApiStatusUI();
      els.apiFeedback.textContent = 'Connected! Loading live Pexels wallpapers.';
      els.apiFeedback.className = 'api-feedback success';
      setTimeout(() => {
        els.apiModal.classList.add('hidden');
        loadGallery({ reset: true });
      }, 650);
    } catch (err) {
      els.apiFeedback.textContent =
        err.message === 'INVALID_KEY'
          ? 'API key rejected by Pexels (401). Please double-check your key.'
          : 'Network error verifying key. Please try again.';
      els.apiFeedback.className = 'api-feedback error';
    } finally {
      els.saveApiKeyBtn.disabled = false;
      els.saveApiKeyBtn.textContent = 'Verify & Connect';
    }
  });

  els.useDemoModeBtn.addEventListener('click', () => {
    storage.setApiKey('');
    els.apiKeyInput.value = '';
    updateApiStatusUI();
    els.apiModal.classList.add('hidden');
    showToast('Switched to Demo Showcase mode');
    loadGallery({ reset: true });
  });

  // Global Keyboard Shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== els.searchInput && document.activeElement !== els.apiKeyInput) {
      e.preventDefault();
      els.searchInput.focus();
      els.searchInput.select();
      return;
    }

    if (e.key === 'Escape') {
      if (!els.studioModal.classList.contains('hidden')) closeStudioModal();
      else if (!els.savedDrawer.classList.contains('hidden')) closeSavedDrawer();
      else if (!els.apiModal.classList.contains('hidden')) els.apiModal.classList.add('hidden');
      return;
    }

    if (!els.studioModal.classList.contains('hidden')) {
      if (e.key === 'ArrowLeft') stepStudio(-1);
      if (e.key === 'ArrowRight') stepStudio(1);
    }
  });
}

function stepStudio(delta) {
  if (state.activeIndex < 0 || !state.wallpapers.length) return;
  const nextIdx = (state.activeIndex + delta + state.wallpapers.length) % state.wallpapers.length;
  openStudioByItem(state.wallpapers[nextIdx], nextIdx);
}

function resetAllFilters() {
  state.category = 'curated';
  state.color = 'all';
  state.query = '';
  state.deviceMode = 'all';
  els.searchInput.value = '';
  storage.setDeviceMode('all');
  renderCategories();
  renderColorPalette();
  syncDeviceTabs();
  loadGallery({ reset: true });
}

function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  els.toastStack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2600);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

init();
