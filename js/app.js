/* =========================================================================
 * TAMAKI LABS PORTAL — 画面ロジック
 * ========================================================================= */

/* --- Genspark 招待リンク ---------------------------------------------------
 * 招待URLが決まったらこの 1 行に URL を入れるだけで、招待バナー（section ごと）
 * と招待ボタンが復活します。空文字のあいだはバナーを表示しません。
 *   例: const REFERRAL_URL = "https://www.genspark.ai/invite/xxxx";
 * ------------------------------------------------------------------------- */
const REFERRAL_URL = "https://www.genspark.ai/bf-invite/cG40h6SJYQI1I3pC";

/* Genspark 公式トップ（フッターの固定リンク。招待URLとは無関係に常に表示） */
const OFFICIAL_URL = "https://www.genspark.ai/";

/* --- 設定 ----------------------------------------------------------------- */
// タグフィルタに常時表示するカテゴリ（順序もデザインどおり）。データ側に新しい
// カテゴリを追加した場合は、この後ろに自動で追加されます。
const BASE_CATEGORIES = ['便利ツール', 'ライフスタイル', 'アウトドア', '農業・地域', '生産性'];

/* --- 状態 ----------------------------------------------------------------- */
let currentCategory = 'all';
let searchQuery = '';

const $ = (id) => document.getElementById(id);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

const apps = () => (Array.isArray(window.APPS) ? window.APPS : []);

// 起動リンクを出してよいアプリか（status: 'live' かつ http(s) の URL を持つ）
const isLaunchable = (app) =>
  app.status === 'live' && typeof app.url === 'string' && /^https?:\/\//i.test(app.url);

/* --- カテゴリ（タグフィルタ） --------------------------------------------- */
function renderCategoryTags() {
  const fromData = apps().map((app) => app.category).filter(Boolean);
  const categories = Array.from(new Set([...BASE_CATEGORIES, ...fromData]));
  const tagContainer = $('tagContainer');
  tagContainer.innerHTML = '';

  const chips = [{ value: 'all', label: '✨ すべて' }, ...categories.map((c) => ({ value: c, label: c }))];

  chips.forEach((chip) => {
    const isActive = currentCategory === chip.value;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `px-3.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 border ${
      isActive
        ? 'bg-primaryCyan/20 text-primaryCyan border-primaryCyan shadow-glow-cyan'
        : 'bg-slate-800/60 text-gray-400 border-slate-700 hover:text-white hover:border-slate-500'
    }`;
    btn.textContent = chip.label;
    btn.setAttribute('aria-pressed', String(isActive));
    btn.dataset.category = chip.value;
    btn.onclick = () => {
      currentCategory = chip.value;
      renderCategoryTags();
      renderGrid();
    };
    tagContainer.appendChild(btn);
  });
}

/* --- カード --------------------------------------------------------------- */
function cardActionHtml(app) {
  if (isLaunchable(app)) {
    return `<a href="${esc(app.url)}" data-launch target="_blank" rel="noopener noreferrer"
               class="tap-area inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-primaryCyan to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 text-xs font-bold transition shadow-glow-cyan">
                <span>起動</span>
                <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
              </a>`;
  }
  return `<span data-soon role="status" aria-label="準備中"
                 class="badge-soon inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold">
            <span>準備中</span>
            <i class="fa-solid fa-hourglass-half text-[10px]"></i>
          </span>`;
}

function cardHtml(app) {
  const tagsHtml = (app.tags || []).map((t) => (
    `<span class="text-[10px] px-2 py-0.5 rounded-md bg-slate-800/80 text-gray-400 border border-slate-700/50">#${esc(t)}</span>`
  )).join(' ');

  return `
    <div class="glass-card rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 group cursor-pointer hover:-translate-y-1" data-app-id="${esc(app.id)}">
      <div>
        <div class="flex items-start justify-between gap-3 mb-3">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 shrink-0 rounded-xl bg-slate-800/90 border border-slate-700/80 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
              ${esc(app.icon)}
            </div>
            <div class="min-w-0">
              <span class="text-[10px] font-bold text-primaryCyan uppercase tracking-wider">${esc(app.category)}</span>
              <h3 class="font-bold text-white text-base leading-snug group-hover:text-primaryCyan transition-colors">${esc(app.title)}</h3>
            </div>
          </div>
        </div>

        <p class="text-gray-300 text-xs line-clamp-3 leading-relaxed mb-4">
          ${esc(app.description)}
        </p>
      </div>

      <div>
        <div class="flex flex-wrap gap-1 mb-4">
          ${tagsHtml}
        </div>

        <div class="pt-3 border-t border-slate-800/80 flex items-center justify-between">
          <button type="button" data-detail="${esc(app.id)}" class="tap-area text-xs text-gray-400 hover:text-white transition flex items-center gap-1">
            <i class="fa-solid fa-circle-info"></i> 詳細
          </button>

          ${cardActionHtml(app)}
        </div>
      </div>
    </div>`;
}

function filterApps() {
  const q = searchQuery.toLowerCase().trim();
  return apps().filter((app) => {
    const matchesSearch = !q
      || String(app.title).toLowerCase().includes(q)
      || String(app.description).toLowerCase().includes(q)
      || String(app.category).toLowerCase().includes(q)
      || (app.tags || []).some((t) => String(t).toLowerCase().includes(q));

    const matchesCat = currentCategory === 'all' || app.category === currentCategory;

    return matchesSearch && matchesCat;
  });
}

function renderGrid() {
  const appGrid = $('appGrid');
  const emptyState = $('emptyState');
  const appCount = $('appCount');

  const filtered = filterApps();
  appCount.textContent = String(filtered.length);

  if (filtered.length === 0) {
    appGrid.innerHTML = '';
    appGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  appGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');
  appGrid.innerHTML = filtered.map(cardHtml).join('');
}

/* --- 詳細モーダル --------------------------------------------------------- */
function openDetailModal(appId) {
  const app = apps().find((a) => a.id === appId);
  if (!app) return;

  $('modalIcon').textContent = app.icon || '📱';
  $('modalCategory').textContent = app.category || '';
  $('modalTitle').textContent = app.title || '';
  $('modalDescription').textContent = app.description || '';

  $('modalTags').innerHTML = (app.tags || []).map((t) => (
    `<span class="text-xs px-2.5 py-1 rounded-lg bg-slate-800 text-gray-300 border border-slate-700">#${esc(t)}</span>`
  )).join('');

  applyLaunchButtonState($('modalLaunchBtn'), app);

  const modal = $('appModal');
  const content = $('modalContent');

  modal.classList.remove('hidden');
  renderScreenshots(app);
  setTimeout(() => {
    content.classList.remove('scale-95', 'opacity-0');
    content.classList.add('scale-100', 'opacity-100');
  }, 10);
}

// 起動ボタン: live は新規タブ遷移、soon は無効（押しても遷移しない）
function applyLaunchButtonState(btn, app) {
  const launchable = isLaunchable(app);

  if (launchable) {
    btn.classList.remove('is-disabled', 'pointer-events-none');
    btn.href = app.url;
    btn.target = '_blank';
    btn.rel = 'noopener noreferrer';
    btn.removeAttribute('aria-disabled');
    btn.removeAttribute('tabindex');
    btn.innerHTML = '🚀 アプリを起動する';
    return;
  }

  btn.removeAttribute('href');
  btn.removeAttribute('target');
  btn.classList.add('is-disabled', 'pointer-events-none');
  btn.setAttribute('aria-disabled', 'true');
  btn.setAttribute('tabindex', '-1');
  btn.innerHTML = '🚧 準備中（公開予定）';
}

/* --- スクリーンショット カルーセル ---------------------------------------- */
// screenshots: [{ src, alt }] をそのまま並べる。空配列ならカルーセルごと隠す。
function shotList(app) {
  return Array.isArray(app.screenshots) ? app.screenshots.filter((shot) => shot && shot.src) : [];
}

function shotStep(track) {
  const first = track.firstElementChild;
  if (!first) return 0;
  const gap = parseFloat(getComputedStyle(track).columnGap || '0') || 0;
  return first.getBoundingClientRect().width + gap;
}

function updateShotIndicator() {
  const track = $('modalShotsTrack');
  const dots = $('modalShotsDots');
  if (!track.firstElementChild) return;

  const step = shotStep(track) || 1;
  const index = Math.min(
    dots.children.length - 1,
    Math.max(0, Math.round(track.scrollLeft / step)),
  );

  Array.from(dots.children).forEach((dot, i) => {
    dot.classList.toggle('is-active', i === index);
  });

  const maxScroll = track.scrollWidth - track.clientWidth;
  $('modalShotsPrev').disabled = track.scrollLeft <= 2;
  $('modalShotsNext').disabled = maxScroll <= 2 || track.scrollLeft >= maxScroll - 2;
}

let currentShotList = [];

function renderScreenshots(app) {
  const wrap = $('modalShots');
  const track = $('modalShotsTrack');
  const dots = $('modalShotsDots');
  const shots = shotList(app);
  currentShotList = shots;

  track.innerHTML = '';
  dots.innerHTML = '';

  if (!shots.length) {
    wrap.classList.add('hidden');
    return;
  }

  wrap.classList.remove('hidden');
  track.innerHTML = shots.map((shot, index) => `
    <figure class="shot" data-shot-index="${index}">
      <img src="${esc(shot.src)}" alt="${esc(shot.alt || '')}" width="120" height="260" loading="lazy" decoding="async">
    </figure>`).join('');

  dots.innerHTML = shots.map(() => '<span class="shot-dot"></span>').join('');
  track.scrollLeft = 0;
  updateShotIndicator();
}

/* --- スクリーンショット ライトボックス（拡大表示） ------------------------ */
let lightboxIndex = 0;
let lightboxLastFocus = null;
let shotPointerStart = null;

function showLightbox(index) {
  const shots = currentShotList;
  if (!shots.length) return;

  lightboxIndex = Math.max(0, Math.min(shots.length - 1, index));
  const shot = shots[lightboxIndex];
  const img = $('lightboxImg');

  img.src = shot.src;
  img.alt = shot.alt || '';

  $('lightboxCounter').textContent = `${lightboxIndex + 1} / ${shots.length}`;
  $('lightboxCounter').hidden = shots.length < 2;
  $('lightboxPrev').hidden = shots.length < 2 || lightboxIndex === 0;
  $('lightboxNext').hidden = shots.length < 2 || lightboxIndex === shots.length - 1;
}

function openLightbox(index) {
  const shots = currentShotList;
  if (!shots.length) return;

  lightboxLastFocus = document.activeElement;
  showLightbox(index);
  $('shotLightbox').classList.remove('hidden');
  document.body.classList.add('is-locked');
  $('lightboxClose').focus({ preventScroll: true });
}

function closeLightbox() {
  const box = $('shotLightbox');
  if (box.classList.contains('hidden')) return;

  box.classList.add('hidden');
  document.body.classList.remove('is-locked');
  $('lightboxImg').removeAttribute('src');

  if (lightboxLastFocus && typeof lightboxLastFocus.focus === 'function') {
    lightboxLastFocus.focus({ preventScroll: true });
  }
}

function closeModal() {
  const modal = $('appModal');
  const content = $('modalContent');

  content.classList.remove('scale-100', 'opacity-100');
  content.classList.add('scale-95', 'opacity-0');
  setTimeout(() => {
    modal.classList.add('hidden');
  }, 200);
}

/* --- QR モーダル ---------------------------------------------------------- */
// QR はクライアント側（同梱の qrcode-generator）で生成する。外部の QR 生成
// API へ URL を送らない。URL は毎回 location.href から取り直すため、独自
// ドメインに移しても自動で追従する。
let qrRenderedFor = null;

function renderQr(url) {
  const target = $('qrTarget');
  if (qrRenderedFor === url && target.firstElementChild) return;

  // typeNumber 0 = 内容に応じて自動、誤り訂正レベル M
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();

  // scalable: 表示サイズは CSS（#qrBox）に合わせて拡大、margin = 4 モジュールの余白
  target.innerHTML = qr.createSvgTag({
    margin: 4,
    scalable: true,
    alt: 'このページのURLのQRコード',
  });
  qrRenderedFor = url;
}

let qrLastFocus = null;

function openQrModal() {
  const url = location.href;
  renderQr(url);
  $('qrUrl').textContent = url;

  const modal = $('qrModal');
  const content = $('qrModalContent');

  qrLastFocus = document.activeElement;
  modal.classList.remove('hidden');
  document.body.classList.add('is-locked');
  setTimeout(() => {
    content.classList.remove('scale-95', 'opacity-0');
    content.classList.add('scale-100', 'opacity-100');
  }, 10);
  $('qrCloseBtn').focus({ preventScroll: true });
}

function closeQrModal() {
  const modal = $('qrModal');
  const content = $('qrModalContent');
  if (modal.classList.contains('hidden')) return;

  content.classList.remove('scale-100', 'opacity-100');
  content.classList.add('scale-95', 'opacity-0');
  document.body.classList.remove('is-locked');
  setTimeout(() => {
    modal.classList.add('hidden');
  }, 200);

  if (qrLastFocus && typeof qrLastFocus.focus === 'function') {
    qrLastFocus.focus({ preventScroll: true });
  }
}

/* --- 初期化 --------------------------------------------------------------- */
// 招待URLが空ならバナー（section ごと）を出さない。URLが入れば元どおり表示する。
function applyReferral(url = REFERRAL_URL) {
  const banner = $('referralBanner');
  const cta = banner.querySelector('[data-referral-link]');
  const trimmed = String(url || '').trim();
  const enabled = /^https?:\/\//i.test(trimmed);

  if (!enabled) {
    // HTML でも hidden にしてある（JS が失敗しても表示されない）
    banner.hidden = true;
    banner.classList.add('hidden');
    if (cta) cta.setAttribute('href', '#');
    return;
  }

  banner.hidden = false;
  banner.classList.remove('hidden');
  if (cta) cta.href = trimmed;
}

// フッターの「Genspark 公式」は招待URLとは切り離し、常に公式トップを指す
function applyOfficialLink() {
  document.querySelectorAll('[data-official-link]').forEach((a) => {
    a.href = OFFICIAL_URL;
  });
}

function init() {
  applyReferral();
  applyOfficialLink();

  const searchInput = $('searchInput');
  const clearSearchBtn = $('clearSearchBtn');

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    clearSearchBtn.classList.toggle('hidden', !searchQuery);
    renderGrid();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.classList.add('hidden');
    renderGrid();
    searchInput.focus();
  });

  $('resetFilterBtn').addEventListener('click', () => {
    currentCategory = 'all';
    searchQuery = '';
    searchInput.value = '';
    clearSearchBtn.classList.add('hidden');
    renderCategoryTags();
    renderGrid();
  });

  // カードのクリック（起動リンクはそのまま遷移させる）
  $('appGrid').addEventListener('click', (e) => {
    // 起動リンクと「準備中」バッジはカードの詳細を開かない（準備中は何も起きない）
    if (e.target.closest('a[data-launch]') || e.target.closest('[data-soon]')) return;
    const target = e.target.closest('[data-app-id]');
    if (target) openDetailModal(target.dataset.appId);
  });

  // カルーセル: スクロールでドット更新、PC は矢印でも動かせる
  const shotsTrack = $('modalShotsTrack');
  shotsTrack.addEventListener('scroll', () => {
    window.requestAnimationFrame(updateShotIndicator);
  }, { passive: true });
  $('modalShotsPrev').addEventListener('click', () => {
    shotsTrack.scrollBy({ left: -shotStep(shotsTrack), behavior: 'smooth' });
  });
  $('modalShotsNext').addEventListener('click', () => {
    shotsTrack.scrollBy({ left: shotStep(shotsTrack), behavior: 'smooth' });
  });

  // カルーセルの画像を軽くタップしたときだけ拡大（横スクロールのドラッグは無視）
  shotsTrack.addEventListener('pointerdown', (e) => {
    shotPointerStart = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  shotsTrack.addEventListener('click', (e) => {
    const figure = e.target.closest('.shot');
    if (!figure) return;
    const start = shotPointerStart;
    shotPointerStart = null;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) return; // スクロール操作
    openLightbox(Number(figure.dataset.shotIndex));
  });

  // ライトボックス: ✕ / 背景タップ / Esc / スワイプ・矢印で前後送り
  $('lightboxClose').addEventListener('click', closeLightbox);
  $('lightboxBackdrop').addEventListener('click', closeLightbox);
  $('lightboxPrev').addEventListener('click', () => showLightbox(lightboxIndex - 1));
  $('lightboxNext').addEventListener('click', () => showLightbox(lightboxIndex + 1));

  let lightboxTouch = null;
  const lightbox = $('shotLightbox');
  lightbox.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    lightboxTouch = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  lightbox.addEventListener('touchend', (e) => {
    if (!lightboxTouch) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - lightboxTouch.x;
    const dy = t.clientY - lightboxTouch.y;
    lightboxTouch = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      showLightbox(lightboxIndex + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  $('closeModalBtn').addEventListener('click', closeModal);
  $('modalCloseActionBtn').addEventListener('click', closeModal);
  $('appModal').addEventListener('click', (e) => {
    if (e.target === $('appModal')) closeModal();
  });

  // QR モーダル: ✕ / 背景タップ / Esc で閉じる
  $('qrShareBtn').addEventListener('click', openQrModal);
  $('qrCloseBtn').addEventListener('click', closeQrModal);
  $('qrCloseActionBtn').addEventListener('click', closeQrModal);
  $('qrModal').addEventListener('click', (e) => {
    if (e.target === $('qrModal')) closeQrModal();
  });
  document.addEventListener('keydown', (e) => {
    // ライトボックスが開いているときは Esc / 矢印キーをそちらが使う
    if (!$('shotLightbox').classList.contains('hidden')) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showLightbox(lightboxIndex - 1);
      else if (e.key === 'ArrowRight') showLightbox(lightboxIndex + 1);
      return;
    }
    if (e.key === 'Escape' && !$('qrModal').classList.contains('hidden')) closeQrModal();
  });

  renderCategoryTags();
  renderGrid();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
