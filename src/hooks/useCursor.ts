import { useEffect, useRef } from 'react';
import { isTouchDevice } from '@/utils';

/** Custom cursor. The rAF loop now sleeps when the ring has caught up (no idle CPU). */
export function useCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isTouchDevice) return;
    const p = { cx: -100, cy: -100, rx: -100, ry: -100 };
    let raf = 0;

    const loop = () => {
      p.rx += (p.cx - p.rx) * 0.16;
      p.ry += (p.cy - p.ry) * 0.16;
      if (ringRef.current) ringRef.current.style.transform = `translate3d(${p.rx}px,${p.ry}px,0) translate(-50%,-50%)`;
      raf = Math.hypot(p.cx - p.rx, p.cy - p.ry) > 0.3 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      p.cx = e.clientX; p.cy = e.clientY;
      if (dotRef.current) dotRef.current.style.transform = `translate3d(${p.cx}px,${p.cy}px,0) translate(-50%,-50%)`;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, []);

  return { dotRef, ringRef };
}
