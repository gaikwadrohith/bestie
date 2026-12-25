import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getDeviceTier } from '@/utils';
import { useLangStore, useSceneStore } from '@/store';
import { Backdrop }      from '@/components/effects/Backdrop';
import { RosePetals }    from '@/components/effects/RosePetals';
import { EnvelopeIntro } from '@/components/scene/EnvelopeIntro';
import { Navbar }        from '@/components/layout/Navbar';
import { SceneCard }     from '@/components/scene/SceneCard';
import { Footer }        from '@/components/layout/Footer';
import { StoryIntro }    from '@/components/scene/StoryIntro';

/** A single crimson pulse the instant she says yes. */
function Flash() {
  const [n, setN] = useState(0);
  useEffect(() => { const f = () => setN((v) => v + 1); window.addEventListener('love-yes', f); return () => window.removeEventListener('love-yes', f); }, []);
  return (
    <AnimatePresence>
      {n > 0 && (
        <motion.div
          key={n} aria-hidden initial={{ opacity: 0 }} animate={{ opacity: [0, 0.6, 0] }} transition={{ duration: 1, times: [0, 0.18, 1], ease: 'easeOut' }}
          style={{ position: 'fixed', inset: 0, zIndex: 15, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 40%, rgba(255,214,170,.75), rgba(214,90,110,.45) 55%, transparent 80%)' }}
        />
      )}
    </AnimatePresence>
  );
}

export default function HomePage() {
  const lang = useLangStore((s) => s.lang);
  const introDone = useSceneStore((s) => s.introDone);

  const [stage, setStage] = useState<'envelope' | 'story' | 'done'>('envelope');
  useEffect(() => { document.documentElement.setAttribute('data-tier', getDeviceTier()); }, []);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'; }, [lang]);

  return (
    <div className="app" data-intro={introDone ? 'done' : 'pending'}>
      <Backdrop />
      {stage === 'envelope' && <EnvelopeIntro onDone={() => setStage('story')} />}
      {stage === 'story' && <StoryIntro onDone={() => setStage('done')} />}
      <Navbar />
      <main><SceneCard /></main>
      <Footer />
      <Flash />
      <RosePetals mode="ambient" />
      <RosePetals mode="burst" />
    </div>
  );
}
