import { motion, type Variants } from 'framer-motion';

const word: Variants = {
  hidden: { opacity: 0, y: 18, filter: 'blur(10px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } },
};

/** Container variants: put them on the parent so the words stagger in one after another. */
export const wordsParent = (stagger = 0.08): Variants => ({ hidden: {}, show: { transition: { staggerChildren: stagger } } });

/** Splits on spaces; text without spaces (Japanese) comes in as one piece. */
export function Words({ text }: { text: string }) {
  const parts = text.split(' ');
  return (
    <>
      {parts.map((w, i) => (
        <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre' }}>
          <motion.span variants={word} style={{ display: 'inline-block' }}>{w}</motion.span>
          {i < parts.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  );
}
