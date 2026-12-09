import { CATEGORIES, CURATED_SHOWCASE } from '../data/curatedFallback.js';
import { storage } from './storage.js';

const PEXELS_BASE = 'https://api.pexels.com/v1';

let serverProxyAvailable = false;
let lastRateLimit = null;

export async function detectServerProxy() {
  try {
    const res = await fetch('/api/status', { method: 'GET' });
    if (!res.ok) return false;
    const data = await res.json();
    serverProxyAvailable = Boolean(data && data.hasServerKey);
    return serverProxyAvailable;
  } catch {
    serverProxyAvailable = false;
    return false;
  }
}

export function isLiveMode() {
  return Boolean(storage.getApiKey()) || serverProxyAvailable;
}

export function getLastRateLimit() {
  return lastRateLimit;
}

function normalizePhoto(photo) {
  const baseUrl = (photo.src?.original || '').split('?')[0];
  const isPortrait = photo.height > photo.width;
  return {
    id: photo.id,
    title: photo.alt && photo.alt.trim() ? photo.alt.trim() : `Pexels Composition #${photo.id}`,
    photographer: photo.photographer || 'Pexels Creator',
    photographer_url: photo.photographer_url || photo.url || 'https://www.pexels.com',
    url: photo.url || `https://www.pexels.com/photo/${photo.id}/`,
    avg_color: photo.avg_color || '#1e293b',
    orientation: isPortrait ? 'portrait' : 'landscape',
    width: photo.width || 1920,
    height: photo.height || 1080,
    src: {
      ...photo.src,
      mobilePro: baseUrl
        ? `${baseUrl}?auto=compress&cs=tinysrgb&fit=crop&w=1290&h=2796`
        : photo.src?.portrait || photo.src?.large2x,
      desktop4k: baseUrl
        ? `${baseUrl}?auto=compress&cs=tinysrgb&fit=crop&w=3840&h=2160`
        : photo.src?.landscape || photo.src?.original,
      ultrawide: baseUrl
        ? `${baseUrl}?auto=compress&cs=tinysrgb&fit=crop&w=3440&h=1440`
        : photo.src?.landscape || photo.src?.original,
    },
    isFallback: false,
  };
}

async function requestPexels(pathWithQuery, overrideKey = '') {
  const key = overrideKey || storage.getApiKey();
  let url;
  const headers = {};

  if (key) {
    url = `${PEXELS_BASE}${pathWithQuery}`;
    headers.Authorization = key;
  } else if (serverProxyAvailable) {
    url = `/api/pexels${pathWithQuery}`;
  } else {
    throw new Error('NO_API_KEY');
  }

  const res = await fetch(url, { headers });
  const remaining = res.headers.get('X-Ratelimit-Remaining');
  const limit = res.headers.get('X-Ratelimit-Limit');
  if (remaining !== null) {
    lastRateLimit = { remaining, limit };
  }

  if (res.status === 401 || res.status === 403) {
    throw new Error('INVALID_KEY');
  }
  if (res.status === 429) {
    throw new Error('RATE_LIMIT');
  }
  if (!res.ok) {
    throw new Error(`HTTP_${res.status}`);
  }
  return res.json();
}

export async function verifyApiKey(key) {
  const data = await requestPexels('/curated?per_page=1&page=1', key.trim());
  return {
    ok: true,
    sampleCount: data?.photos?.length ?? 0,
    rateLimit: lastRateLimit,
  };
}

export async function fetchWallpapers({
  query = '',
  category = 'curated',
  color = 'all',
  deviceMode = 'all',
  page = 1,
  perPage = 24,
}) {
  // If user has no API key and no server proxy, use rich curated showcase dataset
  if (!isLiveMode()) {
    return filterShowcase({ query, category, color, deviceMode, page, perPage });
  }

  const catObj = CATEGORIES.find((c) => c.id === category);
  const categoryQuery = catObj ? catObj.query : '';
  const combinedQuery = [query.trim(), categoryQuery].filter(Boolean).join(' ').trim();

  const orientation =
    deviceMode === 'mobile' ? 'portrait' : deviceMode === 'desktop' ? 'landscape' : '';

  // /v1/curated does not support orientation or color filters, so route to /v1/search whenever filtered
  const needsSearch = Boolean(combinedQuery || orientation || (color && color !== 'all'));

  let endpoint;
  if (needsSearch) {
    const params = new URLSearchParams({
      query: combinedQuery || 'wallpaper aesthetic',
      page: String(page),
      per_page: String(perPage),
    });
    if (orientation) params.set('orientation', orientation);
    if (color && color !== 'all') params.set('color', color);
    endpoint = `/search?${params.toString()}`;
  } else {
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
    });
    endpoint = `/curated?${params.toString()}`;
  }

  const data = await requestPexels(endpoint);
  const items = (data.photos || []).map(normalizePhoto);

  return {
    items,
    totalResults: data.total_results || items.length,
    hasMore: Boolean(data.next_page),
    source: 'live',
  };
}

function filterShowcase({ query, category, color, deviceMode, page, perPage }) {
  const q = query.trim().toLowerCase();

  let filtered = CURATED_SHOWCASE.filter((item) => {
    if (deviceMode === 'mobile' && item.orientation !== 'portrait') return false;
    if (deviceMode === 'desktop' && item.orientation !== 'landscape') return false;
    if (category && category !== 'curated' && !item.categories.includes(category)) return false;
    if (color && color !== 'all' && !item.colors.includes(color)) return false;
    if (q) {
      const hay = `${item.title} ${item.photographer} ${item.categories.join(' ')} ${item.colors.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const start = (page - 1) * perPage;
  const slice = filtered.slice(start, start + perPage);

  return {
    items: slice,
    totalResults: filtered.length,
    hasMore: start + perPage < filtered.length,
    source: 'demo',
  };
}
