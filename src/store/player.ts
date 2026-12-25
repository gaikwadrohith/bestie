import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { searchTracks, type Track } from '@/audio/audius';
import { LOCAL_TRACK } from '@/constants/love';

const LOCAL: Track = {
  id: 'local-song', title: LOCAL_TRACK.title, artist: LOCAL_TRACK.artist,
  artwork: LOCAL_TRACK.cover, src: '/music/song.mp3', source: 'local',
};

export type Repeat = 'all' | 'one' | 'off';

interface PlayerState {
  queue: Track[];
  index: number;
  playing: boolean;
  loading: boolean;
  time: number;
  duration: number;
  repeat: Repeat;
  shuffle: boolean;
  error: string | null;
  // search
  results: Track[];
  searching: boolean;
  searchError: string | null;
  lastQuery: string;
  // actions
  toggle: () => void;
  playTrack: (list: Track[], i: number) => void;
  next: () => void;
  prev: () => void;
  seek: (t: number) => void;
  cycleRepeat: () => void;
  toggleShuffle: () => void;
  search: (q: string) => Promise<void>;
}

// ── one audio element for the whole app ──
const audio: HTMLAudioElement | null = typeof Audio !== 'undefined' ? new Audio() : null;
let errorStreak = 0;

export const usePlayerStore = create<PlayerState>()((set, get) => {
  const load = (autoplay: boolean) => {
    const t = get().queue[get().index];
    if (!audio || !t) return;
    audio.src = t.src;
    set({ time: 0, duration: t.duration ?? 0, error: null, loading: true });
    if (autoplay) audio.play().catch(() => set({ playing: false, loading: false }));
  };

  if (audio) {
    audio.preload = 'none';
    audio.addEventListener('play', () => set({ playing: true }));
    audio.addEventListener('pause', () => set({ playing: false }));
    audio.addEventListener('waiting', () => set({ loading: true }));
    audio.addEventListener('playing', () => { errorStreak = 0; set({ loading: false, error: null }); });
    audio.addEventListener('loadedmetadata', () => { if (isFinite(audio.duration)) set({ duration: audio.duration }); });
    audio.addEventListener('timeupdate', () => set({ time: audio.currentTime }));
    audio.addEventListener('ended', () => {
      if (get().repeat === 'one') { audio.currentTime = 0; audio.play().catch(() => {}); }
      else advance(true);
    });
    audio.addEventListener('error', () => {
      set({ loading: false, playing: false, error: "Couldn't play that one — trying the next…" });
      errorStreak++;
      if (get().queue.length > 1 && errorStreak < get().queue.length) setTimeout(() => advance(true), 600);
      else set({ error: "Couldn't play this track. Check your connection or pick another." });
    });
  }

  const advance = (auto: boolean) => {
    const { queue, index, shuffle, repeat } = get();
    if (queue.length === 0) return;
    let n = index + 1;
    if (shuffle && queue.length > 1) {
      do { n = Math.floor(Math.random() * queue.length); } while (n === index);
    } else if (n >= queue.length) {
      if (auto && repeat === 'off') { audio?.pause(); return; }
      n = 0;
    }
    set({ index: n });
    load(true);
  };

  return {
    queue: [LOCAL], index: 0, playing: false, loading: false,
    time: 0, duration: 0, repeat: 'all', shuffle: false, error: null,
    results: [], searching: false, searchError: null, lastQuery: '',

    toggle: () => {
      if (!audio) return;
      if (!audio.src) load(true);
      else if (audio.paused) audio.play().catch(() => set({ playing: false }));
      else audio.pause();
    },
    playTrack: (list, i) => { errorStreak = 0; set({ queue: list, index: i }); load(true); },
    next: () => advance(false),
    prev: () => {
      if (!audio) return;
      if (audio.currentTime > 4) { audio.currentTime = 0; return; }
      const { queue, index } = get();
      set({ index: (index - 1 + queue.length) % queue.length });
      load(true);
    },
    seek: (t) => { if (audio) { audio.currentTime = t; set({ time: t }); } },
    cycleRepeat: () => set((s) => ({ repeat: s.repeat === 'all' ? 'one' : s.repeat === 'one' ? 'off' : 'all' })),
    toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),

    search: async (q) => {
      const query = q.trim();
      if (!query) return;
      set({ searching: true, searchError: null, lastQuery: query });
      try {
        const results = await searchTracks(query);
        set({ results, searching: false, searchError: results.length ? null : 'Nothing found — try another word.' });
      } catch {
        set({ searching: false, searchError: "Couldn't reach the music services. Check your internet — your own song still works 💿" });
      }
    },
  };
});

// ── liked songs (persisted) ──
interface LikeState { liked: string[]; toggleLike: (id: string) => void }
export const useLikeStore = create<LikeState>()(
  persist(
    (set) => ({
      liked: [],
      toggleLike: (id) => set((s) => ({ liked: s.liked.includes(id) ? s.liked.filter((x) => x !== id) : [...s.liked, id] })),
    }),
    { name: 'bff-liked' },
  ),
);
