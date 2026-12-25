import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useLangStore, useSceneStore } from '@/store';
import { getStory } from '@/constants/story';
import { prefersReducedMotion } from '@/utils';
import { Bokeh } from '@/components/effects/Backdrop';

const HEART = 'M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.8 6.4 4.8c2.1 0 3.8 1.2 5.6 3.4 1.8-2.2 3.5-3.4 5.6-3.4 3.4 0 5.6 3.4 4 7C19.5 16.4 12 21 12 21z';

/**
 * The story, one line at a time on a candlelit stage — nothing else moves while a line is on screen:
 *   line 1 → line 2 → a heart draws itself in gold → line 3 → the page blooms in behind it.
 */
export function StoryIntro({ onDone }: { onDone: () => void }) {
  const lang = useLangStore((s) => s.lang);
  const setIntroDone = useSceneStore((s) => s.setIntroDone);
  const { lines, skip } = getStory(lang);
  const root = useRef<HTMLDivElement>(null);
  const finish = useRef(() => {});
  const done = useRef(onDone); done.current = onDone;   // keep the timeline from restarting when the parent re-renders

  useEffect(() => {
    const k = prefersReducedMotion ? 0.5 : 1;
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root.current!);
      let ended = false;
      finish.current = () => {
        if (ended) return; ended = true;
        tl.kill();
        setIntroDone();                                                   // the page starts to bloom while this fades
        gsap.to(root.current, { opacity: 0, duration: 1.3 * k, ease: 'power2.inOut', onComplete: () => done.current() });
      };
      const heart = root.current!.querySelector<SVGPathElement>('.st-heart path')!;
      const len = heart.getTotalLength();
      gsap.set(heart, { strokeDasharray: len, strokeDashoffset: len });
      gsap.set(q('.st-w'), { opacity: 0, y: 16, filter: 'blur(10px)' });
      gsap.set(q('.st-heart'), { xPercent: -50, yPercent: -50, '--fill': 0 });

      const tl = gsap.timeline({ onComplete: () => finish.current() });
      tl.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 1 * k, ease: 'power2.out' });
      [0, 1].forEach((i) => {
        tl.to(q(`.st-l${i} .st-w`), { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9 * k, stagger: 0.14 * k, ease: 'power3.out' }, '+=0.2')
          .to(q(`.st-l${i} .st-w`), { opacity: 0, y: -10, filter: 'blur(8px)', duration: 0.7 * k, stagger: 0.05, ease: 'power2.in' }, `+=${1.5 * k}`);
      });
      tl.to(heart, { strokeDashoffset: 0, duration: 1.7 * k, ease: 'power2.inOut' }, '+=0.2')
        .to(q('.st-heart'), { '--fill': 1, duration: 0.8 * k, ease: 'power2.out' }, '>-0.3')
        .to(q('.st-l2 .st-w'), { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9 * k, stagger: 0.14 * k, ease: 'power3.out' }, '>-0.2')
        .to(q('.st-heart'), { scale: 1.1, duration: 0.45, yoyo: true, repeat: 3, ease: 'sine.inOut', transformOrigin: '50% 55%' }, '<')
        .to({}, { duration: 1.2 * k });
    }, root);
    return () => ctx.revert();
  }, [setIntroDone]);

  return (
    <div ref={root} className="story" style={{ opacity: 0 }} lang={lang}>
      <div className="story-glow" aria-hidden />
      <Bokeh />
      <div aria-hidden className="bd-grain" />
      <svg className="st-heart" viewBox="0 0 24 24" aria-hidden>
        <path d={HEART} style={{ fill: 'rgba(222, 96, 118, calc(var(--fill, 0) * .9))' }} stroke="#ecd9a6" strokeWidth=".55" strokeLinejoin="round" />
      </svg>
      {lines.map((line, i) => (
        <p key={i} className={`story-line st-l${i}`}>
          {line.split(' ').map((w, j) => <span key={j} className="st-w">{w}&nbsp;</span>)}
        </p>
      ))}
      <button className="chip story-skip" onClick={() => finish.current()}>{skip}</button>
    </div>
  );
}
