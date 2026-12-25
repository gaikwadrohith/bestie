import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Heart, Sun, Ear, Sparkles } from 'lucide-react';
import { SECTIONS as S } from '@/constants/sections';
import { prefersReducedMotion } from '@/utils';

gsap.registerPlugin(ScrollTrigger);
const ICON = { sun: Sun, ear: Ear, spark: Sparkles } as const;

/** Everything below the question. Scroll-driven with GSAP ScrollTrigger; nothing moves until you scroll to it. */
export function Sections({ active }: { active: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active || prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      // the hero drifts up and the rose background lags behind it
      gsap.to('.stage', { yPercent: -7, ease: 'none', scrollTrigger: { trigger: '.stage', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.bd-photo', { yPercent: 7, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
      gsap.to('.cue', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.stage', start: '15% top', end: '45% top', scrub: true } });
      ScrollTrigger.create({ start: 60, onToggle: (s) => document.body.classList.toggle('scrolled', s.isActive) });
      ScrollTrigger.create({ trigger: '.stage', start: 'bottom 35%', onToggle: (s) => document.body.classList.toggle('past-hero', s.isActive) });

      gsap.utils.toArray<HTMLElement>('.rv-head').forEach((el) =>
        gsap.from(el, { y: 36, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } }));

      gsap.from('.rs-card', { y: 70, opacity: 0, duration: 1, stagger: 0.16, ease: 'power3.out', scrollTrigger: { trigger: '.rs-grid', start: 'top 82%' } });

      // the timeline thread draws itself as you read
      gsap.fromTo('.tl-line', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.tl', start: 'top 65%', end: 'bottom 60%', scrub: 0.4 } });
      gsap.utils.toArray<HTMLElement>('.tl-item').forEach((el, i) => {
        gsap.from(el, { x: (i % 2 ? 1 : -1) * 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 86%' } });
        gsap.from(el.querySelector('.tl-dot'), { scale: 0, duration: 0.6, ease: 'back.out(2.4)', scrollTrigger: { trigger: el, start: 'top 80%' } });
      });

      // the quote lights up word by word
      gsap.fromTo('.q-w', { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.quote', start: 'top 70%', end: 'bottom 55%', scrub: true } });
      gsap.fromTo('.q-bg', { yPercent: -12 }, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.quote', start: 'top bottom', end: 'bottom top', scrub: true } });

      gsap.from('.pr-item', { y: 30, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.pr-list', start: 'top 85%' } });
      gsap.from('.final-in', { y: 40, scale: 0.95, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.final', start: 'top 80%' } });
    }, document.body);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => { ctx.revert(); document.body.classList.remove('scrolled', 'past-hero'); };
  }, [active]);

  return (
    <div ref={root} className="secs" lang="en" dir="ltr">
      <section id="reasons" className="sec">
        <h2 className="sec-title rv-head">{S.reasonsTitle}</h2>
        <div className="rs-grid">
          {S.reasons.map((r) => {
            const I = ICON[r.icon as keyof typeof ICON];
            return (
              <article key={r.title} className="glass rs-card">
                <span className="rs-ico"><I size={22} strokeWidth={1.6} /></span>
                <h3>{r.title}</h3>
                <p>{r.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="sec">
        <h2 className="sec-title rv-head">{S.storyTitle}</h2>
        <div className="tl">
          <span className="tl-line" aria-hidden />
          {S.story.map((s, i) => (
            <article key={s.title} className={`tl-item ${i % 2 ? 'r' : 'l'}`}>
              <span className="tl-dot" aria-hidden />
              <div className="glass tl-card">
                <small>{s.when}</small>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="quote" aria-label="A promise">
        <div className="q-bg" aria-hidden />
        <p className="q-text">{S.quote.split(' ').map((w, i) => <span key={i} className="q-w">{w} </span>)}</p>
      </section>

      <section className="sec">
        <h2 className="sec-title rv-head">{S.promiseTitle}</h2>
        <ul className="pr-list">
          {S.promises.map((p) => (
            <li key={p} className="glass pr-item"><Heart size={16} strokeWidth={1.8} aria-hidden /><span>{p}</span></li>
          ))}
        </ul>
      </section>

      <section className="sec final">
        <div className="glass final-in">
          <p className="final-line">{S.finalLine}</p>
          <button className="btn btn-yes" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>{S.finalBtn}</button>
        </div>
      </section>
    </div>
  );
}
