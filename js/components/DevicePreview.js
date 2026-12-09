/**
 * Interactive Device Mockup Renderer & Canvas Export Engine
 * Renders Mobile Lockscreen, Mobile Homescreen, Desktop Monitor, and Raw views.
 */

const APP_COLORS = [
  'linear-gradient(135deg, #38bdf8, #3b82f6)',
  'linear-gradient(135deg, #f472b6, #ec4899)',
  'linear-gradient(135deg, #34d399, #10b981)',
  'linear-gradient(135deg, #a78bfa, #7c3aed)',
  'linear-gradient(135deg, #fbbf24, #f97316)',
  'linear-gradient(135deg, #60a5fa, #6366f1)',
  'linear-gradient(135deg, #f87171, #ef4444)',
  'linear-gradient(135deg, #2dd4bf, #0d9488)',
];

const APP_NAMES = [
  'Photos', 'Camera', 'Music', 'Notes',
  'Maps', 'Weather', 'Studio', 'Settings',
];

function getFormattedClock() {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const date = now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  return { time, date };
}

function getImageUrlForMockup(wallpaper, mode) {
  if (mode === 'desktop') {
    return wallpaper.src.landscape || wallpaper.src.large2x || wallpaper.src.original;
  }
  if (mode === 'raw') {
    return wallpaper.src.large2x || wallpaper.src.large || wallpaper.src.original;
  }
  return wallpaper.src.portrait || wallpaper.src.large2x || wallpaper.src.original;
}

export function renderDeviceMockup(container, wallpaper, mode, tweaks) {
  const { time, date } = getFormattedClock();
  const imgUrl = getImageUrlForMockup(wallpaper, mode);
  const filterStr = `blur(${tweaks.blur}px) ${tweaks.mono ? 'grayscale(100%) contrast(1.08)' : ''}`.trim();
  const dimOpacity = (tweaks.dim / 100).toFixed(2);

  if (mode === 'mobile-lock') {
    container.innerHTML = `
      <div class="phone-frame">
        <div class="phone-screen">
          <div class="phone-wallpaper-layer" data-wp-layer style="background-image: url('${imgUrl}'); filter: ${filterStr};"></div>
          <div class="phone-dim-layer" data-dim-layer style="opacity: ${dimOpacity};"></div>
          <div class="dynamic-island"></div>
          <div class="phone-lock-ui">
            <div class="lock-date">${date}</div>
            <div class="lock-time">${time}</div>
            <div class="lock-notif">
              <span class="lock-notif-app">CHROMASCAPE STUDIO</span>
              <span class="lock-notif-msg">Previewing ${escapeHtml(wallpaper.title)}</span>
            </div>
            <div class="lock-bottom-actions">
              <span class="lock-circle" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M9 2h6l1 7H8l1-7Z"/><path d="M10 9v13h4V9"/>
                </svg>
              </span>
              <span class="lock-circle" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
              </span>
            </div>
            <div class="home-bar"></div>
          </div>
        </div>
      </div>
    `;
    return;
  }

  if (mode === 'mobile-home') {
    const appGridHtml = APP_NAMES.map(
      (name, idx) => `
      <div class="mock-app">
        <div class="mock-app-tile" style="background: ${APP_COLORS[idx % APP_COLORS.length]};"></div>
        <span class="mock-app-label">${name}</span>
      </div>`
    ).join('');

    const dockHtml = APP_COLORS.slice(0, 4)
      .map(
        (bg) => `<div class="mock-app-tile" style="background: ${bg}; width: 42px; height: 42px;"></div>`
      )
      .join('');

    container.innerHTML = `
      <div class="phone-frame">
        <div class="phone-screen">
          <div class="phone-wallpaper-layer" data-wp-layer style="background-image: url('${imgUrl}'); filter: ${filterStr};"></div>
          <div class="phone-dim-layer" data-dim-layer style="opacity: ${dimOpacity};"></div>
          <div class="dynamic-island"></div>
          <div class="phone-home-ui">
            <div class="home-widget">
              <div>
                <div class="home-widget-temp">21&deg;</div>
                <div style="font-size: 0.66rem; opacity: 0.85;">Clear Sky</div>
              </div>
              <div class="home-widget-meta">
                <div>${time}</div>
                <div>${date}</div>
              </div>
            </div>
            <div class="home-icons-grid">${appGridHtml}</div>
            <div class="home-dock">${dockHtml}</div>
          </div>
        </div>
      </div>
    `;
    return;
  }

  if (mode === 'desktop') {
    const dockDots = APP_COLORS.slice(0, 6)
      .map((bg) => `<span class="dock-dot" style="background: ${bg};"></span>`)
      .join('');

    container.innerHTML = `
      <div class="desktop-mockup-wrap">
        <div class="monitor-bezel">
          <div class="monitor-screen">
            <div class="phone-wallpaper-layer" data-wp-layer style="background-image: url('${imgUrl}'); filter: ${filterStr};"></div>
            <div class="phone-dim-layer" data-dim-layer style="opacity: ${dimOpacity};"></div>
            <div class="monitor-menubar">
              <div class="monitor-menubar-left">
                <span>&#9670;</span>
                <span>Finder</span>
                <span>Studio</span>
                <span>Window</span>
              </div>
              <div>${date} &nbsp; ${time}</div>
            </div>
            <div class="monitor-dock">${dockDots}</div>
          </div>
        </div>
        <div class="monitor-stand-neck"></div>
        <div class="monitor-stand-base"></div>
      </div>
    `;
    return;
  }

  // Raw Canvas
  container.innerHTML = `
    <div class="raw-canvas-wrap" style="position: relative;">
      <img
        data-wp-img
        src="${imgUrl}"
        alt="${escapeHtml(wallpaper.title)}"
        style="filter: ${filterStr};"
      />
      <div
        data-dim-layer
        style="position: absolute; inset: 0; pointer-events: none; background: #000; opacity: ${dimOpacity}; border-radius: 14px;"
      ></div>
    </div>
  `;
}

export function updateMockupTweaks(container, tweaks) {
  const filterStr = `blur(${tweaks.blur}px) ${tweaks.mono ? 'grayscale(100%) contrast(1.08)' : ''}`.trim();
  const dimOpacity = (tweaks.dim / 100).toFixed(2);

  const wpLayer = container.querySelector('[data-wp-layer]');
  if (wpLayer) wpLayer.style.filter = filterStr;

  const wpImg = container.querySelector('[data-wp-img]');
  if (wpImg) wpImg.style.filter = filterStr;

  const dimLayer = container.querySelector('[data-dim-layer]');
  if (dimLayer) dimLayer.style.opacity = dimOpacity;
}

/**
 * Renders the wallpaper with current Studio Tweaks onto an offscreen canvas
 * and triggers a PNG download sized for either Mobile or Desktop.
 */
export async function exportEditedWallpaper(wallpaper, mockupMode, tweaks) {
  const isDesktopTarget = mockupMode === 'desktop';
  const targetW = isDesktopTarget ? 2560 : 1290;
  const targetH = isDesktopTarget ? 1440 : 2796;
  const srcUrl = isDesktopTarget
    ? `${(wallpaper.src.original || '').split('?')[0]}?auto=compress&cs=tinysrgb&fit=crop&w=${targetW}&h=${targetH}`
    : `${(wallpaper.src.original || '').split('?')[0]}?auto=compress&cs=tinysrgb&fit=crop&w=${targetW}&h=${targetH}`;

  const img = new Image();
  img.crossOrigin = 'anonymous';

  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = srcUrl || wallpaper.src.large2x;
  });

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');

  // Scale blur proportionally from preview width (~320px/620px) to export width
  const scaledBlur = Math.round(tweaks.blur * (isDesktopTarget ? 3.5 : 4.2));
  ctx.filter = `blur(${scaledBlur}px) ${tweaks.mono ? 'grayscale(100%) contrast(1.08)' : ''}`.trim();

  // Cover draw
  const scale = Math.max(targetW / img.width, targetH / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const offsetX = (targetW - drawW) / 2;
  const offsetY = (targetH - drawH) / 2;

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

  // Apply lockscreen dim overlay
  if (tweaks.dim > 0) {
    ctx.filter = 'none';
    ctx.fillStyle = `rgba(0, 0, 0, ${tweaks.dim / 100})`;
    ctx.fillRect(0, 0, targetW, targetH);
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Canvas export failed');

  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const suffix = isDesktopTarget ? 'desktop-edited' : 'mobile-edited';
  a.href = blobUrl;
  a.download = `chromascape-${wallpaper.id}-${suffix}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
