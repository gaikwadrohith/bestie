import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Music2 } from 'lucide-react';
import { usePlayerStore } from '@/store/player';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { MusicPlayer } from '@/components/ui/MusicPlayer';
import { NAME } from '@/constants';

export function Navbar() {
  const playing = usePlayerStore((s) => s.playing);
  const [open, setOpen] = useState(false);

  return (
    <header className="bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem', minWidth: 0 }}>
        <img src="/images/seal-bow.png" alt="" width={40} height={40} style={{ width: 40, height: 40, flexShrink: 0, filter: 'drop-shadow(0 3px 8px rgba(0,0,0,.6))' }} />
        <span className="bar-title">Rohit &amp; {NAME}</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexShrink: 0 }}>
        <button className="chip chip-round" onClick={() => setOpen(true)} aria-label="Open music player" aria-haspopup="dialog">
          {playing
            ? <span style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 14 }} aria-hidden>
                {[0, 0.3, 0.15].map((d) => <i key={d} className="eq-bar" style={{ animationDelay: `${d}s` }} />)}
              </span>
            : <Music2 size={17} strokeWidth={2} />}
        </button>
        <AnimatePresence>{open && <MusicPlayer onClose={() => setOpen(false)} />}</AnimatePresence>
        <LanguageSelector />
      </div>
    </header>
  );
}
