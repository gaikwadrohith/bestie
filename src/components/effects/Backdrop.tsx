/** Roses at the edges, a warm candle pool behind the content, faint damask and a few drifting candle lights. */
const BOKEH = Array.from({ length: 12 }, (_, i) => ({
  x: `${(i * 83 + 7) % 100}%`, s: `${14 + ((i * 37) % 30)}px`, d: `${16 + ((i * 5) % 12)}s`,
  l: `${-((i * 3.1) % 18)}s`, w: `${((i % 2) * 2 - 1) * (20 + (i * 11) % 40)}px`, o: 0.25 + ((i * 13) % 30) / 100,
}));

/** Slow warm candle lights drifting upward. */
export function Bokeh() {
  return (
    <div className="bd-bokeh">
      {BOKEH.map((b, i) => <i key={i} style={{ '--x': b.x, '--s': b.s, '--d': b.d, '--l': b.l, '--w': b.w, '--o': b.o } as React.CSSProperties} />)}
    </div>
  );
}

export function Backdrop() {
  return (
    <div className="bd" aria-hidden="true">
      <div className="bd-photo" />
      <div className="bd-damask" />
      <div className="bd-candle" />
      <Bokeh />
      <div className="bd-grain" />
    </div>
  );
}
