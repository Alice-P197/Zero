const FONT = '"IBM Plex Mono", "Noto Sans SC", ui-monospace, monospace';
const INK = 'rgba(245,241,232,';
const ACCENT = '#e8b96a';

const cssVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, canvas.clientWidth);
  const h = Math.max(1, canvas.clientHeight);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function plotBox(w, h, left, right, top, bottom) {
  return { x: left, y: top, w: Math.max(10, w - left - right), h: Math.max(10, h - top - bottom) };
}

function ticks(min, max, count = 5) {
  const step = (max - min) / count;
  return Array.from({ length: count + 1 }, (_, i) => min + step * i);
}

function drawAxes(ctx, box, xlim, ylim, xticks, yticks, xlabel, ylabel, opts = {}) {
  const { x: bx, y: by, w: bw, h: bh } = box;
  const xs = (v) => bx + ((v - xlim[0]) / (xlim[1] - xlim[0])) * bw;
  const ys = (v) => by + bh - ((v - ylim[0]) / (ylim[1] - ylim[0])) * bh;
  ctx.save();
  ctx.strokeStyle = `${INK}0.09)`;
  ctx.lineWidth = 1;
  ctx.font = `400 9px ${FONT}`;
  ctx.fillStyle = `${INK}0.45)`;
  for (const t of xticks || ticks(...xlim)) {
    const x = xs(t);
    ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x, by + bh); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(formatTick(t), x, by + bh + 6);
  }
  for (const t of yticks || ticks(...ylim)) {
    const y = ys(t);
    ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + bw, y); ctx.stroke();
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(formatTick(t), bx - 7, y);
  }
  ctx.strokeStyle = `${INK}0.22)`;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.fillStyle = `${INK}0.6)`;
  ctx.font = `400 10px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText(xlabel || '', bx + bw / 2, by + bh + 26);
  ctx.save();
  ctx.translate(bx - 39, by + bh / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(ylabel || '', 0, 0);
  ctx.restore();
  if (opts.grid !== false) {
    ctx.strokeStyle = `${INK}0.06)`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bx, ys(0)); ctx.lineTo(bx + bw, ys(0)); ctx.stroke();
  }
  ctx.restore();
  return { xs, ys };
}

function formatTick(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '';
  if (Math.abs(n) >= 100) return n.toFixed(0);
  if (Math.abs(n) >= 10) return n.toFixed(1);
  if (Math.abs(n) >= 1) return n.toFixed(2).replace(/\.?0+$/, '');
  return n.toFixed(3).replace(/\.?0+$/, '');
}

function drawLayout(canvas, axis, opts = {}) {
  const { ctx, w, h } = fitCanvas(canvas);
  ctx.clearRect(0, 0, w, h);
  const left = opts.mini ? 8 : 58;
  const right = opts.mini ? 8 : 16;
  const top = opts.mini ? 8 : 14;
  const bottom = opts.mini ? 8 : 38;
  const box = plotBox(w, h, left, right, top, bottom);
  const xlim = axis.xlim;
  const ylim = axis.ylim;
  const scale = Math.min(box.w / (xlim[1] - xlim[0]), box.h / (ylim[1] - ylim[0]));
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const x0 = (xlim[0] + xlim[1]) / 2;
  const y0 = (ylim[0] + ylim[1]) / 2;
  const xs = (v) => cx + (v - x0) * scale;
  const ys = (v) => cy - (v - y0) * scale;
  if (!opts.mini) {
    drawAxes(ctx, box, xlim, ylim, axis.xticks, axis.yticks, axis.xlabel, axis.ylabel);
  }
  const polygons = [];
  const hit = opts.hit || null;
  for (const patch of axis.patches || []) {
    for (const path of patch.paths || []) {
      if (!path || path.length < 3) continue;
      ctx.beginPath();
      path.forEach(([px, py], i) => (i ? ctx.lineTo(xs(px), ys(py)) : ctx.moveTo(xs(px), ys(py))));
      ctx.closePath();
      ctx.fillStyle = hit && hit.patch === patch ? 'rgba(232,185,106,.16)' : 'rgba(245,241,232,.07)';
      ctx.fill();
      ctx.strokeStyle = hit && hit.patch === patch ? 'rgba(232,185,106,.95)' : 'rgba(245,241,232,.46)';
      ctx.lineWidth = 1;
      ctx.stroke();
      polygons.push({ patch, path });
    }
  }
  for (const line of axis.lines || []) {
    const kind = line.meta?.kind;
    if (kind === 'RayBundle') {
      ctx.beginPath();
      (line.points || []).forEach(([px, py], i) => (i ? ctx.lineTo(xs(px), ys(py)) : ctx.moveTo(xs(px), ys(py))));
      ctx.strokeStyle = line.color || ACCENT;
      ctx.globalAlpha = hit && hit.line === line ? 0.95 : 0.44;
      ctx.lineWidth = hit && hit.line === line ? 1.6 : 0.9;
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (line.meta?.tooltip?.includes('Surface: 7')) {
      ctx.beginPath();
      (line.points || []).forEach(([px, py], i) => (i ? ctx.lineTo(xs(px), ys(py)) : ctx.moveTo(xs(px), ys(py))));
      ctx.strokeStyle = 'rgba(245,241,232,.36)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (!opts.mini) {
    ctx.fillStyle = `${INK}0.38)`;
    ctx.font = `400 9px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('OPTILAND · LAYOUT', w - 16, 12);
  }
  return { xs, ys, polygons, scale, x0, y0 };
}

function drawMtf(canvas, axis) {
  const { ctx, w, h } = fitCanvas(canvas);
  ctx.clearRect(0, 0, w, h);
  const box = plotBox(w, h, 54, 210, 16, 42);
  const { xs, ys } = drawAxes(ctx, box, axis.xlim, axis.ylim, axis.xticks, axis.yticks, axis.xlabel, axis.ylabel);
  const lines = (axis.lines || []).slice(0, 9);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  for (const line of lines) {
    ctx.beginPath();
    (line.points || []).forEach(([px, py], i) => (i ? ctx.lineTo(xs(px), ys(py)) : ctx.moveTo(xs(px), ys(py))));
    ctx.strokeStyle = line.color || ACCENT;
    ctx.globalAlpha = 0.86;
    ctx.lineWidth = 1.35;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.font = `400 9px ${FONT}`;
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    const y = 24 + i * 16;
    ctx.strokeStyle = line.color || ACCENT;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w - 194, y); ctx.lineTo(w - 178, y); ctx.stroke();
    ctx.fillStyle = `${INK}0.62)`;
    const label = String(line.label || `曲线 ${i + 1}`).replace('Hx: ', '').replace('Hy: ', '').replace('Tangential', '切向').replace('Sagittal', '弧矢');
    ctx.fillText(label.slice(0, 28), w - 172, y + 1);
  });
}

function drawSpot(canvas, axes) {
  const { ctx, w, h } = fitCanvas(canvas);
  ctx.clearRect(0, 0, w, h);
  const gap = 8;
  const colW = (w - gap * 2) / 3;
  const colors = ['#70a9d8', '#e59a52', '#79b98f'];
  axes.slice(0, 3).forEach((axis, i) => {
    const left = i * (colW + gap) + 28;
    const size = Math.min(colW - 42, h - 56);
    const box = { x: left, y: 18, w: size, h: size };
    const { xs, ys } = drawAxes(ctx, box, axis.xlim, axis.ylim, axis.xticks, axis.yticks, 'X (mm)', i === 0 ? 'Y (mm)' : '');
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
    for (const patch of axis.patches || []) {
      for (const path of patch.paths || []) {
        ctx.beginPath();
        path.forEach(([px, py], j) => (j ? ctx.lineTo(xs(px), ys(py)) : ctx.moveTo(xs(px), ys(py))));
        ctx.strokeStyle = 'rgba(232,185,106,.55)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    (axis.points || []).forEach((group, gi) => {
      ctx.fillStyle = colors[gi % colors.length];
      for (const [px, py] of group.points || []) {
        ctx.beginPath();
        ctx.arc(xs(px), ys(py), 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
    ctx.fillStyle = `${INK}0.62)`;
    ctx.font = `500 9px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(String(axis.title || `视场 ${i + 1}`).replace('Hx: ', 'Hx ').replace('Hy: ', 'Hy '), left, 3);
  });
}

let opticsPromise = null;
function loadOptics() {
  if (!opticsPromise) {
    opticsPromise = fetch('assets/optics/cooke-visuals.json').then((r) => {
      if (!r.ok) throw new Error('optics data unavailable');
      return r.json();
    });
  }
  return opticsPromise;
}

async function initOptics() {
  const canvas = document.querySelector('[data-optics-canvas]');
  if (!canvas) return;
  let data;
  try {
    data = await loadOptics();
  } catch {
    canvas.setAttribute('aria-label', '光学数据暂不可用');
    return;
  }
  const figures = data.figures || {};
  const layout = figures.layout?.axes?.[0];
  if (!layout) return;
  let tab = 'layout';
  let hover = null;
  let polygons = [];
  const tip = document.querySelector('[data-optics-tip]');
  const pos = document.querySelector('[data-optics-pos]');

  const paint = () => {
    const axes = tab === 'layout' ? figures.layout?.axes : tab === 'mtf' ? figures.mtf?.axes : figures.spot?.axes;
    if (!axes) return;
    if (tab === 'layout') {
      const out = drawLayout(canvas, axes[0], { hit: hover });
      polygons = out.polygons || [];
    } else if (tab === 'mtf') {
      drawMtf(canvas, axes[0]);
      polygons = [];
    } else {
      drawSpot(canvas, axes);
      polygons = [];
    }
  };

  const pointIn = (path, x, y) => {
    let inside = false;
    for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
      const xi = path[i][0], yi = path[i][1], xj = path[j][0], yj = path[j][1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

  canvas.addEventListener('pointermove', (event) => {
    if (tab !== 'layout') return;
    const rect = canvas.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const xlim = layout.xlim, ylim = layout.ylim;
    const left = 58, right = 16, top = 14, bottom = 38;
    const box = plotBox(rect.width, rect.height, left, right, top, bottom);
    const scale = Math.min(box.w / (xlim[1] - xlim[0]), box.h / (ylim[1] - ylim[0]));
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    const x0 = (xlim[0] + xlim[1]) / 2, y0 = (ylim[0] + ylim[1]) / 2;
    const dataX = x0 + (px - cx) / scale;
    const dataY = y0 - (py - cy) / scale;
    if (pos) pos.textContent = `Z ${dataX.toFixed(2)} · Y ${dataY.toFixed(2)} mm`;
    let found = null;
    for (const item of polygons) {
      if (pointIn(item.path, dataX, dataY)) { found = item.patch; break; }
    }
    hover = found ? { patch: found } : null;
    paint();
    if (found && tip) {
      tip.textContent = found.meta?.tooltip || '';
      tip.style.left = `${Math.min(rect.width - 250, px + 14)}px`;
      tip.style.top = `${Math.max(8, py - 16)}px`;
      tip.classList.add('on');
    } else if (tip) {
      tip.classList.remove('on');
    }
  });
  canvas.addEventListener('pointerleave', () => {
    hover = null;
    if (tip) tip.classList.remove('on');
    if (pos) pos.textContent = 'Z — · Y —';
    paint();
  });

  document.querySelectorAll('[data-optics-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      tab = button.dataset.opticsTab;
      document.querySelectorAll('[data-optics-tab]').forEach((b) => b.setAttribute('aria-selected', String(b === button)));
      if (tip) tip.classList.remove('on');
      paint();
    });
  });

  paint();
  new ResizeObserver(paint).observe(canvas);
}

async function initMiniOptics() {
  const canvas = document.querySelector('[data-optics-mini]');
  if (!canvas) return;
  try {
    const data = await loadOptics();
    const axis = data.figures?.layout?.axes?.[0];
    if (axis) drawLayout(canvas, axis, { mini: true });
    new ResizeObserver(() => drawLayout(canvas, axis, { mini: true })).observe(canvas);
  } catch {
    // The surrounding window still reads as the product without the figure.
  }
}

function initVideoApps() {
  const fmt = (v) => {
    if (!Number.isFinite(v) || v < 0) return '00:00';
    const m = Math.floor(v / 60);
    const sec = Math.floor(v % 60);
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };
  document.querySelectorAll('.z-videoapp').forEach((app) => {
    const video = app.querySelector('video[data-video]');
    const screen = app.querySelector('.z-screen');
    const label = app.querySelector('.z-screen-label');
    const timeline = app.querySelector('[data-timeline]');
    const time = app.querySelector('[data-time]');
    const play = app.querySelector('.z-play');
    const setPlaying = (on) => {
      if (!play) return;
      play.textContent = on ? '❚❚' : '▶';
      play.setAttribute('aria-label', on ? '暂停' : '播放');
    };
    const paint = () => {
      if (!video) return;
      if (timeline) timeline.style.setProperty('--w', `${video.duration ? (video.currentTime / video.duration) * 100 : 0}%`);
      if (time) time.textContent = `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
    };
    if (video) {
      video.addEventListener('play', () => setPlaying(true));
      video.addEventListener('pause', () => setPlaying(false));
      video.addEventListener('timeupdate', paint);
      video.addEventListener('loadedmetadata', paint);
      setPlaying(!video.paused);
    }
    app.querySelectorAll('.z-clip').forEach((clip) => {
      clip.addEventListener('click', () => {
        app.querySelectorAll('.z-clip').forEach((c) => c.setAttribute('aria-pressed', String(c === clip)));
        const tone = clip.querySelector('i')?.style.getPropertyValue('--tone') || clip.dataset.tone;
        if (screen && tone) screen.style.setProperty('--tone', tone);
        const name = clip.querySelector('b')?.textContent || '';
        if (label) label.textContent = name;
        if (video && clip.dataset.src) {
          video.pause();
          video.src = clip.dataset.src;
          if (clip.dataset.poster) video.poster = clip.dataset.poster;
          video.load();
          video.play().catch(() => setPlaying(false));
        }
        if (timeline) timeline.style.setProperty('--w', '0%');
      });
    });
    if (play) {
      play.addEventListener('click', () => {
        if (!video) return;
        if (video.paused) video.play().catch(() => setPlaying(false));
        else video.pause();
      });
    }
  });
}

function initFilm() {
  const root = document.querySelector('[data-film]');
  const video = document.getElementById('film-video');
  if (!root || !video) return;
  const playBig = root.querySelector('[data-film-play]');
  const nowEl = root.querySelector('[data-film-now]');
  const curEl = root.querySelector('[data-film-cur]');
  const buttons = [...document.querySelectorAll('.film-chapters button')];
  const chapters = buttons.map((btn) => ({
    t: parseFloat(btn.dataset.t) || 0,
    label: (btn.firstChild && btn.firstChild.textContent || '').trim(),
    el: btn,
  }));
  const fmt = (s) => {
    const n = Math.max(0, Math.floor(s));
    return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  };
  const update = () => {
    const t = video.currentTime || 0;
    curEl.textContent = fmt(t);
    let active = -1;
    for (let i = 0; i < chapters.length; i++) if (t + 0.05 >= chapters[i].t) active = i;
    buttons.forEach((btn, i) => btn.classList.toggle('is-active', i === active));
    if (active >= 0) nowEl.textContent = chapters[active].label;
  };
  const startAt = (t) => {
    root.classList.add('is-started');
    video.controls = true;
    try { video.currentTime = Math.max(0, t); } catch (_) { /* metadata not ready yet */ }
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
    update();
  };
  if (playBig) playBig.addEventListener('click', () => startAt(0));
  video.addEventListener('click', () => { if (!root.classList.contains('is-started')) startAt(0); });
  buttons.forEach((btn) => btn.addEventListener('click', () => {
    const t = parseFloat(btn.dataset.t) || 0;
    startAt(t === 0 ? 0 : t + 0.05);
  }));
  video.addEventListener('timeupdate', update);
  video.addEventListener('seeked', update);
  video.addEventListener('play', () => root.classList.add('is-started'));
  video.addEventListener('ended', () => {
    root.classList.remove('is-started');
    video.controls = false;
    buttons.forEach((btn) => btn.classList.remove('is-active'));
    nowEl.textContent = '片尾';
    curEl.textContent = '07:53';
  });
  update();
}

initFilm();

initOptics();
initMiniOptics();
initVideoApps();
