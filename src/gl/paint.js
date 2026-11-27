// Peinture au pinceau sur un canvas 2D : poils, charge de peinture, brosse sèche en fin de geste, coulures.
// Sert pour la tache d'ouverture (texture WebGL) et pour « Votre tableau » (chapitre 7).

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mixC = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// Un pinceau plat fait de poils. Chaque poil a sa position dans la largeur, sa nuance et sa vitesse de séchage.
export class FlatBrush {
  constructor({ width, color, bristles = 140, seed = 7, dryness = 0.5 }) {
    const r = rng(seed);
    const base = hexToRgb(color);
    const dark = mixC(base, [6, 10, 30], 0.35);
    const light = mixC(base, [255, 255, 255], 0.22);
    this.width = width;
    this.hairs = Array.from({ length: bristles }, (_, i) => {
      const t = i / (bristles - 1) - 0.5;
      const tone = r();
      return {
        off: t + (r() - 0.5) * (1.6 / bristles),
        w: (width / bristles) * (1.4 + r() * 2.2),
        col: tone < 0.18 ? dark : tone > 0.86 ? light : mixC(base, tone < 0.5 ? dark : light, r() * 0.35),
        // séchage : les poils des bords sèchent plus vite, ce qui donne une fin de geste « brosse sèche »
        dry: (0.35 + r() * 0.65) * (0.6 + Math.abs(t) * 1.4) * dryness,
        gap: r() * 6.28,
      };
    });
  }

  // Trace le segment p0 → p1 ; s ∈ [0, 1] est l'avancement du geste (charge restante).
  segment(ctx, p0, p1, s, pressure = 1) {
    const dx = p1.x - p0.x; const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len; const ny = dx / len;
    const W = this.width * pressure;
    ctx.lineCap = 'round';
    for (const h of this.hairs) {
      const load = clamp(1.15 - s * h.dry * 1.6, 0, 1);
      // brosse sèche : interruptions irrégulières quand le poil se vide
      const flicker = 0.5 + 0.5 * Math.sin(h.gap + s * 90);
      const a = load * (load < 0.35 ? 0.55 + 0.45 * flicker : 1);
      if (a < 0.03) continue;
      ctx.strokeStyle = `rgba(${h.col[0]},${h.col[1]},${h.col[2]},${(0.55 + 0.45 * a).toFixed(3)})`;
      ctx.lineWidth = h.w * (0.55 + 0.45 * a);
      ctx.beginPath();
      ctx.moveTo(p0.x + nx * h.off * W, p0.y + ny * h.off * W);
      ctx.lineTo(p1.x + nx * h.off * W, p1.y + ny * h.off * W);
      ctx.stroke();
    }
  }
}

// La tache d'ouverture : un grand coup de pinceau horizontal, ondulé, puis des coulures,
// puis le logo « en réserve » (on retire la peinture à l'endroit des lettres).
export class StainPainter {
  constructor({ width = 2048, height = 1024, color = '#0A3596', logo }) {
    this.W = width; this.H = height;
    this.paint = document.createElement('canvas');
    this.paint.width = width; this.paint.height = height;
    this.out = document.createElement('canvas');
    this.out.width = width; this.out.height = height;
    this.pctx = this.paint.getContext('2d');
    this.octx = this.out.getContext('2d');
    this.logo = logo;
    this.brush = new FlatBrush({ width: height * 0.56, color, bristles: 160, seed: 11, dryness: 0.85 });
    this.sheen = new FlatBrush({ width: height * 0.5, color: '#2457C8', bristles: 26, seed: 5, dryness: 1.3 });
    this.color = color;
    this.s = 0; this.last = null;
    this.drips = [0.22, 0.41, 0.6, 0.74].map((s, i) => ({ s, len: 0.07 + ((i * 37) % 10) / 80, w: 13 + (i % 3) * 6 }));
    this.dripT = 0; this.knock = 0;
    this.dirty = true;
  }

  // position de la tête du pinceau, en pixels du canvas
  head(s) {
    const e = s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2;
    return {
      x: this.W * (0.1 + 0.8 * e),
      y: this.H * (0.48 + 0.06 * Math.sin(s * Math.PI * 2.1 + 0.6)),
    };
  }

  // pinceau rond : la pointe attaque fine, le ventre s'écrase, la fin s'effile
  pressure(s) {
    const attack = 0.32 + 0.68 * Math.min(1, s / 0.22) ** 0.7;
    const release = 1 - 0.5 * Math.max(0, (s - 0.8) / 0.2) ** 1.4;
    return attack * release;
  }

  setStroke(s) {
    s = clamp(s, 0, 1);
    if (s <= this.s) return;
    const steps = Math.max(1, Math.ceil((s - this.s) * 260));
    let prev = this.last || this.head(this.s);
    for (let i = 1; i <= steps; i++) {
      const si = this.s + ((s - this.s) * i) / steps;
      const p = this.head(si);
      this.brush.segment(this.pctx, prev, p, si, this.pressure(si));
      if (si > 0.05 && si < 0.9) this.sheen.segment(this.pctx, prev, p, si * 0.8, 0.9);
      prev = p;
    }
    this.last = prev; this.s = s; this.dirty = true;
  }

  setDrips(t) {
    t = clamp(t, 0, 1);
    if (t <= this.dripT) return;
    const ctx = this.pctx;
    ctx.fillStyle = this.color;
    for (const d of this.drips) {
      const h = this.head(d.s);
      const x = h.x;
      const top = h.y + this.brush.width * this.pressure(d.s) * 0.36;
      const y = top + d.len * this.H * Math.pow(t, 0.7);
      ctx.beginPath();
      ctx.moveTo(x - d.w * 0.8, top - 30);
      ctx.quadraticCurveTo(x - d.w * 0.45, top, x - d.w * 0.32, y);
      ctx.arc(x, y, d.w * 0.5, Math.PI, 0, true);
      ctx.quadraticCurveTo(x + d.w * 0.45, top, x + d.w * 0.8, top - 30);
      ctx.closePath();
      ctx.fill();
    }
    this.dripT = t; this.dirty = true;
  }

  setKnock(a) {
    a = clamp(a, 0, 1);
    if (Math.abs(a - this.knock) < 0.002 && !this.dirty) return;
    this.knock = a; this.dirty = true;
  }

  // Rectangle du logo dans le canvas, centré sur la tache.
  logoRect() {
    const w = this.W * 0.58; const h = w * (238 / 1024);
    const c = this.head(0.5);
    return { x: this.W / 2 - w / 2, y: c.y - h / 2 - this.H * 0.005, w, h };
  }

  compose() {
    if (!this.dirty) return false;
    const o = this.octx;
    o.globalCompositeOperation = 'source-over';
    o.clearRect(0, 0, this.W, this.H);
    o.drawImage(this.paint, 0, 0);
    if (this.knock > 0 && this.logo) {
      const r = this.logoRect();
      o.globalCompositeOperation = 'destination-out';
      o.globalAlpha = this.knock;
      o.drawImage(this.logo, r.x, r.y, r.w, r.h);
      o.globalAlpha = 1;
      o.globalCompositeOperation = 'source-over';
    }
    this.dirty = false;
    return true;
  }

  finishNow() {
    this.setStroke(1); this.setDrips(1); this.setKnock(1); this.compose();
  }
}
