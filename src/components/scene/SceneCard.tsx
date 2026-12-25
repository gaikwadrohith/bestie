import { useRef, useCallback, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { Mail } from 'lucide-react';
import { useSceneStore, useLangStore } from '@/store';
import { LANGUAGE_PACKS, GIF_MAP } from '@/constants';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useRunaway } from '@/hooks/useRunaway';
import { LetterModal } from '@/components/scene/LetterModal';
import { LETTER_CTA } from '@/constants/love';
import { plain, prefersReducedMotion } from '@/utils';
import { Words, wordsParent } from '@/components/ui/Words';

// The No button runs away on document.body (a portal), so Framer's transforms can't trap position:fixed.
function RunawayNoButton({ btnRef, noPos, label }: {
  btnRef: React.RefObject<HTMLButtonElement | null>;
  noPos: { left: number | null; top: number | null };
  label: string;
}) {
  if (noPos.left === null || noPos.top === null) return null;
  return createPortal(
    <button
      ref={btnRef} className="btn btn-no runaway" tabIndex={-1} aria-hidden="true"
      style={{ position: 'fixed', left: noPos.left, top: noPos.top, zIndex: 50, pointerEvents: 'none', transition: 'left .45s cubic-bezier(.34,1.4,.64,1), top .45s cubic-bezier(.34,1.4,.64,1)' }}
    >
      {label}
    </button>,
    document.body,
  );
}

/** public/gif/3.gif is the only GIF with an opaque white background */
const SOLID_GIF = 'no1';

/* One choreography per answer: the cameo, then the question, then the whisper, then the buttons. */
const stage: Variants = {
  hidden: {},
  show: (first: boolean) => ({ transition: { staggerChildren: 0.11, delayChildren: first ? 0.85 : 0.04 } }),
  exit: { opacity: 0, transition: { duration: 0.16 } },
};
const rise: Variants = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } } };

export function SceneCard() {
  const { scene, handleYes, handleNo, runaway, noPos, introDone } = useSceneStore();
  const lang = useLangStore((s) => s.lang);
  const pack = LANGUAGE_PACKS[lang];
  const [letterOpen, setLetterOpen] = useState(false);
  const noBtnRef = useRef<HTMLButtonElement>(null);
  const first = useRef(true);
  useRunaway(noBtnRef);
  useEffect(() => { if (introDone) first.current = false; }, [introDone]);

  const isYes = scene === 'yes';
  const gifSrc = GIF_MAP[scene] ?? GIF_MAP.initial;
  const text = isYes ? pack.scenes.yes : scene.startsWith('no') ? pack.scenes.no[parseInt(scene.slice(2))] : pack.scenes.initial;
  const heading = plain(text.heading);
  const size = heading.length <= 20 ? 'xl' : heading.length <= 34 ? 'lg' : 'md';

  const colRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  // One beat at a time: moon lunges + flash, then the answer, then the petals.
  const onYes = useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    window.dispatchEvent(new Event('love-yes'));
    setTimeout(handleYes, 260);
    setTimeout(() => window.dispatchEvent(new Event('petal-burst')), 560);
  }, [handleYes]);

  const onNo = useCallback(() => {
    handleNo();
    const el = colRef.current;
    if (!el || prefersReducedMotion) return;
    el.classList.remove('shudder'); void el.offsetWidth; el.classList.add('shudder');
    setTimeout(() => el.classList.remove('shudder'), 520);
  }, [handleNo]);

  return (
    <>
      {runaway && !isYes && <RunawayNoButton btnRef={noBtnRef} noPos={noPos} label={plain(pack.btnNo)} />}

      <section className="stage" lang={lang}>
        {introDone && (
          <AnimatePresence mode="wait">
            <motion.div
              key={scene + lang} ref={colRef} className="stage-col glass"
              variants={stage} custom={first.current} initial="hidden" animate="show" exit="exit"
            >
              <motion.div variants={rise} className="arch-wrap" data-avoid>
                <div className="arch">
                  <div className="arch-img" data-solid={scene === SOLID_GIF || undefined}><img src={gifSrc} alt="" decoding="async" /></div>
                </div>
                {isYes && (
                  <motion.span
                    className="ripple" aria-hidden
                    initial={{ scale: 1, opacity: 0.9 }} animate={{ scale: 1.45, opacity: 0 }}
                    transition={{ duration: 1.6, delay: 0.5, ease: 'easeOut' }}
                  />
                )}
              </motion.div>

              <motion.h1 variants={wordsParent(0.075)} className="h-display" data-size={size} data-avoid><Words text={heading} /></motion.h1>
              <motion.p variants={rise} className="sub" data-avoid>{plain(text.sub)}</motion.p>

              {isYes ? (
                <>
                  <motion.p variants={rise} className="celebrate">{plain(pack.celebrate)}</motion.p>
                  <motion.div variants={rise} className="actions">
                    <button className="btn btn-ghost" onClick={() => setLetterOpen(true)}>
                      <Mail size={18} style={{ marginInlineEnd: '.6rem' }} aria-hidden />{LETTER_CTA[lang]}
                    </button>
                  </motion.div>
                </>
              ) : (
                <motion.div variants={rise} className="actions">
                  <div data-avoid style={{ display: 'inline-flex' }}>
                    <MagneticButton onClick={onYes} className="btn btn-yes">{plain(pack.btnYes)}</MagneticButton>
                  </div>
                  {!runaway && <button className="btn btn-no" onClick={onNo}>{plain(pack.btnNo)}</button>}
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </section>

      <AnimatePresence>
        {letterOpen && <LetterModal lang={lang} onClose={() => setLetterOpen(false)} />}
      </AnimatePresence>
    </>
  );
}
