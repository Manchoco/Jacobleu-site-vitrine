// Chapitre 4 : la palette de peintre (une noisette de pigment par série) et le mur d'œuvres.
import { t, getLang } from '../i18n.js';
import { price, tech, sizeClass, esc } from './format.js';
import { rng } from '../gl/paint.js';
import { waLink } from '../data/site.js';

const NS = 'http://www.w3.org/2000/svg';
const SPOTS = [[150, 118], [232, 78], [318, 66], [402, 82], [482, 118], [528, 182], [458, 222], [382, 206], [214, 168], [118, 200], [100, 272], [168, 330], [372, 268], [176, 252]];
const ALL_SPOT = [300, 160];

function sat(hex) {
  const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255; const g = (n >> 8) & 255; const b = n & 255;
  const mx = Math.max(r, g, b); const mn = Math.min(r, g, b);
  return mx ? ((mx - mn) / mx) * (mx / 255) : 0;
}

function blobPath(cx, cy, rad, seed) {
  const r = rng(seed);
  const pts = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const rr = rad * (0.82 + r() * 0.32);
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.86];
  });
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const n = pts.length;
  const m0 = mid(pts[n - 1], pts[0]);
  let d = `M${m0[0].toFixed(1)} ${m0[1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    d += `Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

export function initSeries(works, { onSeries, onOpen }) {
  const svg = document.getElementById('palette');
  const label = document.getElementById('palette-label');
  const grid = document.getElementById('grid');
  const state = { series: null, size: 'all' };

  const groups = new Map();
  for (const w of works) {
    if (!groups.has(w.series)) groups.set(w.series, []);
    groups.get(w.series).push(w);
  }
  const series = [...groups.entries()].map(([name, list]) => ({
    name, list, color: list.reduce((best, w) => (sat(w.color) > sat(best) ? w.color : best), list[0].color),
  }));

  svg.innerHTML = `
    <path class="wood" d="M300 18C138 18 26 108 26 220c0 112 112 202 264 202 64 0 74-44 44-74-28-28-10-60 30-60 112 0 212-30 212-122C576 80 452 18 300 18Z"/>
    <path class="grain" d="M70 170c90-40 200-70 330-62M60 250c120-30 230-40 350-20M120 340c60-10 110-14 150-8"/>
    <circle cx="250" cy="330" r="27" fill="var(--nuit)"/>`;

  const blobs = [];
  const addBlob = (x, y, rad, color, key, aria, seed) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'blob');
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', aria);
    g.dataset.key = key;
    g.innerHTML = `<path class="blob-shape" d="${blobPath(x, y, rad, seed)}" fill="${color}"/>
      <ellipse class="blob-shine" cx="${x - rad * 0.3}" cy="${y - rad * 0.32}" rx="${rad * 0.28}" ry="${rad * 0.14}" transform="rotate(-25 ${x - rad * 0.3} ${y - rad * 0.32})"/>`;
    svg.appendChild(g);
    blobs.push(g);
    return g;
  };

  addBlob(ALL_SPOT[0], ALL_SPOT[1], 30, '#FBFAF6', '', t('series.all'), 3);
  series.forEach((s, i) => {
    const [x, y] = SPOTS[i % SPOTS.length];
    addBlob(x, y, 20 + Math.sqrt(s.list.length) * 6, s.color, s.name, s.name, 17 + i * 13);
  });

  const countLabel = (n) => (n === 1 ? t('series.count1') : t('series.count', { n }));
  const showLabel = () => {
    const list = state.series ? groups.get(state.series) : works;
    const name = state.series || t('series.all');
    label.innerHTML = `${esc(name)}<small>${countLabel(list.length)}</small>`;
  };

  const select = (key) => {
    state.series = key || null;
    blobs.forEach((b) => b.classList.toggle('is-on', b.dataset.key === (key || '')));
    showLabel();
    render(true);
    if (key) onSeries?.(key, series.find((s) => s.name === key)?.color);
  };

  blobs.forEach((b) => {
    b.addEventListener('click', () => select(b.dataset.key));
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(b.dataset.key); } });
  });

  document.querySelectorAll('.filters .chip').forEach((c) => c.addEventListener('click', () => {
    state.size = c.dataset.size;
    document.querySelectorAll('.filters .chip').forEach((o) => o.classList.toggle('is-on', o === c));
    render(true);
  }));

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('paint'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });

  function render() {
    const list = works.filter((w) => (!state.series || w.series === state.series) && (state.size === 'all' || sizeClass(w) === state.size));
    grid.innerHTML = list.map((w, i) => {
      const th = Math.round(640 * Math.min(1, w.h / w.w));
      const tw = Math.round(640 * Math.min(1, w.w / w.h));
      return `<li><button class="card" type="button" data-slug="${w.slug}" data-d="${Math.min(i % 8, 7) * 60}">
        <span class="card-img"><img src="thumbs/${w.slug}.webp" alt="${esc(w.title)} — Jacobleu" width="${tw}" height="${th}" loading="lazy" decoding="async"/></span>
        <span class="card-cap"><strong>${esc(w.title)}</strong><span>${esc(w.dims)} · ${price(w)}</span></span>
      </button></li>`;
    }).join('');
    grid.querySelectorAll('.card').forEach((b) => b.style.setProperty('--d', `${b.dataset.d}ms`));
    grid.querySelectorAll('.card').forEach((c) => {
      io.observe(c);
      c.addEventListener('click', () => onOpen(works.find((w) => w.slug === c.dataset.slug)));
    });
  }

  select(null);
  return { refresh: () => { showLabel(); render(); blobs[0].setAttribute('aria-label', t('series.all')); } };
}

export function initModal() {
  const dlg = document.getElementById('modal');
  const close = () => { dlg.close(); if (location.hash.startsWith('#oeuvre-')) history.replaceState(null, '', location.pathname); };
  document.getElementById('modal-close').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  return (w) => {
    if (!w) return;
    document.getElementById('modal-img').src = `art/${w.slug}.webp`;
    document.getElementById('modal-img').alt = `${w.title} — Jacobleu`;
    document.getElementById('modal-series').textContent = w.series + (w.year ? ` · ${w.year}` : '');
    document.getElementById('modal-title').textContent = w.title;
    document.getElementById('modal-meta').textContent = `${w.dims} · ${tech(w)}`;
    document.getElementById('modal-price').innerHTML = price(w);
    document.getElementById('modal-wa').href = waLink(t('work.wa', { title: w.title, dims: w.dims }));
    history.replaceState(null, '', `#oeuvre-${w.slug}`);
    if (!dlg.open) dlg.showModal();
  };
}

export { getLang };
