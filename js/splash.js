/* =========================================================================
 * TAMAKI LABS PORTAL — 起動スプラッシュ（vanilla JS / 2.4s）
 * 仕様: design_handoff_webportal_splash/README.md（1080×1920 / 2.4s）
 * ・index.html の #splash（オーバーレイ）を駆動するだけ。既存UIには触れない
 * ・?splash=0 でスキップ / ?splash=1 で強制再生 / ?splasht=1.5 でその時刻に静止（検証用）
 * ========================================================================= */
(function () {
  var el = document.getElementById('splash');
  if (!el) return;

  var KEY = 'tamakiLabs.splashShown';
  var qs = new URLSearchParams(location.search);
  var flag = qs.get('splash');            // '0' = skip, '1' = force
  var freeze = qs.get('splasht') || (window.SPLASH_FREEZE != null ? String(window.SPLASH_FREEZE) : null); // 検証用: 秒数固定

  function remove() {
    el.hidden = true;
    document.body.classList.remove('is-locked');
  }

  // ---- 再生するか判定 ---------------------------------------------------
  if (flag === '0') { remove(); return; }
  var shown = false;
  try { shown = sessionStorage.getItem(KEY) === '1'; } catch (e) { shown = false; }
  if (shown && flag !== '1' && freeze === null) { remove(); return; }

  // ---- 定数（README §2/§3） ---------------------------------------------
  var W = 1080, H = 1920;
  var COL = {
    bg: '#0b0f19', cyan: '#38bdf8', purple: '#a855f7', muted: '#9ca3af', green: '#34d399'
  };
  var FONT = '"Inter","Noto Sans JP","Hiragino Sans",sans-serif';
  var FONT_JP = '"Noto Sans JP","Hiragino Sans","Inter",sans-serif';
  var FONT_EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  var APPS = (Array.isArray(window.APPS) ? window.APPS : []).map(function (a) { return a.icon || '📱'; });
  if (!APPS.length) APPS = ['🚗', '🌊', '🍺', '🥚', '🔥'];

  var MAXTILE = 5;                                  // 6個以上は最大5個に絞る（README §2で許容）
  var ICONS = APPS.slice(0, MAXTILE);
  var N = ICONS.length;

  var TILE = 150, GAP = 26, ROW_Y = 1210;
  var ROW_W = N * TILE + (N - 1) * GAP;
  var ROW_X = (W - ROW_W) / 2;
  var TRACE_A = 0.62, TRACE_B = 1.00;
  var OUT_A = 2.05, OUT_B = 2.4;

  // ---- イージング -------------------------------------------------------
  function seg(t, a, b) { var x = (t - a) / (b - a); return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function easeInCubic(x) { return x * x * x; }
  function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeInOutSine(x) { return -(Math.cos(Math.PI * x) - 1) / 2; }
  function easeOutBack(x) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function bump(t, c, w) { return Math.max(0, 1 - Math.abs(t - c) / w); }

  // ---- DOM 構築 ---------------------------------------------------------
  var stage = document.getElementById('splashStage');
  var bg = document.getElementById('splashBg');
  var inner = document.getElementById('splashInner');
  inner.innerHTML = '';

  function div(styles) {
    var d = document.createElement('div');
    d.style.position = 'absolute';
    for (var k in styles) d.style[k] = styles[k];
    return d;
  }

  // 背景（body と同じ radial-gradient 3枚）
  var bgLayer = div({ inset: '0', opacity: '0' });
  bg.appendChild(bgLayer);

  // 回路の線 + 光の粒
  var traceWrap = div({ inset: '0', pointerEvents: 'none', opacity: '0' });
  var traceLine = div({
    left: (ROW_X - 60) + 'px', top: (ROW_Y + TILE / 2 - 1.5) + 'px', height: '3px', width: '0px', borderRadius: '2px'
  });
  var traceHead = div({
    left: '0px', top: '0px', width: '80px', height: '80px', borderRadius: '50%', opacity: '0',
    background: 'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(56,189,248,0.6) 22%, rgba(56,189,248,0) 70%)'
  });
  traceWrap.id = 'splashTrace';
  traceWrap.appendChild(traceLine);
  traceWrap.appendChild(traceHead);
  inner.appendChild(traceWrap);

  // タイル
  var tiles = [];
  for (var i = 0; i < N; i++) {
    var tile = div({
      left: (ROW_X + i * (TILE + GAP)) + 'px', top: ROW_Y + 'px', width: TILE + 'px', height: TILE + 'px',
      borderRadius: '38px', background: 'rgba(22,30,49,0.78)',
      border: '2px solid rgba(56,189,248,0.2)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: '0'
    });
    var icon = div({
      width: '104px', height: '104px', borderRadius: '28px',
      background: 'linear-gradient(135deg, rgba(56,189,248,0.2), rgba(168,85,247,0.2))',
      border: '2px solid rgba(51,65,85,0.9)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: '62px', lineHeight: '1', fontFamily: FONT_EMOJI, color: '#f3f4f6'
    });
    icon.textContent = ICONS[i];
    tile.appendChild(icon);
    inner.appendChild(tile);
    tiles.push(tile);
  }

  // バッジ
  var badgeWrap = div({ left: '0', right: '0', top: '640px', display: 'flex', justifyContent: 'center', opacity: '0' });
  var badge = div({
    display: 'inline-flex', alignItems: 'center', gap: '16px', padding: '16px 34px', borderRadius: '999px',
    background: 'rgba(56,189,248,0.10)', border: '2px solid rgba(56,189,248,0.4)',
    color: COL.cyan, fontFamily: FONT, fontWeight: '700', fontSize: '30px', letterSpacing: '0.2em',
    boxShadow: '0 0 50px -10px rgba(56,189,248,0.45)'
  });
  var badgeIcon = document.createElement('i');
  badgeIcon.className = 'fa-solid fa-microchip';
  badgeIcon.style.fontSize = '30px';
  var badgeText = document.createElement('span');
  badgeText.textContent = 'TAMAKI LABS';
  badge.appendChild(badgeIcon);
  badge.appendChild(badgeText);
  badgeWrap.appendChild(badge);
  badgeWrap.id = 'splashBadge';
  inner.appendChild(badgeWrap);

  // タイトル背後の光
  var titleGlow = div({
    left: (540 - 300) + 'px', top: '760px', width: '600px', height: '300px', borderRadius: '50%',
    background: 'rgba(56,189,248,0.14)', filter: 'blur(90px)', opacity: '0'
  });
  inner.appendChild(titleGlow);

  // タイトル（1文字ずつ。行全体のグラデを切り出して保持）
  function buildTitle(text, top, start) {
    var line = div({
      left: '0', right: '0', top: top + 'px', display: 'flex', justifyContent: 'center',
      fontFamily: FONT, fontWeight: '800', fontSize: '168px', lineHeight: '1.1',
      letterSpacing: '-0.025em', whiteSpace: 'pre'
    });
    var chars = text.split('');
    var spans = chars.map(function (c) {
      var s = document.createElement('span');
      s.textContent = c;
      s.style.display = 'inline-block';
      s.style.backgroundImage = 'linear-gradient(90deg, #ffffff 0%, ' + COL.cyan + ' 52%, ' + COL.purple + ' 100%)';
      s.style.webkitBackgroundClip = 'text';
      s.style.backgroundClip = 'text';
      s.style.color = 'transparent';
      s.style.opacity = '0';
      line.appendChild(s);
      return s;
    });
    line.id = 'splashTitle' + text.replace(/\s/g, '');
    inner.appendChild(line);
    // 幅を測ってグラデを各文字へ切り出す
    var base = spans[0].offsetLeft;
    var last = spans[spans.length - 1];
    var w = last.offsetLeft + last.offsetWidth - base;
    spans.forEach(function (s) {
      s.style.backgroundSize = w + 'px 100%';
      s.style.backgroundPosition = (-(s.offsetLeft - base)) + 'px 0';
    });
    return { node: line, spans: spans, start: start };
  }
  var titleA = buildTitle('Web Apps', 750, 0.92);
  var titleB = buildTitle('Portal', 935, 1.08);

  // 紹介文
  var tagline = div({
    left: '0', right: '0', top: '1430px', textAlign: 'center',
    fontFamily: FONT_JP, fontWeight: '500', fontSize: '32px', letterSpacing: '0.03em', color: COL.muted, opacity: '0'
  });
  tagline.textContent = 'Gensparkで開発したミニアプリ・Webツールのコレクション';
  tagline.id = 'splashTagline';
  inner.appendChild(tagline);

  // ステータス
  var statusWrap = div({
    left: '0', right: '0', top: '1520px', display: 'flex', justifyContent: 'center', alignItems: 'center',
    gap: '14px', fontFamily: FONT_JP, fontWeight: '500', fontSize: '28px', color: COL.muted, opacity: '0'
  });
  var dot = div({ position: 'static', width: '16px', height: '16px', borderRadius: '50%', background: COL.green, opacity: '0.55' });
  var sRunning = document.createElement('span'); sRunning.textContent = '常時起動中';
  var sSep = document.createElement('span'); sSep.textContent = '·'; sSep.style.color = 'rgba(148,163,184,0.5)';
  var sCount = document.createElement('span');
  var sNum = document.createElement('b');
  sNum.textContent = String(APPS.length);
  sNum.style.color = COL.cyan; sNum.style.fontFamily = FONT; sNum.style.fontWeight = '700';
  sCount.appendChild(sNum);
  sCount.appendChild(document.createTextNode(' apps'));
  statusWrap.appendChild(dot); statusWrap.appendChild(sRunning); statusWrap.appendChild(sSep); statusWrap.appendChild(sCount);
  statusWrap.id = 'splashStatus';
  inner.appendChild(statusWrap);

  // ---- レイアウト（1080×1920 を短辺基準で縮小して中央に） ----------------
  function fit() {
    var k = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = 'scale(' + k + ')';
  }
  fit();
  window.addEventListener('resize', fit);

  // ---- 1フレーム描画 ----------------------------------------------------
  function render(t) {
    // 背景
    var on = easeOutCubic(seg(t, 0, 0.5));
    var d = t * 14;
    bgLayer.style.opacity = String(on);
    bgLayer.style.background = 'radial-gradient(circle at ' + (10 + d * 0.2) + '% ' + (15 + d * 0.15) + '%, rgba(56,189,248,0.16) 0%, transparent 42%),' +
      'radial-gradient(circle at ' + (90 - d * 0.2) + '% ' + (85 - d * 0.15) + '%, rgba(168,85,247,0.16) 0%, transparent 42%),' +
      'radial-gradient(circle at 50% 50%, rgba(236,72,153,0.06) 0%, transparent 60%)';

    // 中身レイヤー（ゆるいズーム + 終了時に 5% 拡大・16px 上へ）
    var cam = 1 + 0.03 * easeInOutSine(seg(t, 0, OUT_A));
    var out = easeInCubic(seg(t, OUT_A, OUT_B));
    inner.style.transform = 'scale(' + (cam * (1 + 0.05 * out)) + ') translateY(' + (-16 * out) + 'px)';
    inner.style.opacity = String(1 - out);

    // タイル
    for (var i = 0; i < tiles.length; i++) {
      var s = 0.10 + i * 0.07;
      var p = seg(t, s, s + 0.42);
      var e = easeOutBack(p);
      var pass = TRACE_A + (TRACE_B - TRACE_A) * ((i * (TILE + GAP) + TILE / 2) / ROW_W);
      var hot = easeOutCubic(bump(t, pass, 0.16));
      var settled = seg(t, pass, pass + 0.3);
      var borderA = 0.2 + 0.45 * hot + 0.08 * settled;
      var el2 = tiles[i];
      el2.style.borderColor = 'rgba(56,189,248,' + borderA + ')';
      el2.style.boxShadow = '0 20px 50px -14px rgba(56,189,248,' + (0.5 * hot + 0.12 * settled) + '), 0 0 30px rgba(168,85,247,' + (0.35 * hot) + ')';
      el2.style.opacity = String(easeOutCubic(seg(t, s, s + 0.18)));
      el2.style.transform = 'translateY(' + ((1 - e) * 90 - hot * 8) + 'px) scale(' + (0.6 + 0.4 * e) + ')';
      el2.style.filter = 'blur(' + ((1 - p) * 10) + 'px)';
    }

    // 線と光の粒
    var tp = easeInOutCubic(seg(t, TRACE_A, TRACE_B));
    var fade = 1 - seg(t, TRACE_B, TRACE_B + 0.35) * 0.55;
    var y = ROW_Y + TILE / 2;
    var x0 = ROW_X - 60, x1 = ROW_X + ROW_W + 60;
    var head = x0 + (x1 - x0) * tp;
    traceWrap.style.opacity = t > TRACE_A ? '1' : '0';
    traceLine.style.width = Math.max(0, head - x0) + 'px';
    traceLine.style.background = 'linear-gradient(90deg, rgba(56,189,248,0), rgba(56,189,248,' + (0.55 * fade) + ') 20%, rgba(168,85,247,' + (0.55 * fade) + '))';
    var partOn = tp > 0 && tp < 1;
    traceHead.style.opacity = partOn ? '1' : '0';
    traceHead.style.left = (head - 40) + 'px';
    traceHead.style.top = (y - 40) + 'px';

    // バッジ
    var bp = seg(t, 0.86, 1.18);
    var be = easeOutBack(bp);
    badgeWrap.style.opacity = String(easeOutCubic(bp));
    badge.style.transform = 'translateY(' + ((1 - be) * 24) + 'px) scale(' + (0.85 + 0.15 * be) + ')';

    // タイトル
    titleGlow.style.opacity = String(easeOutCubic(seg(t, 0.9, 1.4)));
    [titleA, titleB].forEach(function (ln) {
      ln.spans.forEach(function (sp, i) {
        var st = ln.start + i * 0.03;
        var p2 = seg(t, st, st + 0.38);
        var e2 = easeOutBack(p2);
        sp.style.opacity = String(easeOutCubic(p2));
        sp.style.transform = 'translateY(' + ((1 - e2) * 70) + 'px)';
        sp.style.filter = 'blur(' + ((1 - p2) * 12) + 'px)';
      });
    });

    // 紹介文
    var gp = easeOutCubic(seg(t, 1.30, 1.60));
    tagline.style.opacity = String(gp);
    tagline.style.transform = 'translateY(' + ((1 - gp) * 18) + 'px)';

    // ステータス
    var sp2 = easeOutCubic(seg(t, 1.45, 1.75));
    statusWrap.style.opacity = String(sp2);
    statusWrap.style.transform = 'translateY(' + ((1 - sp2) * 14) + 'px)';
    var pulse = 0.55 + 0.45 * Math.cos(t * Math.PI * 2.4);
    dot.style.opacity = String(pulse);
    dot.style.boxShadow = '0 0 ' + (14 * pulse) + 'px rgba(52,211,153,0.8)';
  }

  // ---- 再生 -------------------------------------------------------------
  document.body.classList.add('is-locked');
  try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* 保存不可でも続行 */ }

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 検証用の静止表示（?splasht=1.5）
  if (freeze !== null && freeze !== '') {
    var ft = parseFloat(freeze);
    render(isNaN(ft) ? 1.8 : ft);
    return;
  }

  if (reduced) {
    // 動かさず完成状態（1.8s）を静止 → 0.3s でフェード
    render(1.8);
    setTimeout(function () {
      el.style.transition = 'opacity 0.3s linear';
      el.style.opacity = '0';
      setTimeout(remove, 320);
    }, 300);
    return;
  }

  var start = performance.now();
  var done = false;
  function finish() {
    if (done) return;
    done = true;
    remove();
  }
  function frame(now) {
    if (done) return;
    var t = (now - start) / 1000;
    if (t >= OUT_B) { render(OUT_B); finish(); return; }
    render(t);
    requestAnimationFrame(frame);
  }
  render(0);
  requestAnimationFrame(frame);

  // タップ・クリック・キー入力でスキップ（2.05s のフェードへ飛ぶ）
  function skip(e) {
    if (done) return;
    if (e && e.type === 'keydown' && e.key === 'Tab') return;
    start = performance.now() - OUT_A * 1000;
  }
  el.addEventListener('pointerdown', skip);
  el.addEventListener('wheel', skip, { passive: true });
  window.addEventListener('keydown', skip);
})();
