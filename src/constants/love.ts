import type { Language } from '@/types';
import { NAME } from '@/constants';

/* ══════════════════════════════════════════════════════════
   ✏️  EDIT THIS FILE — make the letter yours.
   Everything here is a draft. Replace it with your own words;
   that is what will make her smile.
   ══════════════════════════════════════════════════════════ */

export interface Letter {
  title: string;
  paragraphs: string[];
  reasonsTitle: string;
  reasons: string[];
  signoff: string;
}

/** The song that is always available (public/music/song.mp3) */
export const LOCAL_TRACK = {
  title: 'Our song',
  artist: 'Rohit',
  cover: '/images/cover.webp',   // swap for a photo of you two!
};

export const LETTER_EN: Letter = {
  title: `Dear ${NAME},`,
  paragraphs: [
    'I made this little page because some things are too important to say in a rush.',
    'You make ordinary days feel softer, and you have a way of making me want to be better.',
    'So here it is, as honestly as I know how: I would love to have you by my side.',
  ],
  reasonsTitle: 'A few reasons',
  reasons: [
    'Talking to you is my favourite part of any day.',
    'I can be completely myself around you.',
    'You make me laugh when I least expect it.',
    'I feel calm when you are near.',
  ],
  signoff: 'Always yours,',
};

/** Optional per-language letters. Missing languages fall back to English. */
export const LETTER_BY_LANG: Partial<Record<Language, Letter>> = {};

export const getLetter = (lang: Language): Letter => LETTER_BY_LANG[lang] ?? LETTER_EN;

export const LETTER_CTA: Record<Language, string> = {
  en: 'A letter for you',
  hi: 'तुम्हारे लिए एक ख़त',
  te: 'నీ కోసం ఒక ఉత్తరం',
  mr: 'तुझ्यासाठी एक पत्र',
  ml: 'നിനക്കായി ഒരു കത്ത്',
  ja: 'あなたへの手紙',
  ur: 'تمہارے لیے ایک خط',
  fr: 'Une lettre pour toi',
  es: 'Una carta para ti',
};

export const TAP_TO_OPEN: Record<Language, string> = {
  en: 'Tap to open', hi: 'खोलने के लिए छुओ', te: 'తెరవడానికి నొక్కు', mr: 'उघडण्यासाठी टॅप कर',
  ml: 'തുറക്കാൻ തൊടൂ', ja: 'タップして開く', ur: 'کھولنے کے لیے ٹیپ کرو', fr: 'Touche pour ouvrir', es: 'Toca para abrir',
};
