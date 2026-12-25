import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, type Variants } from 'framer-motion';
import { X } from 'lucide-react';
import { getLetter } from '@/constants/love';
import type { Language } from '@/types';

const INK = '#4a1424', WINE = '#8a1a36', GOLD = '#a7803f';
const list: Variants = { hidden: {}, show: { transition: { delayChildren: 0.3, staggerChildren: 0.2 } } };
const line: Variants = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } } };

/** The letter: ivory paper in a dark room, gold hairline, wax seal as the signature. */
export function LetterModal({ lang, onClose }: { lang: Language; onClose: () => void }) {
  const letter = getLetter(lang);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 9000, display: 'grid', placeItems: 'center', padding: '1rem', background: 'rgba(8,2,5,.72)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
    >
      <motion.article
        role="dialog" aria-modal="true" aria-label="Letter" lang={lang} dir={lang === 'ur' ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 36, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 170, damping: 22 }}
        style={{
          position: 'relative', width: 'min(520px, 100%)', maxHeight: '90dvh', overflowY: 'auto',
          padding: 'clamp(1.75rem,5vw,2.75rem)', borderRadius: 6, color: INK,
          background: 'linear-gradient(180deg,#f7ecdf 0%,#ecdcc8 100%)',
          boxShadow: '0 40px 90px -20px rgba(0,0,0,.85), inset 0 0 0 1px rgba(167,128,63,.5), inset 0 0 0 9px #f3e4d2, inset 0 0 0 10px rgba(167,128,63,.35)',
        }}
      >
        <button ref={closeRef} aria-label="Close letter" onClick={onClose}
          style={{ position: 'absolute', top: 14, insetInlineEnd: 14, width: 44, height: 44, borderRadius: '50%', border: 0, background: 'transparent', color: WINE, display: 'grid', placeItems: 'center' }}>
          <X size={20} />
        </button>

        <motion.div variants={list} initial="hidden" animate="show">
          <motion.h2 variants={line} style={{ fontFamily: 'var(--f-script)', fontWeight: 400, fontSize: 'clamp(2.3rem,7vw,3.1rem)', lineHeight: 1.1, color: WINE, marginBottom: '1.1rem' }}>
            {letter.title}
          </motion.h2>

          {letter.paragraphs.map((p, i) => (
            <motion.p key={i} variants={line} style={{ fontFamily: 'var(--f-display)', fontSize: 'clamp(1.02rem,3.4vw,1.15rem)', lineHeight: 1.75, marginBottom: '.9rem', textWrap: 'pretty' }}>
              {p}
            </motion.p>
          ))}

          <motion.div variants={line} style={{ margin: '1.4rem 0 .6rem', paddingTop: '1.1rem', borderTop: `1px solid ${GOLD}55` }}>
            <p style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: '1.15rem', color: GOLD, marginBottom: '.7rem' }}>{letter.reasonsTitle}</p>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '.6rem' }}>
              {letter.reasons.map((r, i) => (
                <li key={i} style={{ display: 'flex', gap: '.8rem', alignItems: 'baseline', fontFamily: 'var(--f-display)', fontSize: '1rem', lineHeight: 1.55 }}>
                  <span aria-hidden style={{ flexShrink: 0, width: 6, height: 6, background: GOLD, rotate: '45deg', translate: '0 -2px' }} />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div variants={line} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginTop: '1.5rem' }}>
            <p style={{ fontFamily: 'var(--f-script)', fontSize: 'clamp(1.7rem,5vw,2.1rem)', color: WINE }}>{letter.signoff} Rohit</p>
            <img src="/images/seal-bow.png" alt="" width={64} height={64} style={{ width: 64, height: 64, flexShrink: 0, filter: 'drop-shadow(0 4px 8px rgba(94,16,38,.4))' }} />
          </motion.div>
        </motion.div>
      </motion.article>
    </motion.div>,
    document.body,
  );
}
