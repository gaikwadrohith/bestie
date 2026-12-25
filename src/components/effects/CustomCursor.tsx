import { useCursor } from '@/hooks/useCursor';
import { isTouchDevice } from '@/utils';

export function CustomCursor() {
  const { dotRef, ringRef } = useCursor();
  if (isTouchDevice) return null;
  const base: React.CSSProperties = { position: 'fixed', left: 0, top: 0, pointerEvents: 'none', borderRadius: '50%', transform: 'translate3d(-100px,-100px,0)', willChange: 'transform' };
  return (
    <>
      <div ref={dotRef} aria-hidden="true" style={{ ...base, width: 9, height: 9, background: 'var(--gold)', zIndex: 99999 }} />
      <div ref={ringRef} aria-hidden="true" style={{ ...base, width: 34, height: 34, border: '1px solid rgba(255,255,255,.45)', opacity: .8, zIndex: 99998 }} />
    </>
  );
}
