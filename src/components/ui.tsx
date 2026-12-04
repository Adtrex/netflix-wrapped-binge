import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Enrichment } from '../engine/types';
import { img } from '../lib/enrich';

/* ── Icons (rounded 2px line, streaming-app style) ─────────── */
const I = (d: ReactNode, vb = '0 0 24 24') => (props: { size?: number }) => (
  <svg width={props.size ?? 18} height={props.size ?? 18} viewBox={vb} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
export const Icon = {
  play: (p: { size?: number }) => (
    <svg width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6v14.8a1 1 0 001.5.9l12-7.4a1 1 0 000-1.8l-12-7.4A1 1 0 007 4.6z" fill="currentColor" /></svg>
  ),
  info: I(<><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>),
  pause: I(<path d="M8 5v14M16 5v14" />),
  close: I(<path d="M5 5l14 14M19 5L5 19" />),
  left: I(<path d="M15 4l-8 8 8 8" />),
  right: I(<path d="M9 4l8 8-8 8" />),
  down: I(<path d="M4 9l8 8 8-8" />),
  search: I(<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l5 5" /></>),
  share: I(<><path d="M12 3v13M7 8l5-5 5 5" /><path d="M5 13v8h14v-8" /></>),
  download: I(<><path d="M12 3v13M7 11l5 5 5-5" /><path d="M5 21h14" /></>),
  upload: I(<><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 15v5h16v-5" /></>),
  copy: I(<><rect x="8" y="8" width="12" height="12" /><path d="M4 16V4h12" /></>),
  check: I(<path d="M4 12l5 5L20 6" />),
  sound: I(<><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16 9c1.5 1.5 1.5 4.5 0 6M18.5 6.5c3 3 3 8 0 11" /></>),
  mute: I(<><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16 9l5 6M21 9l-5 6" /></>),
  plus: I(<path d="M12 5v14M5 12h14" />),
  rewind: I(<><path d="M11 6L4 12l7 6zM20 6l-7 6 7 6z" /></>),
  replay: I(<><path d="M4 12a8 8 0 108-8 8.2 8.2 0 00-6 2.7" /><path d="M4 3.5v4.5h4.5" /></>),
  tv: I(<><rect x="3" y="5" width="18" height="12" /><path d="M8 21h8" /></>),
  phone: I(<><rect x="7" y="2.5" width="10" height="19" /><path d="M11 18.5h2" /></>),
  laptop: I(<><rect x="5" y="5" width="14" height="10" /><path d="M2 19h20" /></>),
  tablet: I(<><rect x="4" y="3" width="16" height="18" /><path d="M11 18h2" /></>),
  console: I(<><path d="M6 8h12a4 4 0 014 4v2a3 3 0 01-5 2l-1-1H8l-1 1a3 3 0 01-5-2v-2a4 4 0 014-4z" /><path d="M8 11v3M6.5 12.5h3M16 12h.01M18 13h.01" /></>),
  thumbUp: I(<path d="M7 10.5l3.6-6.9a1.9 1.9 0 013.5 1.3L13.4 9H19a2 2 0 012 2.3l-1.3 7.5a2.6 2.6 0 01-2.5 2.2H7zM3 10.5h4V21H3z" />),
  thumbDown: I(<path d="M7 10.5l3.6-6.9a1.9 1.9 0 013.5 1.3L13.4 9H19a2 2 0 012 2.3l-1.3 7.5a2.6 2.6 0 01-2.5 2.2H7zM3 10.5h4V21H3z" transform="translate(0 24) scale(1 -1)" />),
  /** two overlapping thumbs: the front one is filled with --icon-bg so it hides the back one's lines */
  thumbsTwo: I(<>
    <path d="M7 10.5l3.6-6.9a1.9 1.9 0 013.5 1.3L13.4 9H19a2 2 0 012 2.3l-1.3 7.5a2.6 2.6 0 01-2.5 2.2H7zM3 10.5h4V21H3z" transform="translate(-1.5 -2.6) scale(.82)" />
    <path d="M7 10.5l3.6-6.9a1.9 1.9 0 013.5 1.3L13.4 9H19a2 2 0 012 2.3l-1.3 7.5a2.6 2.6 0 01-2.5 2.2H7zM3 10.5h4V21H3z" transform="translate(4.3 2.3) scale(.82)" style={{ fill: 'var(--icon-bg, #000)' }} />
  </>, '-1 -1 26 26'),
  flame: I(<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-4 9-1.5-.5-2.5-2-2.5-3.5C5.5 10.5 5 12.5 5 15c0 4 3 7 7 7z" />),
};

export function deviceIcon(name: string, size = 48) {
  const s = { size };
  if (name === 'Phone') return <Icon.phone {...s} />;
  if (name === 'Tablet') return <Icon.tablet {...s} />;
  if (name === 'Computer') return <Icon.laptop {...s} />;
  if (name === 'Console') return <Icon.console {...s} />;
  return <Icon.tv {...s} />;
}

/* ── Generated poster art (spec §7.6, §22.7) ──────────────── */
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function palette(key: string) {
  const h = hash(key);
  const hue = h % 360;
  const hue2 = (hue + 25 + ((h >> 9) % 50)) % 360;
  const comp = (hue + 180) % 360;
  /** colour helpers with real alpha (appending hex digits to hsl() is invalid CSS) */
  const accentA = (a: number) => `hsl(${hue} 85% 55% / ${a})`;
  const cA = (a: number) => `hsl(${comp} 85% 60% / ${a})`;
  return {
    a: `hsl(${hue} 70% ${20 + ((h >> 3) % 14)}%)`,
    b: `hsl(${hue2} 80% ${7 + ((h >> 5) % 8)}%)`,
    c: `hsl(${comp} 85% 60%)`,
    accent: `hsl(${hue} 85% 55%)`,
    accentA,
    cA,
    variant: (h >> 12) % 4,
  };
}

export function GenPoster({ name, k, wide, bare }: { name: string; k: string; wide?: boolean; bare?: boolean }) {
  const p = palette(k);
  if (bare) {
    // Background-only art for heroes: no text, so it never duplicates the real title on top
    return (
      <div
        className="genposter bare"
        aria-hidden="true"
        style={{
          background: [
            `radial-gradient(55% 70% at 72% 38%, ${p.accentA(0.8)}, transparent 70%)`,
            `radial-gradient(40% 50% at 18% 80%, ${p.cA(0.33)}, transparent 70%)`,
            `linear-gradient(100deg, transparent 30%, ${p.accentA(0.14)} 48%, transparent 60%)`,
            `linear-gradient(160deg, ${p.a}, ${p.b} 65%, #000)`,
          ].join(','),
        }}
      >
        <div className="gp-shape" style={{ left: 0, right: 0, top: '58%', height: '1px', background: p.cA(0.4) }} />
      </div>
    );
  }
  const len = name.length;
  const size = wide ? (len > 24 ? '7cqw' : len > 14 ? '9cqw' : '12cqw') : len > 28 ? '11cqw' : len > 16 ? '14cqw' : len > 9 ? '18cqw' : '24cqw';
  const shape: CSSProperties[] = [
    { width: '120%', height: '60%', left: '-10%', top: '-12%', borderRadius: '50%', background: `radial-gradient(circle at 50% 70%, ${p.accent}, transparent 62%)`, opacity: 0.7 },
    { inset: 0, background: `repeating-linear-gradient(115deg, transparent 0 18px, ${p.accentA(0.14)} 18px 19px)` },
    { width: '70%', aspectRatio: '1', right: '-18%', top: '12%', borderRadius: '50%', border: `1px solid ${p.cA(0.4)}`, boxShadow: `0 0 80px ${p.accentA(0.33)} inset` },
    { left: '9%', right: '9%', top: '22%', height: '1px', background: p.c, opacity: 0.6 },
  ];
  return (
    <div className="genposter" style={{ background: `linear-gradient(160deg, ${p.a}, ${p.b} 70%, #000)`, containerType: 'inline-size' }} aria-hidden="true">
      <div className="gp-shape" style={shape[p.variant]} />
      <span className="gp-mono">B</span>
      <span className="gp-title" style={{ fontSize: size }}>{name}</span>
    </div>
  );
}

export function Poster({
  name, k, en, wide, size = 'w342', className = '', style, eager, bare,
}: { name: string; k: string; en?: Enrichment; wide?: boolean; size?: Parameters<typeof img>[1]; className?: string; style?: CSSProperties; eager?: boolean; bare?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const usable = en && en.confidence >= 0.6;
  const src = usable ? img(wide ? en.backdrop ?? en.poster : en.poster, size) : undefined;
  return (
    <div className={`poster ${wide ? 'wide' : ''} ${className}`} style={style}>
      {(!loaded || failed || !src) && <GenPoster name={name} k={k} wide={wide} bare={bare} />}
      {src && !failed && (
        <img
          src={src}
          alt={`${name} artwork`}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className={`graded ${loaded ? 'loaded' : ''}`}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

/* ── Fit-to-width text (spec §23.3) ───────────────────────── */
export function FitText({ children, className = '', max = 1000, spread = false, as: Tag = 'div', style }: { children: string; className?: string; max?: number; spread?: boolean; as?: 'div' | 'h1' | 'h2' | 'span'; style?: CSSProperties }) {
  const box = useRef<HTMLElement>(null);
  const txt = useRef<HTMLSpanElement>(null);
  const [fs, setFs] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const t = txt.current;
    if (!el || !t) return;
    const fit = () => {
      t.style.fontSize = '100px';
      const w = t.scrollWidth;
      const avail = el.clientWidth;
      if (w > 0) {
        const next = Math.min(max, (avail / w) * 100 * 0.995);
        // Write it back directly too: if `next` equals the current state React skips the
        // re-render, which would leave the temporary 100px measuring size in place.
        t.style.fontSize = `${next}px`;
        setFs(next);
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    // Web fonts can finish loading after first measure (Inter is fetched lazily on first use),
    // which changes the text width — re-fit whenever any font finishes loading.
    document.fonts?.ready.then(fit);
    document.fonts?.addEventListener?.('loadingdone', fit);
    return () => {
      ro.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', fit);
    };
  }, [children, max, spread]);
  if (spread) {
    // Letter-spaced wordmark: letters justified edge to edge (spec §23.3)
    const letters = children.split('');
    return (
      <Tag className={`fit spread ${className}`} style={{ display: 'flex', justifyContent: 'space-between', width: '100%', lineHeight: 0.86, fontSize: `min(${max}px, calc(var(--fitw, 100vw) / ${letters.length * 0.62}))`, ...style }} aria-label={children}>
        {letters.map((ch, i) => (
          <span key={i} aria-hidden="true" style={{ display: 'inline-block', animationDelay: `${i * 70}ms` }}>
            {ch === ' ' ? ' ' : ch}
          </span>
        ))}
      </Tag>
    );
  }
  const content = children;
  return (
    <Tag ref={box as never} className={`fit ${className}`} style={{ width: '100%', whiteSpace: 'nowrap', lineHeight: 0.86, ...style }}>
      <span ref={txt} style={{ fontSize: fs ? `${fs}px` : '100px', display: 'inline-block', visibility: fs ? 'visible' : 'hidden' }}>
        {content}
      </span>
    </Tag>
  );
}

/* ── Mask word reveal (spec §17.7) ────────────────────────── */
export function Words({ text, delay = 0, stagger = 60, className = '' }: { text: string; delay?: number; stagger?: number; className?: string }) {
  return (
    <span className={className} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span key={i} className="mask" style={{ display: 'inline-block', marginRight: '0.22em', verticalAlign: 'top' }} aria-hidden="true">
          <span style={{ '--d': `${delay + i * stagger}ms` } as CSSProperties}>{w}</span>
        </span>
      ))}
    </span>
  );
}

/* ── Odometer: each digit rolls vertically, leftmost first ── */
export function Odometer({ value, delay = 0, duration = 1600, onDone, className = '' }: { value: number; delay?: number; duration?: number; onDone?: () => void; className?: string }) {
  const str = Math.round(value).toLocaleString('en-US');
  const [go, setGo] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGo(true), delay + 30);
    const t2 = onDone ? setTimeout(onDone, delay + duration) : undefined;
    return () => {
      clearTimeout(t);
      if (t2) clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  let di = 0;
  const digits = str.replace(/,/g, '').length;
  return (
    <span className={`odometer tabular ${className}`} aria-label={str} role="img">
      {str.split('').map((ch, i) => {
        if (ch === ',')
          return (
            <span key={i} style={{ opacity: go ? 1 : 0, transition: `opacity 300ms ${duration}ms` }} aria-hidden="true">
              ,
            </span>
          );
        const n = Number(ch);
        const idx = di++;
        const spins = 1 + (digits - idx);
        const target = spins * 10 + n;
        return (
          <span key={i} className="odo-digit" aria-hidden="true">
            <span
              className="odo-reel"
              style={{
                // the reel holds target+1 rows; translate % is relative to the reel's own height
                transform: `translateY(${go ? (-100 * target) / (target + 1) : 0}%)`,
                transition: `transform ${duration - idx * 90}ms cubic-bezier(.2,.75,.15,1) ${idx * 90}ms`,
              }}
            >
              {Array.from({ length: target + 1 }, (_, j) => (
                <span key={j}>{j % 10}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/* ── Count-up for small inline numbers ─────────────────────── */
export function CountUp({ to, duration = 1200, delay = 0, format = (n: number) => Math.round(n).toLocaleString('en-US') }: { to: number; duration?: number; delay?: number; format?: (n: number) => string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      setV(to * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration, delay]);
  return <span className="tabular">{format(v)}</span>;
}

export function Toggle({ on, onChange, children }: { on: boolean; onChange: (b: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="toggle" onClick={() => onChange(!on)}>
      <span className="knob" />
      <span>{children}</span>
    </button>
  );
}

export function Avatar({ color, label, size = 120 }: { color: string; label: string; size?: number }) {
  const ink = color === '#F5F2EB' ? '#000' : '#F5F2EB';
  return (
    <div className="avatar" style={{ width: size, height: size, background: color, color: ink }} aria-hidden="true">
      <span style={{ fontSize: size * 0.5 }}>{label.slice(0, 1).toUpperCase()}</span>
    </div>
  );
}
