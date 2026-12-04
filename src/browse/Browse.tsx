import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { possessive, useStore } from '../lib/store';
import type { Stats, TitleStat } from '../engine/types';
import { fmtDate, fmtHours, fmtInt, fmtTime, MONTHS } from '../engine/format';
import { dayNum } from '../engine/stats';
import { Icon, Poster } from '../components/ui';
import { Footer, SampleNudge } from '../components/chrome';
import { img } from '../lib/enrich';
import { openTip, tipsOn } from '../lib/support';
import { track } from '../lib/analytics';

interface Row { id: string; title: string; items: TitleStat[]; kind?: 'top10' | 'progress' }

function matchPct(s: Stats, t: TitleStat) {
  const sorted = s.titles.map((x) => x.seconds).sort((a, b) => a - b);
  const rank = sorted.findIndex((x) => x >= t.seconds) / Math.max(1, sorted.length - 1);
  return Math.round(70 + rank * 29);
}

function buildRows(s: Stats, enrich: ReturnType<typeof useStore>['enrich']): Row[] {
  const rows: Row[] = [];
  const top = s.top[0];
  rows.push({ id: 'top10', title: `Your Top 10 in ${s.year}`, items: s.top.slice(0, 10), kind: 'top10' });
  if (s.continueWatching.length) rows.push({ id: 'cw', title: 'Continue watching', items: s.continueWatching, kind: 'progress' });
  if (s.weekendBinges.length) rows.push({ id: 'wk', title: 'Binged in a weekend', items: s.weekendBinges });
  if (s.lateNight.length) rows.push({ id: 'late', title: 'Your 3am picks', items: s.lateNight.slice(0, 20) });
  const rewatched = s.titles.filter((t) => t.kind === 'series' ? t.plays > t.episodes : t.plays > 1).sort((a, b) => b.plays - a.plays);
  if (rewatched.length) rows.push({ id: 'rw', title: 'Comfort rewatches', items: rewatched });
  if (s.cancelled.length) rows.push({ id: 'cx', title: 'Cancelled after one episode', items: s.cancelled });
  if (top) {
    const a = dayNum(top.firstSeen) - 7;
    const b = dayNum(top.lastSeen) + 7;
    const near = s.top.filter((t) => t !== top && dayNum(t.firstSeen) >= a && dayNum(t.firstSeen) <= b).slice(0, 20);
    if (near.length >= 2) rows.push({ id: 'byw', title: `Because you watched ${top.name}`, items: near });
  }
  // Genre rows from enrichment
  const g = new Map<string, TitleStat[]>();
  for (const t of s.top) {
    const e = enrich[t.key];
    if (!e || e.confidence < 0.6) continue;
    const name = e.genres[0];
    if (name) (g.get(name) ?? g.set(name, []).get(name)!).push(t);
  }
  [...g].filter(([, l]) => l.length >= 3).sort((a, b) => b[1].length - a[1].length).slice(0, 3)
    .forEach(([name, list]) => rows.push({ id: 'g-' + name, title: `Your ${name} era`, items: list }));
  const films = s.titles.filter((t) => t.kind === 'film').sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));
  if (films.length) rows.push({ id: 'films', title: 'Films you finished', items: films });
  for (let m = 0; m < 12; m++) {
    const list = s.top.filter((t) => t.list.some((p) => Number(p.date.slice(5, 7)) - 1 === m));
    if (list.length) rows.push({ id: 'm' + m, title: MONTHS[m], items: list });
  }
  return rows;
}

export function Browse() {
  const store = useStore();
  const { stats, enrich, go, who, year, setMenuOpen } = store;
  const [open, setOpen] = useState<TitleStat | null>(null);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [idle, setIdle] = useState(false);
  const [crt, setCrt] = useState(false);
  const rows = useMemo(() => (stats ? buildRows(stats, enrich) : []), [stats, enrich]);

  // Idle screensaver (spec §17.13) + konami code
  useEffect(() => {
    let t = setTimeout(() => setIdle(true), 60000);
    const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'];
    let pos = 0;
    const wake = (e: Event) => {
      setIdle(false);
      clearTimeout(t);
      t = setTimeout(() => setIdle(true), 60000);
      if (e instanceof KeyboardEvent) {
        pos = e.key === seq[pos] ? pos + 1 : e.key === seq[0] ? 1 : 0;
        if (pos === seq.length) {
          setCrt((c) => !c);
          pos = 0;
        }
      }
    };
    const evs = ['pointermove', 'keydown', 'scroll', 'touchstart'];
    evs.forEach((e) => addEventListener(e, wake, { passive: true }));
    return () => {
      clearTimeout(t);
      evs.forEach((e) => removeEventListener(e, wake));
    };
  }, []);

  if (!stats) return null;
  const hero = stats.top[0];
  const he = hero ? enrich[hero.key] : undefined;
  const results = q.trim()
    ? stats.titles.filter((t) => t.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => b.plays - a.plays)
    : [];

  return (
    <main className={`browse ${crt ? 'crt' : ''}`}>
      <div className="browse-tools">
        <button className={`search-toggle ${searching ? 'on' : ''}`} onClick={() => setSearching((x) => !x)} aria-label="Search your history">
          <Icon.search size={20} />
        </button>
        {searching && (
          <input className="search micro" autoFocus placeholder="When did I watch…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search your history" />
        )}
      </div>

      {q.trim() ? (
        <section className="search-results">
          <p className="micro">{results.length} results for “{q}”</p>
          <div className="grid">
            {results.map((t) => (
              <Card key={t.key} t={t} s={stats} onOpen={setOpen} />
            ))}
          </div>
          {!results.length && <p className="serif muted">Nothing. You never watched it, or you’re in denial.</p>}
        </section>
      ) : (
        <>
          {hero && (
            <section className="browse-hero">
              <div className="bh-media">
                <Poster name={hero.name} k={hero.key} en={he} wide bare size="w1280" className="kb" eager />
              </div>
              <div className="bh-scrim" />
              <div className="bh-copy">
                <p className="micro">{possessive(who)} #1 of {year}</p>
                {he?.logo && he.confidence >= 0.6 ? (
                  <img className="bh-logo" src={img(he.logo, 'w500')} alt={hero.name} />
                ) : (
                  <h1 className="xl">{hero.name}</h1>
                )}
                <p className="bh-meta micro">
                  <span className="match">{matchPct(stats, hero)}% Match</span>
                  <span>{hero.kind === 'series' ? `${fmtInt(hero.plays)} episodes` : 'Film'}</span>
                  <span>{fmtHours(hero.seconds).text}</span>
                  <span>{fmtDate(hero.firstSeen)} → {fmtDate(hero.lastSeen)}</span>
                </p>
                <div className="row">
                  <button className="btn light" onClick={() => go('story')}><Icon.play /> Play your story</button>
                  <button className="btn" onClick={() => setOpen(hero)}><Icon.info /> More info</button>
                </div>
                <div className="row bh-extra">
                  {!store.isSample && <button className="btn outline" onClick={() => go('share')}><Icon.share /> Share</button>}
                  {tipsOn && <button className="btn outline" onClick={() => openTip('browse')}>🍿 Fund my next binge</button>}
                  {!store.isSample && <button className="btn outline hide-phone" onClick={() => go('upload')}><Icon.upload /> Upload another file</button>}
                  {store.isSample && <button className="btn light hide-phone" onClick={() => { track('sample_cta', { where: 'browse' }); go('upload'); }}><Icon.upload /> Try it with yours</button>}
                </div>
              </div>
            </section>
          )}
          {stats.totals.titles < 4 && (
            <p className="serif empty-note">A short season. Every great series starts somewhere.</p>
          )}
          <div className="browse-nudge"><SampleNudge where="browse" compact /></div>
          <div className="rows">
            {rows.map((r) => (
              <RowView key={r.id} row={r} s={stats} onOpen={setOpen} />
            ))}
          </div>
        </>
      )}
      <nav className="tabbar" aria-label="Sections">
        <button onClick={() => go('story', { storyAt: 'persona' })}><span className="micro">Persona</span></button>
        <button onClick={() => go('upload')}><span className="micro">New file</span></button>
        {!store.isSample && <button onClick={() => go('share')}><span className="micro">Share</span></button>}
        <button onClick={() => setMenuOpen(true)}><span className="micro">More</span></button>
      </nav>
      <Footer />
      {open && <Detail t={open} s={stats} onClose={() => setOpen(null)} />}
      {idle && hero && <Screensaver t={hero} />}
    </main>
  );
}

function RowView({ row, s, onOpen }: { row: Row; s: Stats; onOpen: (t: TitleStat) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const sec = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { rootMargin: '0px 0px -10% 0px' });
    if (sec.current) io.observe(sec.current);
    return () => io.disconnect();
  }, []);
  const page = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: 'smooth' });
  return (
    <section ref={sec} className={`brow ${seen ? 'seen' : ''} ${row.kind ? 'brow-' + row.kind : ''}`} aria-label={row.title}>
      <h2 className="m brow-title">{row.title}</h2>
      <hr className="rule" />
      <div className="brow-wrap">
        <button className="brow-arrow l" onClick={() => page(-1)} aria-label="Scroll left"><Icon.left size={28} /></button>
        <div className="brow-track" ref={ref}>
          {row.items.map((t, i) => (
            <Card key={t.key} t={t} s={s} onOpen={onOpen} rank={row.kind === 'top10' ? i + 1 : undefined} progress={row.kind === 'progress'} />
          ))}
        </div>
        <button className="brow-arrow r" onClick={() => page(1)} aria-label="Scroll right"><Icon.right size={28} /></button>
      </div>
    </section>
  );
}

function Card({ t, s, onOpen, rank, progress }: { t: TitleStat; s: Stats; onOpen: (t: TitleStat) => void; rank?: number; progress?: boolean }) {
  const { enrich } = useStore();
  const e = enrich[t.key];
  const [hover, setHover] = useState(false);
  const timer = useRef<number | null>(null);
  const total = e?.episodes && e.confidence >= 0.6 ? e.episodes : null;
  const prog = total ? Math.min(1, t.episodes / total) : Math.min(0.92, 0.2 + t.episodes / (t.episodes + 6));
  return (
    <div
      className={`card ${rank ? 'ranked' : ''} ${hover ? 'hover' : ''}`}
      // hover preview is for real mice only; on phones a tap goes straight to the details
      onPointerEnter={(ev) => { if (ev.pointerType === 'mouse') timer.current = window.setTimeout(() => setHover(true), 300); }}
      onPointerLeave={() => {
        if (timer.current) clearTimeout(timer.current);
        setHover(false);
      }}
    >
      {rank && <span className="card-rank outline-num" aria-hidden="true">{rank}</span>}
      <button
        className="card-btn"
        onClick={() => onOpen(t)}
        aria-label={`${t.name}, ${t.plays} plays. Open details`}>
        {rank ? (
          <Poster name={t.name} k={t.key} en={e} size="w342" />
        ) : (
          <>
            <Poster name={t.name} k={t.key} en={e} wide size="w780" />
            {e?.backdrop && (e.logo && e.confidence >= 0.6 ? (
              <img className="card-logo" src={img(e.logo, 'w500')} alt="" loading="lazy" />
            ) : (
              <span className="card-logo-text">{t.name}</span>
            ))}
          </>
        )}
        {progress && (
          <span className="cw-bar" aria-hidden="true">
            <span style={{ '--p': prog } as CSSProperties} />
          </span>
        )}
      </button>
      <div className="card-info">
        <span className="micro card-name">{t.name}</span>
        <span className="micro muted">{t.kind === 'series' ? `${t.episodes} ep${t.episodes === 1 ? '' : 's'}` : 'Film'} · {fmtDate(t.lastSeen)}</span>
      </div>
      {hover && (
        <div className="card-pop micro" aria-hidden="true">
          <span className="match">{matchPct(s, t)}% Match</span>
          <span>{fmtHours(t.seconds).text}</span>
          <span>{fmtDate(t.firstSeen)} → {fmtDate(t.lastSeen)}</span>
          {e?.genres?.length ? <span className="muted">{e.genres.slice(0, 2).join(' · ')}</span> : null}
        </div>
      )}
    </div>
  );
}

function Detail({ t, s, onClose }: { t: TitleStat; s: Stats; onClose: () => void }) {
  const { enrich, go, isSample } = useStore();
  const e = enrich[t.key];
  const seasons = useMemo(() => {
    const m = new Map<string, typeof t.list>();
    for (const p of t.list) {
      const k = p.season ?? (t.kind === 'film' ? 'Viewings' : 'Episodes');
      (m.get(k) ?? m.set(k, []).get(k)!).push(p);
    }
    return [...m];
  }, [t]);
  const [season, setSeason] = useState(seasons[0]?.[0] ?? '');
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => ev.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    panel.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [onClose]);
  const eps = seasons.find(([k]) => k === season)?.[1] ?? [];
  const seenCount = new Map<string, number>();
  const dates = t.list.map((p) => dayNum(p.date));
  let gap = 0;
  for (let i = 1; i < dates.length; i++) gap = Math.max(gap, dates[i] - dates[i - 1]);
  // portal to <body>: the page wrapper is its own stacking context, which would put the header on top
  return createPortal(
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={t.name} tabIndex={-1} ref={panel} onClick={(ev) => ev.stopPropagation()}>
        <button className="modal-close micro nav-link active" onClick={onClose}>CLOSE</button>
        <div className="modal-hero">
          <Poster name={t.name} k={t.key} en={e} wide bare size="w1280" eager />
          <div className="bh-scrim" />
          <div className="modal-title">
            {e?.logo && e.confidence >= 0.6 ? <img className="bh-logo" src={img(e.logo, 'w500')} alt={t.name} /> : <h2 className="l">{t.name}</h2>}
          </div>
        </div>
        <div className="modal-body">
          <p className="bh-meta micro">
            <span className="match">{matchPct(s, t)}% Match</span>
            <span>{t.kind === 'series' ? `${t.plays} plays · ${t.episodes} episodes` : `${t.plays} viewing${t.plays > 1 ? 's' : ''}`}</span>
            <span>{fmtHours(t.seconds).text}</span>
            {e?.year && <span>{e.year}</span>}
            {e?.genres?.length ? <span>{e.genres.slice(0, 3).join(' · ')}</span> : null}
          </p>
          <div className="timeline">
            <div><span className="micro muted">Started</span><span className="m">{fmtDate(t.firstSeen, { year: true })}</span></div>
            <div><span className="micro muted">Last watched</span><span className="m">{fmtDate(t.lastSeen, { year: true })}</span></div>
            <div><span className="micro muted">Longest gap</span><span className="m">{gap} day{gap === 1 ? '' : 's'}</span></div>
            {e?.cast?.length ? <div><span className="micro muted">Cast</span><span className="serif">{e.cast.slice(0, 3).join(', ')}</span></div> : null}
          </div>
          <div className="ep-head">
            <h3 className="m">{t.kind === 'film' ? 'Your viewings' : 'Episodes'}</h3>
            {seasons.length > 1 && (
              <select className="season-select micro" value={season} onChange={(ev) => setSeason(ev.target.value)} aria-label="Season">
                {seasons.map(([k, l]) => <option key={k} value={k}>{k} ({l.length})</option>)}
              </select>
            )}
          </div>
          <hr className="rule" />
          <ol className="eps">
            {eps.map((p, i) => {
              const n = (seenCount.get(p.epKey) ?? 0) + 1;
              seenCount.set(p.epKey, n);
              return (
                <li key={i} className="ep" style={{ animationDelay: `${Math.min(i, 20) * 35}ms` }}>
                  <span className="ep-check"><Icon.check size={16} /></span>
                  <span className="serif ep-name">{p.episode ?? p.show}{n > 1 ? <span className="micro muted"> · rewatch ×{n}</span> : null}</span>
                  <span className="micro muted tabular">{fmtDate(p.date, { weekday: true, year: true })}{p.minute !== undefined ? ` · ${fmtTime(p.minute)}` : ''}</span>
                </li>
              );
            })}
          </ol>
          {!isSample && <div className="row" style={{ marginTop: 24 }}>
            <button
              className="btn primary"
              onClick={() => {
                sessionStorage.setItem('binged:shareTitle', t.key);
                go('share');
              }}
            >
              <Icon.share /> Share this show
            </button>
          </div>}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Screensaver({ t }: { t: TitleStat }) {
  const { enrich } = useStore();
  const box = useRef<HTMLDivElement>(null);
  const [hue, setHue] = useState(0);
  const [corner, setCorner] = useState(false);
  useEffect(() => {
    let x = 40, y = 60, vx = 1.6, vy = 1.3, raf = 0;
    const tick = () => {
      const el = box.current;
      if (!el) return;
      const w = el.offsetWidth, h = el.offsetHeight;
      x += vx;
      y += vy;
      let hitX = false, hitY = false;
      if (x <= 0 || x + w >= innerWidth) { vx = -vx; hitX = true; x = Math.max(0, Math.min(x, innerWidth - w)); }
      if (y <= 0 || y + h >= innerHeight) { vy = -vy; hitY = true; y = Math.max(0, Math.min(y, innerHeight - h)); }
      if (hitX || hitY) setHue((v) => (v + 67) % 360);
      if (hitX && hitY) setCorner(true);
      el.style.transform = `translate(${x}px, ${y}px)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="screensaver" aria-hidden="true">
      <div className="ss-box" ref={box} style={{ filter: `hue-rotate(${hue}deg)` }}>
        <Poster name={t.name} k={t.key} en={enrich[t.key]} size="w185" />
      </div>
      {corner && <p className="l ss-corner">It finally happened.</p>}
    </div>
  );
}
