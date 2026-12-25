import { useLangStore } from '@/store';
import { LANGUAGE_PACKS } from '@/constants';
import { plain } from '@/utils';

export function Footer() {
  const lang = useLangStore((s) => s.lang);
  return <footer className="foot" lang={lang}>{plain(LANGUAGE_PACKS[lang].footer)}</footer>;
}
