// Le curseur laisse une trace de pinceau très légère qui sèche puis disparaît (ordinateur seulement).
export function initTrail(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0; let h = 0; let last = null; let active = false; let idle = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const p = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (last) {
      const v = Math.min(1, Math.hypot(p.x - last.x, p.y - last.y) / 60);
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = `rgba(11, 62, 168, ${0.05 + 0.03 * (2 - Math.abs(i))})`;
        ctx.lineWidth = 3 + (1 - v) * 4;
        ctx.beginPath();
        ctx.moveTo(last.x + i * 2.2, last.y + i * 1.4);
        ctx.lineTo(p.x + i * 2.2, p.y + i * 1.4);
        ctx.stroke();
      }
    }
    last = p; active = true; idle = 0;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { last = null; });
  return (dt) => {
    if (!active) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 1.6)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    idle += dt;
    if (idle > 2) { ctx.clearRect(0, 0, w, h); active = false; }
  };
}
