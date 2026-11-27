// « Votre visite est devenue un tableau » : chaque moment clé du parcours laisse une touche.
import { FlatBrush, rng } from '../gl/paint.js';
import { t, getLang } from '../i18n.js';

const strokes = [];
const seen = new Set();

export function recordStroke(key, color) {
  if (seen.has(key)) return;
  seen.add(key);
  strokes.push({ key, color });
}

function drawToile(ctx, W, H) {
  ctx.fillStyle = '#EEE6D8';
  ctx.fillRect(0, 0, W, H);
  const r = rng(99);
  ctx.globalAlpha = 0.06;
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = r() > 0.5 ? '#8a7a60' : '#ffffff';
    const x = r() * W; const y = r() * H;
    ctx.fillRect(x, y, 1 + r() * 2, 1);
  }
  ctx.globalAlpha = 1;
}

// Composition : touches réparties en éventail, chacune avec sa trajectoire, puis la signature.
export function paintTableau(canvas, { animate = true } = {}) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width; const H = canvas.height;
  drawToile(ctx, W, H);
  const list = strokes.length ? strokes : [{ key: 'intro', color: '#0B3EA8' }];
  const r = rng(list.length * 31 + list.map((s) => s.color).join('').length);
  const plans = list.map((s, i) => {
    const y0 = H * (0.15 + 0.7 * r());
    const amp = H * (0.05 + 0.12 * r());
    const x0 = W * (0.04 + 0.2 * r());
    const x1 = W * (0.7 + 0.26 * r());
    const tilt = (r() - 0.5) * H * 0.3;
    const width = H * (i === 0 ? 0.34 : 0.1 + 0.16 * r());
    const brush = new FlatBrush({ width, color: s.color, bristles: 70, seed: 3 + i * 17, dryness: 0.9 + r() * 0.6 });
    const ph = r() * 6.28;
    const path = (u) => ({ x: x0 + (x1 - x0) * u, y: y0 + tilt * u + amp * Math.sin(u * Math.PI * 1.6 + ph) });
    return { brush, path };
  });

  const sign = () => {
    ctx.fillStyle = '#111114';
    ctx.font = `${Math.round(H * 0.07)}px "Nanum Brush Script", cursive`;
    ctx.textAlign = 'right';
    ctx.fillText('Jacobleu Art Gallery', W * 0.95, H * 0.9);
    ctx.font = `600 ${Math.round(H * 0.022)}px Manrope, sans-serif`;
    const d = new Date();
    ctx.fillText(`${t('visit.sign')} · ${d.toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'fr-FR')}`, W * 0.95, H * 0.95);
  };

  const STEPS = 90;
  if (!animate) {
    for (const p of plans) {
      let prev = p.path(0);
      for (let k = 1; k <= STEPS; k++) { const u = k / STEPS; const q = p.path(u); p.brush.segment(ctx, prev, q, u); prev = q; }
    }
    sign();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let i = 0; let k = 0; let prev = plans[0].path(0);
    const step = () => {
      for (let n = 0; n < 6 && i < plans.length; n++) {
        k++;
        const u = k / STEPS; const q = plans[i].path(u);
        plans[i].brush.segment(ctx, prev, q, u);
        prev = q;
        if (k >= STEPS) { i++; k = 0; if (i < plans.length) prev = plans[i].path(0); }
      }
      if (i < plans.length) requestAnimationFrame(step); else { sign(); resolve(); }
    };
    requestAnimationFrame(step);
  });
}

export function initTableauActions(canvas) {
  const dl = document.getElementById('dl-tableau');
  const share = document.getElementById('share-tableau');
  dl.addEventListener('click', () => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ma-visite-jacobleu-art-gallery.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  });
  if (navigator.canShare) {
    share.hidden = false;
    share.addEventListener('click', () => {
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'ma-visite-jacobleu.png', { type: 'image/png' });
        try {
          if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Jacobleu Art Gallery', text: t('visit.sign') });
          else await navigator.share({ title: 'Jacobleu Art Gallery', url: location.href });
        } catch { /* partage annulé */ }
      }, 'image/png');
    });
  }
}
