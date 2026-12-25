import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useLangStore } from '@/store';
import { usePlayerStore } from '@/store/player';
import { NAME } from '@/constants';
import { TAP_TO_OPEN } from '@/constants/love';
import { prefersReducedMotion } from '@/utils';
import { REDS, petalSprite } from '@/components/effects/sprites';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * A real envelope, built in CSS 3-D and sequenced with GSAP — one thing moves at a time:
 *   tap → the wax seal swells and cracks → the flap hinges open on its top edge
 *       → the letter slides up out of the pocket → it comes forward and settles in the middle
 *       → a held beat on her name → the whole thing dissolves into the page.
 * The tap also starts the music (browsers only allow audio after a gesture).
 */
export function EnvelopeIntro({ onDone }: { onDone: () => void }) {
  const lang = useLangStore((s) => s.lang);
  const root = useRef<HTMLDivElement>(null);
  const env = useRef<HTMLDivElement>(null);
  const flap = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLDivElement>(null);
  const seal = useRef<HTMLImageElement>(null);
  const fsh = useRef<SVGSVGElement>(null);
  const shade = useRef<HTMLSpanElement>(null);
  const hint = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const phase = useRef<'idle' | 'busy' | 'read' | 'leaving'>('idle');
  const spawn = useRef({ shards: () => {}, petals: () => {} });
  const leaveFn = useRef(() => {});
  const done = useRef(onDone); done.current = onDone;

  /* ── particles: wax shards when the seal cracks, petals when the letter rises ── */
  useEffect(() => {
    const c = cv.current!, ctx = c.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => { c.width = innerWidth * dpr; c.height = innerHeight * dpr; };
    resize(); addEventListener('resize', resize);
    const sprites = REDS.map(petalSprite);
    interface P { x: number; y: number; vx: number; vy: number; s: number; rot: number; vr: number; fl: number; fs: number; sp: HTMLCanvasElement | null; col: string; age: number; life: number; ph: number; g: number }
    const parts: P[] = [];
    let raf = 0, last = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.age += dt; if (p.age < 0) continue;
        const shard = !p.sp;
        p.vy += p.g * dt; p.vx *= 1 - 0.8 * dt; if (!shard && p.vy > 70) p.vy *= 1 - 1.5 * dt;
        p.x += (p.vx + (shard ? 0 : Math.sin(p.age * 2.2 + p.ph) * 22)) * dt; p.y += p.vy * dt;
        p.rot += p.vr * dt; p.fl += p.fs * dt;
        if (p.age > p.life || p.y > innerHeight + 40) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, p.age * 3, (p.life - p.age) / 0.9);
        const sx = shard ? 1 : Math.abs(Math.cos(p.fl)) * 0.7 + 0.3, co = Math.cos(p.rot), si = Math.sin(p.rot);
        ctx.setTransform(dpr * co * sx, dpr * si * sx, -dpr * si, dpr * co, p.x * dpr, p.y * dpr);
        if (shard) { ctx.fillStyle = p.col; ctx.beginPath(); ctx.moveTo(-p.s, -p.s * 0.4); ctx.lineTo(p.s * 0.8, -p.s * 0.7); ctx.lineTo(p.s * 0.4, p.s); ctx.closePath(); ctx.fill(); }
        else ctx.drawImage(p.sp!, -p.s / 2, -p.s / 2, p.s, p.s);
      }
      if (parts.length) raf = requestAnimationFrame(frame); else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    };
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const reduced = prefersReducedMotion;

    spawn.current.shards = () => {
      const r = seal.current!.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, cols = ['#c23a4f', '#8f1f36', '#e0707f', '#5e1224'];
      for (let i = 0; i < (reduced ? 6 : 20); i++) {
        const a = rnd(0, 6.28), sp = rnd(60, 220);
        parts.push({ x: cx + Math.cos(a) * r.width * 0.25, y: cy + Math.sin(a) * r.width * 0.25, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, s: rnd(2.5, 6), rot: rnd(0, 6), vr: rnd(-9, 9), fl: 0, fs: 0, sp: null, col: cols[i % 4], age: -rnd(0, 0.15), life: rnd(1.1, 1.8), ph: 0, g: 620 });
      }
      kick();
    };
    spawn.current.petals = () => {
      const r = letter.current!.getBoundingClientRect(), cx = r.left + r.width / 2;
      for (let i = 0; i < (reduced ? 6 : 20); i++) {
        const ang = -Math.PI / 2 + rnd(-0.9, 0.9), sp = rnd(180, 460);
        parts.push({ x: cx + rnd(-r.width * 0.4, r.width * 0.4), y: r.top + rnd(10, 60), vx: Math.cos(ang) * sp * 0.6, vy: Math.sin(ang) * sp, s: rnd(14, 30), rot: rnd(0, 6.28), vr: rnd(-2.5, 2.5), fl: rnd(0, 6), fs: rnd(2, 4.5), sp: sprites[i % sprites.length], col: '', age: -rnd(0, 0.6), life: rnd(3.5, 5), ph: rnd(0, 6.28), g: 150 });
      }
      kick();
    };
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); };
  }, []);

  /* ── the timeline ── */
  useEffect(() => {
    const k = prefersReducedMotion ? 0.5 : 1;
    const ctx = gsap.context(() => {
      gsap.set(seal.current, { xPercent: -50, yPercent: -50 });
      gsap.set(flap.current, { transformPerspective: 1200, transformOrigin: '50% 0%' });
      gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 1.4 * k, ease: 'power2.out' });
      gsap.set(env.current, { transformPerspective: 1500, transformOrigin: '50% 80%' });                          // lying on a table, tilted toward you
      gsap.fromTo(env.current, { y: 30, scale: 0.95, rotateX: 22 }, { y: 0, scale: 1, rotateX: 12, duration: 1.8 * k, ease: 'power3.out' });

      leaveFn.current = () => {
        if (phase.current === 'leaving') return;
        phase.current = 'leaving';
        gsap.to(root.current, { opacity: 0, duration: 1 * k, ease: 'power2.inOut', onComplete: () => done.current() });
      };
    });
    return () => ctx.revert();
  }, []);

  const start = () => {
    phase.current = 'busy';
    const k = prefersReducedMotion ? 0.5 : 1;
    const s = usePlayerStore.getState(); if (!s.playing) s.toggle();
    hint.current!.style.animation = 'none';   // the CSS pulse would otherwise override the fade
    gsap.to(hint.current, { opacity: 0, duration: 0.3 });

    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    tl.to(seal.current, { scale: 1.16, duration: 0.28 * k, ease: 'power2.out' })                                   // the seal swells…
      .add(() => spawn.current.shards())
      .to(seal.current, { scale: 0.3, rotation: -22, opacity: 0, duration: 0.3 * k, ease: 'power2.in' })          // …and cracks
      .to(flap.current, { rotateX: 180, duration: 1.15 * k }, '+=0.05')                                           // the flap hinges open
      .to(fsh.current, { opacity: 0, duration: 0.5 * k }, '<')
      .to(env.current, { rotateX: 0, duration: 1.6 * k, ease: 'power2.inOut' }, '<')                              // the envelope lays flat as it opens
      .set(flap.current, { zIndex: 1 }, '<+=' + 0.55 * k)                                                         // past halfway it falls behind the letter
      .to(letter.current, { yPercent: -66, duration: 1.2 * k, ease: 'power3.out' }, '>-0.15')                      // the letter slides out
      .to(shade.current, { opacity: 0.0, duration: 1.2 * k }, '<')
      .add(() => spawn.current.petals(), '<+=0.3')
      .add(() => {                                                                                                   // it comes forward and settles in the middle
        letter.current!.style.zIndex = '6';
        const r = letter.current!.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
        const sc = Math.min((vw * 0.86) / r.width, (vh * 0.62) / r.height, 2.3);
        gsap.to(letter.current, { x: `+=${vw / 2 - (r.left + r.width / 2)}`, y: `+=${vh * 0.47 - (r.top + r.height / 2)}`, scale: sc, duration: 1.3 * k, ease: 'power3.inOut' });
        gsap.to(env.current!.querySelectorAll('.env-back, .env-front, .env-flap, .env-contact'), { opacity: 0, y: 60, duration: 1 * k, ease: 'power2.in' });
        phase.current = 'read';
        gsap.delayedCall(3.2 * k, () => leaveFn.current());
      }, '>+0.25');
  };

  const onTap = () => { if (phase.current === 'idle') start(); else if (phase.current === 'read') leaveFn.current(); };
  const guard = (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } };

  return (
    <div ref={root} className="env-root" role="button" tabIndex={0} aria-label="Open the letter" onClick={onTap} onKeyDown={guard} style={{ opacity: 0 }}>
      <div className="env-wrap">
        <div className="env" ref={env}>
          <div className="env-contact" aria-hidden />
          <div className="env-back" />
          <div className="env-letter" ref={letter}>
            <span className="el-for">for</span>
            <span className="el-name">{NAME}</span>
            <span className="el-rule" />
            <svg className="el-heart" viewBox="0 0 24 24" aria-hidden><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.8 6.4 4.8c2.1 0 3.8 1.2 5.6 3.4 1.8-2.2 3.5-3.4 5.6-3.4 3.4 0 5.6 3.4 4 7C19.5 16.4 12 21 12 21z" fill="currentColor" /></svg>
            <span className="el-shade" ref={shade} aria-hidden />
          </div>

          {/* the pocket: three folded panels, each lit differently, with paper grain and a cast shadow where they overlap */}
          <svg className="env-front" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="pl" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stopColor="#7a2338" /><stop offset="1" stopColor="#4c1122" /></linearGradient>
              <linearGradient id="pr" x1="1" y1="0" x2="0" y2=".6"><stop offset="0" stopColor="#651b2e" /><stop offset="1" stopColor="#3d0d1b" /></linearGradient>
              <linearGradient id="pb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8b2a41" /><stop offset=".55" stopColor="#6d1d32" /><stop offset="1" stopColor="#521325" /></linearGradient>
              <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 .9  0 0 0 0 .85  0 0 0 .5 -.12" /></filter>
              <filter id="soft"><feGaussianBlur stdDeviation="2.2" /></filter>
              <clipPath id="pocket"><path d="M0,0 L153,110 L0,200Z M300,0 L147,110 L300,200Z M0,200 L150,106 L300,200Z" /></clipPath>
            </defs>
            <path d="M0,0 L153,110 L0,200Z" fill="url(#pl)" />
            <path d="M300,0 L147,110 L300,200Z" fill="url(#pr)" />
            <path d="M0,200 L150,106 L300,200" fill="none" stroke="#000" strokeOpacity=".55" strokeWidth="5" filter="url(#soft)" transform="translate(0,-1.5)" />
            <path d="M0,200 L150,106 L300,200Z" fill="url(#pb)" />
            <path d="M0,200 L150,106 L300,200" fill="none" stroke="#ffd9d9" strokeOpacity=".38" strokeWidth=".7" />
            <path d="M0,0 L153,110 M300,0 L147,110" stroke="#000" strokeOpacity=".28" strokeWidth=".6" fill="none" />
            <rect width="300" height="200" filter="url(#grain)" clipPath="url(#pocket)" style={{ mixBlendMode: 'overlay' }} opacity=".7" />
          </svg>

          {/* shadow the closed flap throws on the pocket */}
          <svg className="env-fshadow" ref={fsh} viewBox="0 0 300 112" preserveAspectRatio="none" aria-hidden>
            <defs><filter id="fsb" x="-10%" y="-10%" width="120%" height="140%"><feGaussianBlur stdDeviation="3.2" /></filter></defs>
            <path d="M0,2 L300,2 L150,116Z" fill="#000" fillOpacity=".6" filter="url(#fsb)" />
          </svg>

          <div className="env-flap" ref={flap}>
            <svg className="ef-face ef-out" viewBox="0 0 300 112" preserveAspectRatio="none" aria-hidden>
              <defs>
                <linearGradient id="fo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9a3049" /><stop offset=".7" stopColor="#7a2237" /><stop offset="1" stopColor="#661a2e" /></linearGradient>
                <clipPath id="ft"><path d="M0,0 L300,0 L150,112Z" /></clipPath>
              </defs>
              <path d="M0,0 L300,0 L150,112Z" fill="url(#fo)" />
              <rect width="300" height="112" filter="url(#grain)" clipPath="url(#ft)" style={{ mixBlendMode: 'overlay' }} opacity=".7" />
              <path d="M0,0 L150,112 L300,0" fill="none" stroke="#ffd9d9" strokeOpacity=".4" strokeWidth=".8" />
              <path d="M0,.4 L300,.4" stroke="#000" strokeOpacity=".3" strokeWidth=".8" />
            </svg>
            <svg className="ef-face ef-in" viewBox="0 0 300 112" preserveAspectRatio="none" aria-hidden>
              <defs>
                <linearGradient id="fi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e060d" /><stop offset=".35" stopColor="#3a1120" /><stop offset="1" stopColor="#4a1628" /></linearGradient>
                <pattern id="liner" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M4.5 0L9 4.5L4.5 9L0 4.5Z" fill="none" stroke="#e8c98a" strokeOpacity=".16" strokeWidth=".4" /></pattern>
              </defs>
              <path d="M0,0 L300,0 L150,112Z" fill="url(#fi)" />
              <path d="M0,0 L300,0 L150,112Z" fill="url(#liner)" />
              <path d="M0,0 L150,112 L300,0" fill="none" stroke="#ffd9d9" strokeOpacity=".25" strokeWidth=".8" />
            </svg>
          </div>
          <img ref={seal} className="env-seal" src="/images/seal-bow.png" alt="" draggable={false} />
        </div>
      </div>
      <div ref={hint} className="env-hint">
        <span className="env-hint-line" />
        <span>{TAP_TO_OPEN[lang]}</span>
      </div>
      <canvas ref={cv} aria-hidden className="env-cv" />
      <div aria-hidden className="bd-grain" style={{ zIndex: 11 }} />
    </div>
  );
}
