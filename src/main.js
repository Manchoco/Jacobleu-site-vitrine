import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/instrument-serif/latin-ext-400.css';
import '@fontsource/instrument-serif/latin-ext-400-italic.css';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/nanum-brush-script/latin-400.css';
import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import works from './data/works.json';
import { EVENTS, COUNTRIES, waLink } from './data/site.js';
import { t, applyI18n, setLang, getLang, onLang } from './i18n.js';
import { Stage } from './gl/stage.js';
import { price, tech, dimsCm, esc } from './ui/format.js';
import { initSeries, initModal } from './ui/series.js';
import { recordStroke, paintTableau, initTableauActions } from './ui/tableau.js';
import { initTrail } from './ui/trail.js';
import { annotate } from 'rough-notation';
// rough-notation injecte sinon une balise <style> que la CSP refuse : l'animation est déclarée dans style.css
window.__rno_kf_s = true;

gsap.registerPlugin(ScrollTrigger);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 760px)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const heroes = works.filter((w) => w.hero);
const $ = (s) => document.querySelector(s);

applyI18n();

// ---------- Défilement doux ----------
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ duration: 1.15, easing: (x) => 1 - Math.pow(1 - x, 4), touchMultiplier: 1.4 });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}
// les images qui se chargent pendant le trajet décalent la cible : on corrige à l'arrivée
const scrollToEl = (el, tries = 2) => {
  if (!lenis) { el.scrollIntoView(); return; }
  lenis.scrollTo(el, { offset: 0, duration: tries === 2 ? 1.6 : 0.6, onComplete: () => {
    if (tries > 0 && Math.abs(el.getBoundingClientRect().top) > 4) scrollToEl(el, tries - 1);
  } });
};
document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  if (id.length < 2) return;
  const el = document.querySelector(id);
  if (!el) return;
  e.preventDefault();
  closeMenu();
  scrollToEl(el);
  // le focus suit le lien, pour le clavier et les lecteurs d'écran
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}));

// ---------- Menu (plein écran sous 1080 px) ----------
const menuBtn = $('#menu-btn');
const topEl = $('#top');
function setMenu(open) {
  topEl.classList.toggle('menu-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', t(open ? 'nav.close' : 'nav.open'));
  menuBtn.dataset.i18nAria = open ? 'nav.close' : 'nav.open';
  if (open) { lenis?.stop(); document.documentElement.style.overflow = 'hidden'; $('#top-nav a')?.focus(); }
  else { lenis?.start(); document.documentElement.style.overflow = ''; }
}
function closeMenu() { if (topEl.classList.contains('menu-open')) setMenu(false); }
menuBtn.addEventListener('click', () => setMenu(!topEl.classList.contains('menu-open')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && topEl.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); } });
matchMedia('(min-width: 1081px)').addEventListener('change', (m) => { if (m.matches) closeMenu(); });

// ---------- Chapitre 3 : étapes des œuvres phares ----------
const stepsEl = $('#works-steps');
function scaleSvg(w) {
  // l'œuvre à côté d'une silhouette de 1,70 m
  const [cw, ch] = dimsCm(w);
  const k = 70 / 190; const pw = cw * k; const ph = ch * k; const human = 170 * k;
  const H = Math.max(ph, human) + 8;
  return `<svg viewBox="0 0 ${pw + 40} ${H}" aria-hidden="true">
    <rect x="0" y="${H - ph - 4}" width="${pw}" height="${ph}" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <g transform="translate(${pw + 20} ${H - 4 - human})" fill="currentColor">
      <circle cx="0" cy="${human * 0.07}" r="${human * 0.065}"/>
      <path d="M${-human * 0.09} ${human * 0.16}h${human * 0.18}l${human * 0.03} ${human * 0.4}h${-human * 0.05}l-.6 ${human * 0.44}h${-human * 0.06}l-.6 ${-human * 0.34}l-.6 ${human * 0.34}h${-human * 0.06}l-.6 ${-human * 0.44}h${-human * 0.05}Z"/>
    </g></svg>`;
}
function renderSteps() {
  stepsEl.innerHTML = heroes.map((w, i) => `
    <article class="work-step" data-i="${i}" id="oeuvre-phare-${w.slug}">
      <div class="work-sticky">
        <img class="work-fallback" src="art/${w.slug}.webp" alt="${esc(w.title)} — Jacobleu" loading="lazy" />
        <div class="scale">${scaleSvg(w)}<span>${esc(w.dims)} · ${t('work.scale')}</span></div>
        <div class="cartel">
          <p class="kicker">${esc(w.series)}${w.year ? ` · ${w.year}` : ''}</p>
          <h3>${esc(w.title)}</h3>
          <p class="meta">${esc(w.dims)} · ${esc(tech(w))}</p>
          ${w.desc ? `<p class="desc">${esc(w.desc)}</p>` : ''}
          <p class="price">${price(w)}</p>
          <a class="btn btn-blue" href="${waLink(t('work.wa', { title: w.title, dims: w.dims }))}" target="_blank" rel="noopener">${t('work.acquire')}</a>
          <p class="hover-hint">${t('work.hint')}</p>
        </div>
        <div class="stages" aria-hidden="true"><span>${t('stage.sketch')}</span><span>${t('stage.wash')}</span><span>${t('stage.color')}</span></div>
      </div>
    </article>`).join('');
}
renderSteps();

// ---------- Chapitre 6 : agenda ----------
function renderEvents() {
  const l = getLang();
  $('#events').innerHTML = EVENTS.map((e) => `
    <li class="event" data-c="${esc(e.color)}">
      <span class="ev-kind">${esc(e.kind[l])}</span>
      <h4>${esc(e.title[l])}</h4>
      <p>${esc(e.text[l])}</p>
      <p class="ev-when">${esc(e.when[l])}</p>
    </li>`).join('');
  document.querySelectorAll('#events .event').forEach((li) => li.style.setProperty('--c', li.dataset.c));
}
renderEvents();

// ---------- Chapitre 5 : la route des 15 pays ----------
function renderRoute() {
  const names = COUNTRIES[getLang()];
  const n = names.length; const W = 1200; const H = 240;
  const pts = names.map((_, i) => [40 + (i * (W - 80)) / (n - 1), H / 2 + Math.sin(i * 1.3) * 52 + (i % 2 ? 14 : -14)]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < n; i++) {
    const [x0, y0] = pts[i - 1]; const [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx} ${y0} ${cx} ${y1} ${x1} ${y1}`;
  }
  const labels = pts.map(([x, y], i) => `
    <g class="stop" data-i="${i}" opacity="0.15">
      <circle cx="${x}" cy="${y}" r="${i === 0 ? 9 : 6}" fill="${i === 0 ? '#E57F25' : '#044AAB'}"/>
      <text x="${x}" y="${y + (i % 2 ? 30 : -18)}" text-anchor="middle">${esc(names[i])}</text>
    </g>`).join('');
  $('#route').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(names.join(', '))}">
    <path d="${d}" fill="none" stroke="#044AAB" stroke-width="16" stroke-linecap="round" opacity="0.16"/>
    <path class="route-line" d="${d}" fill="none" stroke="#044AAB" stroke-width="7" stroke-linecap="round"/>
    ${labels}</svg><p class="route-list">${names.map(esc).join(' · ')}</p>`;
}
renderRoute();

// ---------- Liens WhatsApp ----------
function setLinks() {
  $('#wa-float').href = waLink(t('float.wa'));
  $('#cta-event').href = waLink(t('events.wa'));
  $('#cta-guest').href = waLink(t('guests.wa'));
  $('#cta-visit').href = waLink(t('visit.wa'));
  $('#foot-wa').href = waLink(t('visit.wa'));
}
setLinks();

// ---------- Citation peinte mot à mot ----------
let quoteWords = [];
function splitWords() {
  const p = $('.painted-words');
  const walk = (node) => {
    [...node.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) walk(c);
    });
  };
  walk(p);
  quoteWords = [...p.querySelectorAll('.w')];
}
splitWords();

// ---------- Séries, fiche d'œuvre ----------
const openWork = initModal();
const seriesUI = initSeries(works, {
  onOpen: openWork,
  onSeries: (name, color) => recordStroke(`series-${name}`, color),
});

// ---------- Votre tableau ----------
const tableauCanvas = $('#tableau');
initTableauActions(tableauCanvas);

// ---------- Langue ----------
$('#lang').addEventListener('click', () => setLang(getLang() === 'fr' ? 'en' : 'fr'));
onLang(() => {
  renderSteps(); renderEvents(); renderRoute(); setLinks(); splitWords(); seriesUI.refresh();
  inkify(); annotateAll();
  ScrollTrigger.refresh();
  bindSteps();
});

// ---------- WebGL ----------
let stage = null;
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });

async function boot() {
  const numEl = $('#loader-num');
  const path = $('#loader-path'); const brushEl = $('#loader-brush'); const svgEl = path.ownerSVGElement;
  const len = path.getTotalLength();
  path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
  const shown = { v: 0 };
  const draw = () => {
    path.style.strokeDashoffset = len * (1 - shown.v);
    const pt = path.getPointAtLength(len * shown.v);
    const k = svgEl.getBoundingClientRect().width / 300;
    // la pointe du pinceau (coin bas-gauche de l'image) suit l'extrémité du trait
    brushEl.style.transform = `translate(${pt.x * k - 5}px, ${pt.y * k - 113}px) rotate(${-8 + 16 * Math.sin(shown.v * 9)}deg)`;
    numEl.textContent = Math.round(shown.v * 100);
  };
  draw();
  let done = 0; const total = 2 + heroes.length;
  const tick = () => {
    done++;
    gsap.to(shown, { v: done / total, duration: 0.6, ease: 'power2.out', onUpdate: draw });
  };
  const started = performance.now();

  const fontsP = (document.fonts?.ready || Promise.resolve()).then(tick);
  const logoP = loadImg('logo-mark.svg').then((i) => { tick(); return i; });

  try {
    const logo = await logoP;
    stage = new Stage($('#gl'), { logo, isMobile, reduced });
    if (import.meta.env.DEV || location.search.includes('debug')) window.__stage = stage;
  } catch (err) {
    console.warn('WebGL indisponible, version simplifiée', err);
    document.documentElement.classList.add('no-gl');
    $('#gl').remove();
  }

  const loader = new THREE.TextureLoader();
  const texP = heroes.map((w) => new Promise((res) => {
    loader.load(`art/${w.slug}.webp`, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tick();
      res({ tex, w: tex.image.width, h: tex.image.height });
    }, undefined, () => { tick(); res(null); });
  }));
  const texs = await Promise.all(texP);
  await fontsP;
  if (stage) stage.setArtTextures(texs);

  const wait = Math.max(0, 900 - (performance.now() - started));
  await new Promise((r) => setTimeout(r, wait));
  $('#loader').classList.add('is-done');
  document.body.classList.remove('is-loading');
  start();
}

function revealHome() {
  document.body.classList.add('is-revealed');
  $('#top').classList.add('is-in');
  $('#wa-float').classList.add('is-in');
  recordStroke('intro', '#0B3EA8');
}

function start() {
  if (stage) {
    stage.onIntroDone = revealHome;
    if (reduced) stage.finishIntro();
    // si l'on arrive directement plus bas dans la page, l'ouverture est déjà peinte
    if (window.scrollY > window.innerHeight * 0.5) stage.finishIntro();
    let last = performance.now();
    gsap.ticker.add(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      stage.tick(dt);
      trailTick?.(dt);
    });
    window.addEventListener('resize', () => stage.resize());
  } else {
    revealHome();
  }
  setupScroll();
  if (location.hash.startsWith('#oeuvre-')) openWork(works.find((w) => `#oeuvre-${w.slug}` === location.hash));
}

let trailTick = null;
if (finePointer) document.body.classList.add('has-brush');
if (finePointer && !reduced) trailTick = initTrail($('#trail'));
else $('#trail').remove();
if (finePointer) {
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !stage) return;
    stage.setPointer((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  }, { passive: true });
  document.addEventListener('pointerleave', () => stage?.setPointer(null));
}

// ---------- Titres qui se condensent comme de l'encre ----------
const INK_SEL = '.chapter-head h2, .brush-title, .brush-sub';
const inkSeen = new WeakSet();
let inkSTs = [];
function inkify() {
  inkSTs.forEach((st) => st.kill()); inkSTs = [];
  document.querySelectorAll(INK_SEL).forEach((el) => {
    const text = el.textContent.trim();
    if (!text) return;
    el.setAttribute('aria-label', text);
    el.classList.add('ink-title');
    el.innerHTML = text.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? ' '
      : `<span class="wd" aria-hidden="true">${[...w].map((c) => `<span class="ch">${esc(c)}</span>`).join('')}</span>`)).join('');
    const chars = el.querySelectorAll('.ch');
    if (reduced || inkSeen.has(el)) return;
    gsap.set(chars, { opacity: 0, filter: 'blur(14px)', y: '0.35em', scale: 1.18 });
    const reveal = () => {
        if (inkSeen.has(el)) return;
        inkSeen.add(el);
        const disp = { s: 36 };
        const map = document.getElementById('ink-disp');
        el.style.filter = 'url(#ink)';
        gsap.to(disp, { s: 0, duration: 1.4, ease: 'power2.out', onUpdate: () => map.setAttribute('scale', disp.s.toFixed(1)), onComplete: () => { el.style.filter = ''; } });
        gsap.to(chars, { opacity: 1, filter: 'blur(0px)', y: 0, scale: 1, duration: 1.1, ease: 'power3.out', stagger: { each: 0.035, from: 'start' } });
    };
    // onLeave : si l'on arrive directement plus bas (lien, rechargement), le titre est quand même révélé
    inkSTs.push(ScrollTrigger.create({ trigger: el, start: 'top 88%', end: 'bottom top', onEnter: reveal, onLeave: reveal, onEnterBack: reveal }));
  });
}

// ---------- Annotations dessinées à la main ----------
let notes = []; let noteSTs = [];
function annotateAll() {
  notes.forEach((a) => a.remove()); notes = [];
  noteSTs.forEach((st) => st.kill()); noteSTs = [];
  document.querySelectorAll('mark.rn').forEach((el) => {
    const type = el.dataset.rn || 'underline';
    const onBlue = !!el.closest('.galerie, .manifeste');
    const a = annotate(el, {
      type, multiline: true, iterations: 2, padding: type === 'circle' ? 6 : 3, strokeWidth: type === 'highlight' ? 1 : 2.2,
      color: type === 'highlight' ? (onBlue ? 'rgba(229,127,37,.55)' : 'rgba(229,127,37,.35)') : '#E57F25',
      animate: !reduced, animationDuration: 900,
    });
    notes.push(a);
    let shown = false; const show = () => { if (!shown) { shown = true; a.show(); } };
    noteSTs.push(ScrollTrigger.create({ trigger: el, start: 'top 80%', end: 'bottom top', onEnter: show, onLeave: show, onEnterBack: show }));
  });
}

// ---------- Scroll : modes de la scène, plongée, œuvres, chapitres ----------
let introST; let atelierST; let stepSTs = [];
const setMode = () => {
  if (!stage) return;
  if (introST?.isActive) stage.setMode('intro');
  else if (atelierST?.isActive) stage.setMode('atelier');
  else stage.setMode('off');
};

function bindSteps() {
  stepSTs.forEach((s) => s.kill());
  const steps = [...document.querySelectorAll('.work-step')];
  stepSTs = steps.map((el, i) => ScrollTrigger.create({
    trigger: el, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => {
      const p = self.progress;
      stage?.setArt(i, p);
      const cartel = el.querySelector('.cartel');
      cartel.classList.toggle('is-on', p > 0.06 && p < 0.95);
      const d = Math.min(1, Math.max(0, (p - 0.06) / 0.66));
      const spans = el.querySelectorAll('.stages span');
      spans[0].classList.toggle('on', d > 0.02);
      spans[1].classList.toggle('on', d > 0.3);
      spans[2].classList.toggle('on', d > 0.56);
      if (d >= 0.98) recordStroke(`work-${heroes[i].slug}`, heroes[i].color);
    },
    onToggle: (self) => { if (!self.isActive) { el.querySelector('.cartel').classList.remove('is-on'); if (!stepSTs.some((s) => s.isActive)) stage?.setArt(-1, 0); } },
  }));
  if (reduced || !stage) steps.forEach((el) => { el.querySelector('.cartel').classList.add('is-on'); el.querySelectorAll('.stages span').forEach((s) => s.classList.add('on')); });
}

function setupScroll() {
  introST = ScrollTrigger.create({ trigger: '#geste', start: 'top bottom', endTrigger: '#plongee', end: 'bottom top', onToggle: setMode });
  atelierST = ScrollTrigger.create({ trigger: '#atelier', start: 'top bottom', end: 'bottom top', onToggle: setMode });

  ScrollTrigger.create({
    trigger: '#plongee', start: 'top bottom', end: 'bottom bottom',
    onUpdate: (self) => {
      const p = self.progress;
      if (p > 0.02 && stage && !stage.introDone) stage.finishIntro();
      stage?.setDive(p);
      const sticky = $('.plongee-sticky');
      sticky.style.opacity = Math.min(1, Math.max(0, (p - 0.66) / 0.1));
      const lit = Math.floor(Math.min(1, Math.max(0, (p - 0.7) / 0.25)) * quoteWords.length);
      quoteWords.forEach((w, i) => w.classList.toggle('on', reduced || i < lit));
      $('#top').classList.toggle('on-light', p < 0.5);
    },
  });
  bindSteps();
  setMode();
  inkify();
  annotateAll();

  // en-tête : fond après l'ouverture, clair/sombre selon la section
  ScrollTrigger.create({ start: () => window.innerHeight * 0.9, end: 'max', onToggle: (s) => $('#top').classList.toggle('is-solid', s.isActive) });
  ['#artiste', '#visite'].forEach((sel) => ScrollTrigger.create({
    trigger: sel, start: 'top 60px', end: 'bottom 60px',
    onToggle: (s) => $('#top').classList.toggle('on-light', s.isActive),
  }));

  // le menu indique la partie du site où l'on se trouve
  const navLinks = [...document.querySelectorAll('#top-nav a[data-nav]')];
  navLinks.forEach((a) => ScrollTrigger.create({
    trigger: '#' + a.dataset.nav, start: 'top 45%', end: 'bottom 45%',
    onToggle: (st) => { if (st.isActive) navLinks.forEach((x) => (x === a ? x.setAttribute('aria-current', 'location') : x.removeAttribute('aria-current'))); else if (!navLinks.some((x) => x !== a && x.hasAttribute('aria-current'))) a.removeAttribute('aria-current'); },
  }));

  // chiffres du manifeste
  document.querySelectorAll('.stat-num').forEach((el) => {
    const to = Number(el.dataset.count); const suf = el.dataset.suffix || '';
    if (reduced) { el.textContent = to + suf; return; }
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 85%', once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v) + suf; } }),
    });
  });

  // la route des quinze pays se trace au défilement
  let routeST = null;
  const route = () => {
    routeST?.kill();
    const line = document.querySelector('.route-line');
    if (!line) return;
    const len = line.getTotalLength();
    line.style.strokeDasharray = len;
    line.style.strokeDashoffset = reduced ? 0 : len;
    const stops = [...document.querySelectorAll('#route .stop')];
    if (reduced) { stops.forEach((s) => s.setAttribute('opacity', 1)); return; }
    routeST = ScrollTrigger.create({
      trigger: '#route', start: 'top 80%', end: 'bottom 35%', scrub: true,
      onUpdate: (self) => {
        line.style.strokeDashoffset = len * (1 - self.progress);
        stops.forEach((s, i) => s.setAttribute('opacity', self.progress >= i / (stops.length - 1) - 0.02 ? 1 : 0.15));
      },
    });
  };
  route();
  onLang(() => route());

  // « fondamentalement gris » : la couleur s'éteint le temps de la citation
  ScrollTrigger.create({
    trigger: '#grey-quote', start: 'top 70%', end: 'bottom 30%',
    onToggle: (s) => $('#artiste').classList.toggle('is-grey', s.isActive),
  });

  // votre tableau se peint à l'arrivée sur le chapitre 7
  let painted = 0;
  ScrollTrigger.create({
    trigger: '#tableau', start: 'top 75%',
    onEnter: () => { painted++; paintTableau(tableauCanvas, { animate: !reduced }); },
    onEnterBack: () => { if (painted) paintTableau(tableauCanvas, { animate: false }); },
  });
  paintTableau(tableauCanvas, { animate: false });
}

boot();
