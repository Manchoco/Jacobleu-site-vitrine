// Traînée de pigment : derrière le curseur, l'encre s'étale en petites auréoles d'aquarelle
// (bleu du logo → orange → turquoise au fil du trajet), puis sèche et s'efface. Ordinateur seulement.
const INKS = [[4, 74, 171], [229, 127, 37], [8, 152, 159], [27, 47, 160]];

export function initTrail(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0; let h = 0; let last = null; let active = false; let idle = 0; let travelled = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const inkAt = (d) => {
    const t = (d / 700) % INKS.length;
    const i = Math.floor(t); const f = t - i;
    const a = INKS[i]; const b = INKS[(i + 1) % INKS.length];
    return a.map((v, k) => Math.round(v + (b[k] - v) * f));
  };

  const blot = (x, y, r, c, alpha) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${alpha * 0.55})`);
    g.addColorStop(0.72, `rgba(${c[0]},${c[1]},${c[2]},${alpha * 0.35})`);
    g.addColorStop(0.9, `rgba(${c[0]},${c[1]},${c[2]},${alpha * 0.6})`); // bord plus foncé, comme une auréole
    g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const p = { x: e.clientX, y: e.clientY };
    if (last) {
      const dx = p.x - last.x; const dy = p.y - last.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.floor(dist / 6));
      const speed = Math.min(1, dist / 50);
      for (let i = 1; i <= steps; i++) {
        travelled += dist / steps;
        const x = last.x + (dx * i) / steps + (Math.random() - 0.5) * 3;
        const y = last.y + (dy * i) / steps + (Math.random() - 0.5) * 3;
        blot(x, y, 7 + (1 - speed) * 9 + Math.random() * 3, inkAt(travelled), 0.22);
      }
      // de temps en temps, une goutte qui « bave » sur le côté
      if (Math.random() < 0.06) blot(p.x + (Math.random() - 0.5) * 26, p.y + (Math.random() - 0.5) * 26, 4 + Math.random() * 6, inkAt(travelled), 0.35);
    }
    last = p; active = true; idle = 0;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { last = null; });

  return (dt) => {
    if (!active) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 0.9)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    idle += dt;
    if (idle > 3.5) { ctx.clearRect(0, 0, w, h); active = false; }
  };
}
