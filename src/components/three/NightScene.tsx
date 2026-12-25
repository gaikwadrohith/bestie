import { useEffect, useRef } from 'react';
import { useStoryStore } from '@/store/story';
import { getDeviceTier } from '@/utils';

/** Mounts the 3D night (three.js is loaded on demand so the first paint stays fast). Low-end phones keep the CSS backdrop only. */
export function NightScene() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (getDeviceTier() === 'low') { useStoryStore.getState().setReady(); return; }
    let dead = false, stop = () => {};
    import('./night')
      .then((m) => { if (!dead && host.current) stop = m.mountNight(host.current); })
      .catch(() => useStoryStore.getState().setReady());
    return () => { dead = true; stop(); };
  }, []);
  return <div ref={host} className="night" aria-hidden="true" />;
}
