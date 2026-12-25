import { useEffect, useRef } from 'react';
import { useSceneStore } from '@/store';

const PAD = 24;

/** Makes the NO button dodge mouse AND touch (pointer events cover both). */
export function useRunaway(btnRef: React.RefObject<HTMLButtonElement | null>) {
  const runaway = useSceneStore((s) => s.runaway);
  const setNoPos = useSceneStore((s) => s.setNoPos);
  const lastMove = useRef(0);

  useEffect(() => {
    if (!runaway) return;
    const size = () => ({
      w: btnRef.current?.offsetWidth || 110,
      h: btnRef.current?.offsetHeight || 44,
    });
    const pick = (avoidX?: number, avoidY?: number) => {
      const { w, h } = size();
      const maxX = Math.max(PAD, window.innerWidth - w - PAD);
      const maxY = Math.max(PAD, window.innerHeight - h - PAD);
      // never land on the question, the Yes button or the cameo: they are tagged data-avoid
      const zones = [...document.querySelectorAll('[data-avoid]')].map((el) => el.getBoundingClientRect());
      const hits = (l: number, t: number) => zones.some((z) => l < z.right + 16 && l + w > z.left - 16 && t < z.bottom + 16 && t + h > z.top - 16);
      let left = 0, top = 0;
      for (let i = 0; i < 40; i++) {
        left = PAD + Math.random() * (maxX - PAD);
        top = PAD + Math.random() * (maxY - PAD);
        const far = avoidX === undefined || Math.hypot(avoidX - left, (avoidY ?? 0) - top) > 200;
        if (far && !hits(left, top)) break;
      }
      setNoPos({ left, top });
    };

    pick();

    const onPointer = (e: PointerEvent) => {
      const btn = btnRef.current;
      if (!btn) return;
      const now = performance.now();
      if (now - lastMove.current < 350) return;
      const r = btn.getBoundingClientRect();
      const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      if (d < (e.pointerType === 'touch' ? 110 : 140)) {
        lastMove.current = now;
        pick(e.clientX, e.clientY);
      }
    };
    const onResize = () => pick();

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('resize', onResize);
    };
  }, [runaway, btnRef, setNoPos]);
}
