import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Shuffle, SkipBack, SkipForward, Play, Pause, Repeat, Repeat1, Heart, Search, X, ListMusic } from 'lucide-react';
import { usePlayerStore, useLikeStore } from '@/store/player';
import { MOODS } from '@/audio/audius';

const GOLD = '#e6cfa7';
const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.012 .05' numOctaves='3' seed='4'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='.22'/%3E%3C/svg%3E")`;

const fmt = (s: number) => (!isFinite(s) || s < 0 ? '0:00' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`);
const ghost: CSSProperties = { background: 'none', border: 'none', color: GOLD, cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 11, borderRadius: 12, touchAction: 'manipulation' };

/** "Now Playing" – painted oxblood card on a dahlia painting, like the reference photo. */
export function MusicPlayer({ onClose }: { onClose: () => void }) {
  const queue = usePlayerStore((s) => s.queue);
  const index = usePlayerStore((s) => s.index);
  const playing = usePlayerStore((s) => s.playing);
  const time = usePlayerStore((s) => s.time);
  const duration = usePlayerStore((s) => s.duration);
  const repeat = usePlayerStore((s) => s.repeat);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const error = usePlayerStore((s) => s.error);
  const results = usePlayerStore((s) => s.results);
  const searching = usePlayerStore((s) => s.searching);
  const searchError = usePlayerStore((s) => s.searchError);
  const { toggle, next, prev, seek, cycleRepeat, toggleShuffle, playTrack, search } = usePlayerStore.getState();
  const liked = useLikeStore((s) => s.liked);
  const toggleLike = useLikeStore((s) => s.toggleLike);
  const [q, setQ] = useState('');
  const [drawer, setDrawer] = useState(false);

  const track = queue[index];
  const local = queue.find((t) => t.source === 'local')!;
  const isLiked = liked.includes(track.id);
  const pct = duration > 0 ? (time / duration) * 100 : 0;

  useEffect(() => {
    const st = usePlayerStore.getState();
    if (!st.results.length && !st.lastQuery) search(MOODS[0].q);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [search, onClose]);

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 9500, display: 'grid', placeItems: 'center', padding: '.75rem', background: 'rgba(6,1,3,.72)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
    >
      <motion.section
        role="dialog" aria-modal="true" aria-label="Now playing" onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 200, damping: 24 }}
        style={{
          position: 'relative', width: 'min(400px, 100%)', maxHeight: '96dvh', overflowY: 'auto', borderRadius: 28, padding: '1.1rem',
          background: 'linear-gradient(rgba(20,2,8,.35), rgba(20,2,8,.55)), url(/images/bg-dahlia.webp) center/cover',
          border: '1px solid rgba(230,207,167,.18)', boxShadow: '0 40px 90px -20px rgba(0,0,0,.85)',
        }}
      >
        <button aria-label="Close player" onClick={onClose} style={{ ...ghost, position: 'absolute', top: 8, right: 8, zIndex: 3, background: 'rgba(20,2,8,.55)', borderRadius: '50%', width: 44, height: 44, padding: 0 }}><X size={18} /></button>

        {/* ── the painted card ── */}
        <div style={{
          position: 'relative', borderRadius: 20, padding: '1.1rem 1.1rem .8rem', color: '#f6e6dc',
          background: `${NOISE}, linear-gradient(165deg,#86182d 0%,#640f21 55%,#4f0a19 100%)`, backgroundBlendMode: 'soft-light, normal',
          border: '1px solid rgba(230,207,167,.28)', boxShadow: 'inset 0 1px 0 rgba(255,225,210,.22), inset 0 0 0 5px rgba(60,6,16,.35), 0 18px 40px -10px rgba(0,0,0,.7)',
        }}>
          <p style={{ textAlign: 'center', fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: '1.05rem', color: GOLD, marginBottom: '.8rem' }}>Now playing</p>

          {/* the music photo */}
          <div style={{ width: '82%', margin: '0 auto', aspectRatio: '1', borderRadius: 14, overflow: 'hidden', background: '#5a0e1e', border: '1px solid rgba(230,207,167,.22)', boxShadow: 'inset 0 0 0 4px rgba(60,6,16,.5), 0 10px 26px -8px rgba(0,0,0,.65)' }}>
            {track.artwork
              ? <img src={track.artwork} alt={`${track.title} cover`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              : <img src="/images/cover.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          </div>

          <div style={{ textAlign: 'center', margin: '.85rem 0 .35rem' }}>
            <p style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontWeight: 600, fontSize: '1.35rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{track.title}</p>
            <p style={{ fontSize: '.76rem', opacity: .72, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{track.artist}</p>
          </div>

          <input type="range" className="seek" min={0} max={duration || 1} step={0.5} value={Math.min(time, duration || 1)} aria-label="Seek"
            onChange={(e) => seek(Number(e.target.value))} style={{ ['--p' as string]: `${pct}%` } as CSSProperties} />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '.2rem 0' }}>
            <button aria-label="Shuffle" onClick={toggleShuffle} style={{ ...ghost, opacity: shuffle ? 1 : .5 }}><Shuffle size={18} /></button>
            <button aria-label="Previous" onClick={prev} style={ghost}><SkipBack size={21} fill={GOLD} /></button>
            <button aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}
              style={{ width: 58, height: 58, borderRadius: '50%', border: 'none', cursor: 'pointer', background: 'linear-gradient(150deg,#f3e2bd,#dcc08a)', color: '#5a1226', display: 'grid', placeItems: 'center', boxShadow: '0 8px 20px -4px rgba(0,0,0,.55)' }}>
              {playing ? <Pause size={24} fill="#5a1226" /> : <Play size={24} fill="#5a1226" style={{ marginLeft: 3 }} />}
            </button>
            <button aria-label="Next" onClick={next} style={ghost}><SkipForward size={21} fill={GOLD} /></button>
            <button aria-label={`Repeat ${repeat}`} onClick={cycleRepeat} style={{ ...ghost, opacity: repeat === 'off' ? .5 : 1 }}>{repeat === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}</button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '.72rem', color: GOLD }}>
            <span style={{ opacity: .85 }}>{fmt(time)}</span>
            <span style={{ opacity: .85 }}>-{fmt(Math.max(0, duration - time))}</span>
            <span style={{ display: 'flex', gap: 2 }}>
              <button aria-label="Find songs" onClick={() => setDrawer((d) => !d)} style={{ ...ghost, padding: 5, opacity: drawer ? 1 : .75 }}><ListMusic size={17} /></button>
              <button aria-label="Like" onClick={() => toggleLike(track.id)} style={{ ...ghost, padding: 5 }}><Heart size={17} fill={isLiked ? '#f1a9ba' : 'none'} color={isLiked ? '#f1a9ba' : GOLD} /></button>
            </span>
          </div>
          {error && <p style={{ fontSize: '.7rem', color: '#f6b9c6', textAlign: 'center', marginTop: '.3rem' }}>{error}</p>}
        </div>

        {/* ── find songs drawer ── */}
        {drawer && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: '.7rem', padding: '.8rem', borderRadius: 18, background: 'rgba(24,3,10,.78)', border: '1px solid rgba(230,207,167,.2)', color: '#f6e6dc' }}>
            <form onSubmit={(e) => { e.preventDefault(); search(q); }} style={{ display: 'flex', gap: 6, marginBottom: '.5rem' }}>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any song…" aria-label="Search songs"
                style={{ flex: 1, minWidth: 0, padding: '.5rem .8rem', borderRadius: 99, border: '1px solid rgba(230,207,167,.3)', background: 'rgba(0,0,0,.3)', color: '#f6e6dc', fontSize: '.82rem', outline: 'none' }} />
              <button type="submit" aria-label="Search" style={{ ...ghost, background: 'rgba(230,207,167,.16)', borderRadius: 99, padding: '0 .8rem' }}><Search size={15} /></button>
            </form>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: '.5rem' }}>
              {MOODS.map((m) => <button key={m.label} onClick={() => { setQ(m.label); search(m.q); }} style={{ fontSize: '.68rem', padding: '.22rem .6rem', borderRadius: 99, border: '1px solid rgba(230,207,167,.3)', background: 'transparent', color: GOLD, cursor: 'pointer' }}>{m.label}</button>)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 190, overflowY: 'auto' }}>
              <button onClick={() => playTrack([local, ...results], 0)} style={row(track.source === 'local')}>
                <img src={local.artwork} alt="" width={32} height={32} style={{ borderRadius: 6, objectFit: 'cover' }} />
                <span style={{ flex: 1, textAlign: 'left' }}>{local.title}</span>
              </button>
              {searching && <p style={{ fontSize: '.72rem', opacity: .7, padding: '.4rem' }}>Searching…</p>}
              {searchError && <p style={{ fontSize: '.72rem', color: '#f6b9c6', padding: '.4rem' }}>{searchError}</p>}
              {results.map((t, i) => (
                <button key={t.id} onClick={() => playTrack([local, ...results], i + 1)} style={row(track.id === t.id)}>
                  {t.artwork ? <img src={t.artwork} alt="" width={32} height={32} loading="lazy" style={{ borderRadius: 6, objectFit: 'cover' }} /> : <span>🎵</span>}
                  <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                    <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</span>
                    <span style={{ display: 'block', fontSize: '.64rem', opacity: .65, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.artist}</span>
                  </span>
                  <span style={{ fontSize: '.62rem', opacity: .7, border: t.preview ? '1px solid rgba(230,207,167,.35)' : 'none', borderRadius: 99, padding: t.preview ? '0 .35rem' : 0 }}>{t.preview ? '30s' : t.duration ? fmt(t.duration) : ''}</span>
                </button>
              ))}
            </div>
            <p style={{ fontSize: '.6rem', opacity: .55, textAlign: 'center', marginTop: '.6rem' }}>Music via Audius · iTunes previews · all credit to the artists</p>
          </motion.div>
        )}
      </motion.section>
    </motion.div>,
    document.body,
  );
}

const row = (active: boolean): CSSProperties => ({ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '.3rem .45rem', borderRadius: 10, border: 'none', cursor: 'pointer', fontSize: '.8rem', color: '#f6e6dc', background: active ? 'rgba(230,207,167,.18)' : 'transparent' });
