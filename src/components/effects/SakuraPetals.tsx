import { useEffect, useRef } from 'react';
import { getDeviceTier, prefersReducedMotion } from '@/utils';

/**
 * Sakura petals on ONE canvas.
 * Why canvas: DOM petals (Sakura.js etc.) mean dozens of animated, gradient-filled
 * nodes → layout/paint work every frame. Here petals are pre-rendered once into
 * tiny sprites and blitted with drawImage → very cheap, even on weak phones.
 * Pauses when the tab is hidden. Listen for `window.dispatchEvent(new Event('petal-burst'))`
 * to shower extra petals (used when she says YES).
 */

type Sprite = HTMLCanvasElement;
interface Petal {
  x: number; y: number; s: number;      // position, size
  vy: number; sway: number; swaySpd: number; phase: number;
  rot: number; vr: number; flip: number; flipSpd: number;
  sprite: Sprite; alpha: number; temp: boolean;
}

const PALETTE: [string, string][] = [
  ['#f2b6c3', '#c9506f'],  // rose
  ['#e58aa0', '#9e1b3b'],  // deep rose
  ['#f7d3db', '#d98aa0'],  // blush
  ['#ecd49c', '#b98f45'],  // antique gold (rare)
];

function makeSprite([light, deep]: [string, string]): Sprite {
  const c = document.createElement('canvas');
  const S = 48;
  c.width = S; c.height = S;
  const g = c.getContext('2d')!;
  g.translate(S / 2, S / 2);
  const r = S * 0.44;
  const grad = g.createLinearGradient(0, r, 0, -r);
  grad.addColorStop(0, deep);
  grad.addColorStop(0.55, light);
  grad.addColorStop(1, light);
  g.fillStyle = grad;
  // sakura petal: pointed base, notched tip
  g.beginPath();
  g.moveTo(0, r);
  g.bezierCurveTo(r * 0.95, r * 0.3, r * 0.85, -r * 0.85, r * 0.14, -r);
  g.lineTo(0, -r * 0.76);
  g.lineTo(-r * 0.14, -r);
  g.bezierCurveTo(-r * 0.85, -r * 0.85, -r * 0.95, r * 0.3, 0, r);
  g.closePath();
  g.fill();
  // faint centre vein
  g.strokeStyle = 'rgba(255,255,255,.35)';
  g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, r * 0.8); g.lineTo(0, -r * 0.5); g.stroke();
  return c;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function SakuraPetals() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const tier = getDeviceTier();
    const base = prefersReducedMotion ? 6 : tier === 'high' ? 26 : tier === 'mid' ? 16 : 9;
    const dprCap = tier === 'high' ? 2 : 1.5;
    const sprites = PALETTE.map(makeSprite);

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const make = (fromTop: boolean, temp = false): Petal => {
      const gold = Math.random() < (temp ? 0.25 : 0.06);
      const sprite = gold ? sprites[3] : sprites[Math.floor(rnd(0, 3))];
      return {
        x: rnd(-40, w + 40),
        y: fromTop ? rnd(-80, -20) : rnd(-20, h),
        s: rnd(11, 22) * (w < 500 ? 0.85 : 1),
        vy: rnd(28, 62) * (temp ? 1.7 : 1),          // px / second
        sway: rnd(14, 42), swaySpd: rnd(0.5, 1.2), phase: rnd(0, 6.28),
        rot: rnd(0, 6.28), vr: rnd(-1.1, 1.1),
        flip: rnd(0, 6.28), flipSpd: rnd(1.2, 2.6),
        sprite, alpha: rnd(0.55, 0.95), temp,
      };
    };

    const petals: Petal[] = Array.from({ length: base }, () => make(false));

    const burst = () => {
      const n = prefersReducedMotion ? 10 : tier === 'low' ? 30 : 60;
      for (let i = 0; i < n && petals.length < base + 90; i++) {
        const p = make(true, true);
        p.y = rnd(-h * 0.5, -10);                      // staggered rain
        petals.push(p);
      }
    };
    window.addEventListener('petal-burst', burst);

    let raf = 0, last = performance.now(), t = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now; t += dt;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.flip += p.flipSpd * dt;
        const x = p.x + Math.sin(t * p.swaySpd + p.phase) * p.sway;
        if (p.y > h + 30) {
          if (p.temp) { petals.splice(i, 1); continue; }
          Object.assign(p, make(true));
          continue;
        }
        const sx = Math.abs(Math.cos(p.flip)) * 0.75 + 0.25; // tumbling illusion
        ctx.globalAlpha = p.alpha;
        ctx.setTransform(dpr * Math.cos(p.rot) * sx, dpr * Math.sin(p.rot) * sx,
                         -dpr * Math.sin(p.rot), dpr * Math.cos(p.rot),
                         x * dpr, p.y * dpr);
        ctx.drawImage(p.sprite, -p.s / 2, -p.s / 2, p.s, p.s);
      }
      raf = requestAnimationFrame(frame);
    };

    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    document.addEventListener('visibilitychange', onVis);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('petal-burst', burst);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: 4, pointerEvents: 'none' }}
    />
  );
}
