import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useLangStore } from '@/store';
import { LANGUAGE_PACKS, LANGUAGE_ORDER } from '@/constants';

export function LanguageSelector() {
  const { lang, setLang } = useLangStore();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const away = (e: PointerEvent) => { if (!wrapRef.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, []);

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <button className="chip" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Change language">
        <span>{LANGUAGE_PACKS[lang].code}</span>
        <ChevronDown size={14} style={{ opacity: .75, transition: 'rotate .2s', rotate: open ? '180deg' : '0deg' }} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="menu" role="menu"
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: .18, ease: 'easeOut' }}
          >
            {LANGUAGE_ORDER.map((key) => (
              <button key={key} role="menuitemradio" aria-checked={key === lang} lang={key}
                onClick={() => { setLang(key); setOpen(false); }}>
                {LANGUAGE_PACKS[key].nativeName}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
