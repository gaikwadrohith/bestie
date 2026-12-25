import { useEffect, useRef } from 'react';
import { getDeviceTier, prefersReducedMotion } from '@/utils';
import { REDS, petalSprite, roseHeadSprite, heartSprite, bokehSprite } from './sprites';

/**
 * Romantic particles on ONE canvas (sprites are drawn once, then blitted):
 *   • red rose petals tumbling down (3-D flip illusion, 3 depth layers)
 *   • a few whole rose heads
 *   • soft antique-gold bokeh specks (very subtle)
 *   • a tiny petal trail behind the cursor
 *   • on YES: a shower of petals + hearts rising from the card
 * Pauses when the tab is hidden. Trigger the YES moment with
 * window.dispatchEvent(new Event('petal-burst')).
 */
type Kind = 'fall' | 'burst' | 'rise' | 'trail' | 'bokeh';
interface Item {
  kind: Kind; x: number; y: number; s: number; vx: number; vy: number;
  sway: number; swaySpd: number; phase: number; rot: number; vr: number;
  flip: number; flipSpd: number; flat: boolean; sprite: HTMLCanvasElement;
  alpha: number; life: number; maxLife: number;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function RosePetals({ mode }: { mode: 'ambient' | 'burst' }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;

    const tier = getDeviceTier();
    const ambient = mode === 'ambient';   // ambient = a few slow petals behind the content; burst = the YES shower in front
    const base = !ambient ? 0 : prefersReducedMotion ? 4 : tier === 'high' ? 20 : tier === 'mid' ? 14 : 8;
    const bokehN = !ambient || prefersReducedMotion || tier === 'low' ? 0 : tier === 'high' ? 8 : 5;
    const dprCap = tier === 'high' ? 2 : 1.5;
    const petals = REDS.map(petalSprite), rose = roseHeadSprite(), heart = heartSprite(), bokeh = bokehSprite();

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const blank = (): Item => ({ kind: 'fall', x: 0, y: 0, s: 14, vx: 0, vy: 40, sway: 20, swaySpd: 1, phase: 0, rot: 0, vr: 0, flip: 0, flipSpd: 2, flat: false, sprite: petals[0], alpha: 1, life: 0, maxLife: 1 });

    const fall = (fromTop: boolean, kind: Kind = 'fall'): Item => {
      const z = Math.random() ** 0.8;                  // depth: 0 far … 1 near
      const head = kind === 'burst' && Math.random() < 0.13;
      const it = blank();
      it.kind = kind; it.flat = head;
      it.sprite = head ? rose : petals[Math.floor(rnd(0, petals.length))];
      it.s = head ? 16 + z * 18 : 9 + z * 21;
      it.x = rnd(-30, w + 30); it.y = fromTop ? rnd(-100, -20) : rnd(-20, h);
      it.vy = (20 + z * 52) * (kind === 'burst' ? 1.8 : 1);
      it.sway = rnd(10, 38); it.swaySpd = rnd(0.5, 1.2); it.phase = rnd(0, 6.28);
      it.rot = rnd(0, 6.28); it.vr = rnd(-1, 1) * (head ? 0.4 : 1.1);
      it.flip = rnd(0, 6.28); it.flipSpd = rnd(1.2, 2.8);
      it.alpha = kind === 'burst' ? 0.55 + z * 0.45 : 0.28 + z * 0.4;
      return it;
    };

    const items: Item[] = Array.from({ length: base }, () => fall(false));
    for (let i = 0; i < bokehN; i++) {
      const b = blank(); b.kind = 'bokeh'; b.flat = true; b.sprite = bokeh;
      b.s = rnd(18, 46); b.x = rnd(0, w); b.y = rnd(0, h); b.vy = -rnd(4, 11);
      b.swaySpd = rnd(0.4, 0.9); b.phase = rnd(0, 6.28); b.sway = rnd(6, 16); b.alpha = rnd(0.35, 0.7);
      items.push(b);
    }

    const burst = () => {
      const n = prefersReducedMotion ? 10 : tier === 'low' ? 30 : 80;
      for (let i = 0; i < n && items.length < base + bokehN + 200; i++) {
        const p = fall(true, 'burst'); p.y = rnd(-h * 0.6, -10); items.push(p);
      }
      const hn = prefersReducedMotion ? 4 : tier === 'low' ? 10 : 22;
      for (let i = 0; i < hn; i++) {                    // hearts rising from the card
        const it = blank(); it.kind = 'rise'; it.flat = true; it.sprite = heart;
        it.s = rnd(14, 30); it.x = w / 2 + rnd(-90, 90); it.y = h / 2 + rnd(-20, 70);
        it.vx = rnd(-18, 18); it.vy = -rnd(60, 150);
        it.sway = rnd(8, 22); it.swaySpd = rnd(0.8, 1.6); it.phase = rnd(0, 6.28);
        it.rot = rnd(-0.4, 0.4); it.alpha = rnd(0.7, 1); it.maxLife = it.life = rnd(2.2, 3.8);
        it.vr = 0; items.push(it);
      }
      wake();
    };
    window.addEventListener('petal-burst', burst);

    let raf = 0, last = performance.now(), t = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);

      for (let i = items.length - 1; i >= 0; i--) {
        const p = items[i];
        p.y += p.vy * dt; p.x += p.vx * dt; p.rot += p.vr * dt; p.flip += p.flipSpd * dt;
        if (p.kind === 'rise' || p.kind === 'trail') { p.life -= dt; if (p.life <= 0) { items.splice(i, 1); continue; } }
        if (p.kind === 'fall' && p.y > h + 30) { items[i] = fall(true); continue; }
        if (p.kind === 'burst' && p.y > h + 30) { items.splice(i, 1); continue; }
        if (p.kind === 'bokeh' && p.y < -30) { p.y = h + 30; p.x = rnd(0, w); }

        let a = p.alpha;
        if (p.kind === 'rise' || p.kind === 'trail') a *= Math.min(1, (p.life / p.maxLife) * 1.6);
        if (p.kind === 'bokeh') a *= 0.55 + 0.45 * Math.sin(t * p.swaySpd + p.phase);
        const x = p.x + (p.kind === 'trail' ? 0 : Math.sin(t * p.swaySpd + p.phase) * p.sway);
        const sx = p.flat ? 1 : Math.abs(Math.cos(p.flip)) * 0.75 + 0.25;   // tumbling illusion
        const c = Math.cos(p.rot), s = Math.sin(p.rot);
        ctx.globalAlpha = a;
        ctx.setTransform(dpr * c * sx, dpr * s * sx, -dpr * s, dpr * c, x * dpr, p.y * dpr);
        ctx.drawImage(p.sprite, -p.s / 2, -p.s / 2, p.s, p.s);
      }
      raf = ambient || items.length ? requestAnimationFrame(frame) : 0;   // the burst layer sleeps when empty
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const onVis = () => { cancelAnimationFrame(raf); raf = 0; if (!document.hidden && (ambient || items.length)) wake(); };
    document.addEventListener('visibilitychange', onVis);
    if (ambient) wake();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize); window.removeEventListener('petal-burst', burst);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: mode === 'ambient' ? 1 : 20, pointerEvents: 'none' }} />;
}
