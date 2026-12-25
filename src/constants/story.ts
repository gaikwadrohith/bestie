import type { Language } from '@/types';

/* ══════════════════════════════════════════════════════════
   ✏️  EDIT THIS FILE — the little story told before the question.
   Three lines, one at a time. Languages without their own lines
   show the English ones.
   ══════════════════════════════════════════════════════════ */

interface Story { lines: [string, string, string]; skip: string }

const STORY: Partial<Record<Language, Story>> & { en: Story } = {
  en: { lines: ['Some people arrive quietly.', 'And somehow, the whole world gets softer.', 'I’ve been wanting to ask you something…'], skip: 'Skip' },
  hi: { lines: ['कुछ लोग चुपचाप आते हैं।', 'और दुनिया अपने आप नरम हो जाती है।', 'मुझे तुमसे कुछ पूछना है…'], skip: 'छोड़ें' },
  te: { lines: ['కొందరు నిశ్శబ్దంగా వస్తారు.', 'ఎందుకో ప్రపంచమంతా మృదువుగా మారిపోతుంది.', 'నిన్ను ఒకటి అడగాలని ఉంది…'], skip: 'దాటవేయి' },
};

export const getStory = (lang: Language): Story => STORY[lang] ?? STORY.en;
