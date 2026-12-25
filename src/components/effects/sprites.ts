/** Pre-rendered, shaded sprites (drawn once on small canvases, reused everywhere). */
const mk = (w: number, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export const REDS: [string, string][] = [['#c0263f', '#5c0a1a'], ['#a31a33', '#4a0613'], ['#d23a52', '#6d0c1d'], ['#8c1429', '#3d0510']];

/** A single velvety rose petal: dark at the base, lighter curled rim, faint veins. */
export function petalSprite([light, deep]: [string, string]) {
  const c = mk(64), g = c.getContext('2d')!; g.translate(32, 32);
  const r = 28;
  const path = () => {
    g.beginPath(); g.moveTo(0, r);
    g.bezierCurveTo(r * 1.05, r * 0.45, r * 1.0, -r * 0.8, r * 0.2, -r);
    g.quadraticCurveTo(0, -r * 0.9, -r * 0.2, -r);
    g.bezierCurveTo(-r * 1.0, -r * 0.8, -r * 1.05, r * 0.45, 0, r); g.closePath();
  };
  const grad = g.createLinearGradient(0, r, 0, -r);
  grad.addColorStop(0, deep); grad.addColorStop(0.55, light); grad.addColorStop(1, light);
  path(); g.fillStyle = grad; g.fill();
  g.save(); path(); g.clip();
  g.strokeStyle = 'rgba(30,0,8,.22)'; g.lineWidth = 0.8;
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(0, r * 0.9); g.quadraticCurveTo(i * r * 0.18, 0, i * r * 0.3, -r * 0.9); g.stroke(); }
  const rim = g.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.1);
  rim.addColorStop(0, 'rgba(255,255,255,0)'); rim.addColorStop(1, 'rgba(255,170,170,.30)');
  g.fillStyle = rim; g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
  g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.ellipse(-r * 0.3, -r * 0.3, r * 0.2, r * 0.5, 0.4, 0, 7); g.fill();
  g.restore();
  return c;
}

/** Whole rose seen from above: five layered rings of petals with depth shadows. */
export function roseHeadSprite(S = 128) {
  const c = mk(S), g = c.getContext('2d')!; g.translate(S / 2, S / 2);
  const R = S * 0.46;
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = S * 0.05; g.fillStyle = '#3d0510';
  g.beginPath(); g.arc(0, 0, R * 0.96, 0, 7); g.fill(); g.shadowBlur = 0;
  const rings = [{ n: 7, len: 1, w: 0.55, off: 0 }, { n: 6, len: 0.8, w: 0.5, off: 0.45 }, { n: 5, len: 0.6, w: 0.46, off: 0.2 }, { n: 4, len: 0.42, w: 0.42, off: 0.7 }, { n: 3, len: 0.26, w: 0.4, off: 0.1 }];
  const mid = ['#6a0f21', '#780f25', '#86152b', '#8f172d', '#9c1c35'], out = ['#a8203a', '#b22741', '#ba2d46', '#c2344c', '#c93a52'];
  rings.forEach((rg, ri) => {
    for (let i = 0; i < rg.n; i++) {
      g.save(); g.rotate((i / rg.n) * Math.PI * 2 + rg.off);
      const len = R * rg.len * 0.98, w = R * rg.w;
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = S * 0.03; g.shadowOffsetY = S * 0.008;
      const gr = g.createLinearGradient(0, 0, 0, -len);
      gr.addColorStop(0, '#3a0410'); gr.addColorStop(0.45, mid[ri]); gr.addColorStop(1, out[ri]);
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0);
      g.bezierCurveTo(w, -len * 0.1, w * 1.05, -len * 0.88, 0, -len);
      g.bezierCurveTo(-w * 1.05, -len * 0.88, -w, -len * 0.1, 0, 0); g.fill();
      g.shadowBlur = 0; g.shadowOffsetY = 0;
      g.strokeStyle = 'rgba(255,160,165,.22)'; g.lineWidth = S * 0.008;
      g.beginPath(); g.moveTo(-w * 0.8, -len * 0.7); g.bezierCurveTo(-w * 0.6, -len * 0.98, w * 0.6, -len * 0.98, w * 0.8, -len * 0.7); g.stroke();
      g.restore();
    }
  });
  g.strokeStyle = 'rgba(25,0,6,.75)'; g.lineWidth = S * 0.014; g.beginPath();
  for (let a = 0; a < 10; a += 0.2) { const rr = a * S * 0.0052; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.stroke();
  return c;
}

/** Long-stem rose, side view: cupped bloom, calyx, thorns, two-three leaves. */
export function roseStemSprite(variant = 0) {
  const W = 160, H = 440, c = mk(W, H), g = c.getContext('2d')!;
  const sway = [-14, 10, -6, 16][variant % 4], cx = W / 2;
  const top = { x: cx, y: 100 }, bot = { x: cx + sway, y: H - 4 }, ctl = { x: cx - sway * 1.6, y: (100 + H) / 2 };
  const pt = (t: number) => ({ x: (1 - t) ** 2 * top.x + 2 * (1 - t) * t * ctl.x + t * t * bot.x, y: (1 - t) ** 2 * top.y + 2 * (1 - t) * t * ctl.y + t * t * bot.y });

  // stem
  g.lineCap = 'round'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 6;
  const sg = g.createLinearGradient(0, 100, 0, H); sg.addColorStop(0, '#34733f'); sg.addColorStop(1, '#14341e');
  g.strokeStyle = sg; g.lineWidth = 9; g.beginPath(); g.moveTo(top.x, top.y); g.quadraticCurveTo(ctl.x, ctl.y, bot.x, bot.y); g.stroke(); g.shadowBlur = 0;
  g.strokeStyle = 'rgba(190,235,175,.28)'; g.lineWidth = 2; g.beginPath(); g.moveTo(top.x - 2, top.y); g.quadraticCurveTo(ctl.x - 2, ctl.y, bot.x - 2, bot.y); g.stroke();
  // thorns
  g.fillStyle = '#1c3d24';
  [[0.3, 1], [0.5, -1], [0.7, 1], [0.86, -1]].forEach(([t, d]) => { const p = pt(t); g.beginPath(); g.moveTo(p.x, p.y - 4); g.lineTo(p.x + d * 9, p.y - 10); g.lineTo(p.x, p.y + 3); g.fill(); });
  // leaves
  const leaf = (t: number, dir: number, len: number) => {
    const p = pt(t); g.save(); g.translate(p.x, p.y); g.scale(dir, 1); g.rotate(-0.75);
    const lg = g.createLinearGradient(0, 0, len, 0); lg.addColorStop(0, '#1c4a2a'); lg.addColorStop(1, '#43914f');
    g.fillStyle = lg; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 4;
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.3, -len * 0.34, len * 0.75, -len * 0.3, len, 0); g.bezierCurveTo(len * 0.75, len * 0.3, len * 0.3, len * 0.34, 0, 0); g.fill();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(12,38,18,.65)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.95, 0); g.stroke();
    g.restore();
  };
  leaf(0.34, 1, 62); leaf(0.55, -1, 56); leaf(0.76, 1, 46);

  // calyx (green sepals under the bloom)
  g.fillStyle = '#2a5e34';
  [-1.15, -0.6, 0, 0.6, 1.15].forEach((a) => { g.save(); g.translate(cx, 92); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(8, 20, 0, 38); g.quadraticCurveTo(-8, 20, 0, 0); g.fill(); g.restore(); });

  // bloom
  const bx = cx, by = 60;
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10;
  g.fillStyle = '#45060f';
  g.beginPath(); g.ellipse(bx - 26, by - 4, 26, 42, -0.28, 0, 7); g.fill();
  g.beginPath(); g.ellipse(bx + 26, by - 4, 26, 42, 0.28, 0, 7); g.fill();
  g.shadowBlur = 0;
  const body = g.createRadialGradient(bx - 14, by - 14, 6, bx, by + 8, 58);
  body.addColorStop(0, '#cf3a52'); body.addColorStop(0.5, '#9c1a30'); body.addColorStop(1, '#4d0714');
  g.fillStyle = body; g.beginPath(); g.ellipse(bx, by + 10, 46, 48, 0, 0, 7); g.fill();
  // overlapping wrapped petals
  const wrap = (x: number, rot: number, col1: string, col2: string) => {
    g.save(); g.translate(bx + x, by + 12); g.rotate(rot);
    const pg = g.createLinearGradient(0, -44, 0, 44); pg.addColorStop(0, col1); pg.addColorStop(1, col2);
    g.fillStyle = pg; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 6;
    g.beginPath(); g.moveTo(0, 44); g.bezierCurveTo(30, 30, 34, -24, 8, -40); g.bezierCurveTo(-6, -44, -20, -30, -22, -4); g.bezierCurveTo(-24, 26, -10, 40, 0, 44); g.fill();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,165,170,.25)'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(8, -40); g.bezierCurveTo(-6, -44, -20, -30, -22, -4); g.stroke();
    g.restore();
  };
  wrap(-18, -0.12, '#c32b45', '#6a0c1d'); wrap(20, 0.14, '#b52540', '#5e0a1a'); wrap(0, 0, '#d63e56', '#7d1226');
  // opening at the top with inner spiral
  g.fillStyle = '#5a0a18'; g.beginPath(); g.ellipse(bx, by - 28, 30, 12, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(20,0,5,.8)'; g.lineWidth = 1.6; g.beginPath();
  for (let a = 0; a < 11; a += 0.25) { const rr = a * 2.1; g.lineTo(bx + Math.cos(a) * rr * 1.25, by - 28 + Math.sin(a) * rr * 0.45); } g.stroke();
  g.strokeStyle = 'rgba(255,175,180,.35)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(bx, by - 28, 30, 12, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  return c;
}

export function heartSprite() {
  const c = mk(48), g = c.getContext('2d')!; g.translate(24, 26);
  const grad = g.createLinearGradient(0, -18, 0, 20); grad.addColorStop(0, '#d23a52'); grad.addColorStop(1, '#7f1124');
  g.fillStyle = grad; g.beginPath();
  g.moveTo(0, 18); g.bezierCurveTo(-26, -2, -14, -24, 0, -10); g.bezierCurveTo(14, -24, 26, -2, 0, 18); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(-8, -8, 5, 3, -0.6, 0, 7); g.fill();
  return c;
}

export function bokehSprite() {
  const c = mk(48), g = c.getContext('2d')!;
  const r = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  r.addColorStop(0, 'rgba(230,208,162,.55)'); r.addColorStop(0.45, 'rgba(230,208,162,.18)'); r.addColorStop(1, 'rgba(230,208,162,0)');
  g.fillStyle = r; g.fillRect(0, 0, 48, 48);
  return c;
}
