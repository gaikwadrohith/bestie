import { useRef, useEffect, type ReactNode } from 'react';
import { isTouchDevice, prefersReducedMotion } from '@/utils';

interface Props {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
  disabled?: boolean;
  /** how far (px) from the button the pull begins */
  radius?: number;
  /** 0–1, how much of the pointer offset the button follows */
  strength?: number;
}

/**
 * Magnetic button, rebuilt.
 * Old bugs: the button itself moved, so its hit-area slid out from under the
 * cursor (flicker); a CSS transition fought the per-event inline transform (lag);
 * the pull only worked while already hovering.
 * Now: a STATIC wrapper measures the pointer, a rAF spring eases the inner button,
 * and the pull starts a little before the cursor touches it.
 */
export function MagneticButton({
  children, className, onClick, style, disabled, radius = 80, strength = 0.32,
}: Props) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isTouchDevice || prefersReducedMotion || disabled) return;
    const wrap = wrapRef.current, btn = btnRef.current;
    if (!wrap || !btn) return;

    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const MAX = 14;

    const tick = () => {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      if (Math.abs(tx - cx) < 0.05 && Math.abs(ty - cy) < 0.05) {
        cx = tx; cy = ty; raf = 0;
        btn.style.transform = cx === 0 && cy === 0 ? '' : `translate3d(${cx}px,${cy}px,0)`;
        return;
      }
      btn.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      const mx = r.left + r.width / 2, my = r.top + r.height / 2;
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
      const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      if (Math.hypot(dx, dy) < radius) {
        let ox = (e.clientX - mx) * strength, oy = (e.clientY - my) * strength;
        const len = Math.hypot(ox, oy);
        if (len > MAX) { ox = (ox / len) * MAX; oy = (oy / len) * MAX; }
        tx = ox; ty = oy;
      } else { tx = 0; ty = 0; }
      kick();
    };
    const reset = () => { tx = 0; ty = 0; kick(); };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', reset);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', reset);
      cancelAnimationFrame(raf);
      btn.style.transform = '';
    };
  }, [radius, strength, disabled]);

  return (
    <span ref={wrapRef} className="mag-wrap">
      <button
        ref={btnRef}
        onClick={onClick}
        disabled={disabled}
        className={`mag-inner ${className ?? ''}`}
        style={style}
      >
        {children}
      </button>
    </span>
  );
}
