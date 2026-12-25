/**
 * Free music sources (all work from the browser, no server needed):
 *  • Audius   – open music network, FULL-length songs, no key.   https://docs.audius.org/developers/guides/rest-api
 *  • iTunes   – Apple's public Search API, popular songs as 30-second previews, no key.
 *  • Jamendo  – OPTIONAL, free Creative-Commons full songs. Add VITE_JAMENDO_CLIENT_ID to .env
 *               (free key from https://devportal.jamendo.com) and it switches on automatically.
 * Keep the credits visible in the player.
 */
export interface Track {
  id: string; title: string; artist: string; artwork?: string; duration?: number;
  src: string; source: 'local' | 'audius' | 'itunes' | 'jamendo'; preview?: boolean;
}

/** Romantic moods shown as chips: label → search text */
export const MOODS: { label: string; q: string }[] = [
  { label: 'Romantic', q: 'romantic love songs' },
  { label: 'Hindi love', q: 'hindi romantic songs' },
  { label: 'Telugu love', q: 'telugu love songs' },
  { label: 'Malayalam love', q: 'malayalam romantic songs' },
  { label: 'Slow & soft', q: 'slow love songs' },
  { label: 'Piano', q: 'romantic piano' },
  { label: 'Acoustic', q: 'acoustic love song' },
  { label: 'Lo-fi love', q: 'lofi love' },
  { label: 'Jazz', q: 'romantic jazz' },
  { label: 'Instrumental', q: 'romantic instrumental' },
];

const APP_NAME = 'BestieLove';
const AUDIUS_HOSTS = ['https://api.audius.co', 'https://discoveryprovider.audius.co'];
let goodHost: string | null = null;

async function getJSON(url: string, ms = 7000) {
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), ms);
  try { const r = await fetch(url, { signal: ctrl.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); }
  finally { clearTimeout(timer); }
}

// ── Audius ──
interface AudiusRaw { id: string; title: string; duration?: number; user?: { name?: string }; artwork?: Record<string, string> | null; is_streamable?: boolean; access?: { stream?: boolean } }
async function searchAudius(query: string, limit: number): Promise<Track[]> {
  const order = goodHost ? [goodHost, ...AUDIUS_HOSTS.filter((h) => h !== goodHost)] : AUDIUS_HOSTS;
  let err: unknown;
  for (const host of order) {
    try {
      const j = await getJSON(`${host}/v1/tracks/search?query=${encodeURIComponent(query)}&limit=${limit}&app_name=${APP_NAME}`);
      goodHost = host;
      return (j.data as AudiusRaw[]).filter((t) => t.is_streamable !== false && t.access?.stream !== false).map((t) => ({
        id: `au-${t.id}`, title: t.title, artist: t.user?.name ?? 'Unknown artist',
        artwork: t.artwork?.['480x480'] ?? t.artwork?.['150x150'], duration: t.duration,
        src: `${host}/v1/tracks/${t.id}/stream?app_name=${APP_NAME}`, source: 'audius' as const,
      }));
    } catch (e) { err = e; }
  }
  throw err;
}

// ── iTunes previews (popular songs, 30 s) ──
interface ItunesRaw { trackId: number; trackName: string; artistName: string; previewUrl?: string; artworkUrl100?: string }
async function searchItunes(query: string, limit: number): Promise<Track[]> {
  const j = await getJSON(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${limit}`);
  return (j.results as ItunesRaw[]).filter((r) => r.previewUrl).map((r) => ({
    id: `it-${r.trackId}`, title: r.trackName, artist: r.artistName,
    artwork: r.artworkUrl100?.replace('100x100', '400x400'), duration: 30,
    src: r.previewUrl!, source: 'itunes' as const, preview: true,
  }));
}

// ── Jamendo (optional, needs a free client id) ──
const JAMENDO_ID = (import.meta.env?.VITE_JAMENDO_CLIENT_ID as string | undefined) ?? '';
interface JamendoRaw { id: string; name: string; artist_name: string; audio: string; image?: string; duration?: number }
async function searchJamendo(query: string, limit: number): Promise<Track[]> {
  if (!JAMENDO_ID) return [];
  const j = await getJSON(`https://api.jamendo.com/v3.0/tracks/?client_id=${JAMENDO_ID}&format=json&limit=${limit}&search=${encodeURIComponent(query)}&audioformat=mp32&include=musicinfo`);
  return (j.results as JamendoRaw[]).filter((r) => r.audio).map((r) => ({
    id: `ja-${r.id}`, title: r.name, artist: r.artist_name, artwork: r.image, duration: r.duration,
    src: r.audio, source: 'jamendo' as const,
  }));
}

/** Searches every source in parallel and weaves the results together (a failing source is skipped). */
export async function searchTracks(query: string): Promise<Track[]> {
  const jobs = await Promise.allSettled([searchItunes(query, 12), searchAudius(query, 12), searchJamendo(query, 10)]);
  if (jobs.every((j) => j.status === 'rejected')) throw new Error('No music service reachable');
  const lists = jobs.map((j) => (j.status === 'fulfilled' ? j.value : []));
  const out: Track[] = []; const seen = new Set<string>();
  for (let i = 0; i < Math.max(...lists.map((l) => l.length)); i++) {
    for (const l of lists) {
      const t = l[i]; if (!t) continue;
      const key = `${t.title}|${t.artist}`.toLowerCase(); if (seen.has(key)) continue;
      seen.add(key); out.push(t);
    }
  }
  return out;
}
