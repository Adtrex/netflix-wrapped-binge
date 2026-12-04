import { useEffect, useMemo, useRef, useState, type CSSProperties, type ComponentType } from 'react';
import type { EpisodeId, Stats, TitleStat } from '../engine/types';
import { possessive, useStore } from '../lib/store';
import { sound } from '../audio/sound';
import { openTip, tipsOn } from '../lib/support';
import { comparisons, fmtClock, fmtDate, fmtHours, fmtInt, fmtTime, MON, MONTHS, pct, spell, WEEKDAYS } from '../engine/format';
import { countryShares, dayNum, fromDayNum, genreShares } from '../engine/stats';
import { CountUp, deviceIcon, FitText, Icon, Odometer, Poster, Words } from '../components/ui';
import { PersonaArt } from './persona-art';
import { buildSentence, characterLines } from './copy';

export interface SlideApi {
  release: (extraMs?: number) => void;
  next: () => void;
  go: (id: EpisodeId) => void;
  restart: () => void;
}
export interface SlideProps {
  s: Stats;
  store: ReturnType<typeof useStore>;
  api: SlideApi;
  who: string;
  nextTeaser?: string;
  nextTitle?: string;
  nextNum: number;
}

/** Fire callbacks at given ms offsets after mount (sound cues on one timeline, spec §17.1.4). */
function useCues(cues: [number, () => void][]) {
  useEffect(() => {
    const ts = cues.map(([ms, fn]) => setTimeout(fn, ms));
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
function useStep(times: number[]) {
  const [step, setStep] = useState(0);
  useCues(times.map((t, i) => [t, () => setStep(i + 1)]));
  return step;
}
const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;
const en = (p: SlideProps, t?: TitleStat) => (t ? p.store.enrich[t.key] : undefined);

/* ── Chapter cards ─────────────────────────────────────────── */
function Chapter({ n, t }: { n: string; t: string }) {
  useCues([[150, () => sound.play('whoosh')]]);
  return (
    <div className="slide chapter-card">
      <p className="micro fade-up">{n}</p>
      <h2 className="xl">
        <Words text={t} delay={150} />
      </h2>
      <hr className="rule draw" style={{ width: 'min(520px, 70vw)', marginTop: 24, animationDelay: '500ms' }} />
    </div>
  );
}

/* ── E1 Previously On… ─────────────────────────────────────── */
function Previously(p: SlideProps) {
  const f = p.s.first!;
  const step = useStep([1300, 2200, 3400]);
  useCues([[0, () => sound.play('tapestop', { vol: 0.5 })], [2200, () => sound.play('pop')]]);
  const t = p.s.titles.find((x) => x.key === f.titleKey);
  const months = [...MON].reverse();
  const time = f.minute !== undefined ? ` at ${fmtTime(f.minute)}` : '';
  return (
    <div className="slide previously">
      {step < 1 && (
        <div className="rewind" aria-hidden="true">
          {months.map((m, i) => (
            <span key={m} className="rewind-m display" style={d(i * 90)}>{m}</span>
          ))}
          <div className="scanlines" />
        </div>
      )}
      {step >= 1 && (
        <div className="prev-grid">
          <div className="prev-copy">
            <p className="micro">Previously on {possessive(p.who)} {p.s.year}</p>
            <h2 className="l" style={{ marginTop: 14 }}>
              <Words text={`It all started on ${fmtDate(f.date, { weekday: true })}${time} with…`} />
            </h2>
            {step >= 2 && (
              <p className="xl first-title fade-up">
                <span className="hl">{f.show}</span>
              </p>
            )}
            {step >= 3 && f.kind === 'series' && <p className="serif fade-up muted">{[f.season, f.episode].filter(Boolean).join(' · ')}</p>}
          </div>
          <div className={`prev-poster ${step >= 2 ? 'on' : ''}`}>
            {t && <Poster name={t.name} k={t.key} en={en(p, t)} size="w500" eager />}
          </div>
        </div>
      )}
      <div className="vhs micro" aria-hidden="true">
        <span className="rec">{step < 1 ? '◀◀ REW' : '▶ PLAY'}</span>
      </div>
    </div>
  );
}

/* ── E2 By the Numbers ─────────────────────────────────────── */
function Numbers(p: SlideProps) {
  const t = p.s.totals;
  const hours = Math.round(t.seconds / 3600);
  const step = useStep([2300, 4300, 6000]);
  const cmp = useMemo(() => {
    const list = comparisons(hours);
    return list[(t.plays + t.titles) % Math.max(1, list.length)];
  }, [hours, t.plays, t.titles]);
  const ticks = useRef(0);
  useCues([
    ...Array.from({ length: 16 }, (_, i) => [200 + i * 95, () => sound.play('tick', { vol: 0.6 + (ticks.current++ % 2) * 0.2 })] as [number, () => void]),
    [1850, () => { sound.play('drop', { vol: 0.9 }); sound.vibrate(20); }],
    [4300, () => sound.play('whoosh')],
  ]);
  const days = (t.seconds / 86400).toFixed(1);
  return (
    <div className="slide numbers">
      <p className="micro fade-up">{t.estimated ? 'Hours watched (estimated)' : 'Hours watched'}</p>
      <div className="mega-num">
        <Odometer value={hours} duration={1800} />
      </div>
      {step >= 1 && (
        <p className="l fade-up">
          That’s <span className="hl">{days} days</span> straight.
        </p>
      )}
      {step >= 2 && cmp && (
        <div className="cmp fade-up">
          <div className="planes" aria-hidden="true">
            {Array.from({ length: Math.min(12, cmp.count) }, (_, i) => (
              <span key={i} className="plane" style={d(i * 120)}>
                {cmp.unit.includes('flight') ? '✈' : cmp.unit.includes('football') ? '◉' : cmp.unit.includes('sleep') ? '☾' : '▮'}
              </span>
            ))}
          </div>
          <p className="serif big-serif">
            You could’ve done <b><CountUp to={cmp.count} duration={1300} /></b> {cmp.unit} instead.
          </p>
        </div>
      )}
      {step >= 3 && (
        <div className="stat-row fade-up">
          {[
            [t.titles, 'titles'],
            [t.episodes, 'episodes'],
            [t.films, 'films'],
            [t.days, 'days with Netflix'],
          ].map(([n, l]) => (
            <div key={l as string}>
              <span className="l tabular">{fmtInt(n as number)}</span>
              <span className="micro">{l}</span>
            </div>
          ))}
        </div>
      )}
      {t.untitled > 0 && step >= 3 && <p className="micro muted fade-up" style={{ marginTop: 14 }}>{t.untitled} plays had no title in your file. We counted them anyway.</p>}
    </div>
  );
}

/* ── Quiz: guess your #1 (Spotify 2025-style interactive moment) ── */
function Quiz(p: SlideProps) {
  const opts = useMemo(() => {
    const pool = p.s.top.slice(1, 8);
    const picks = [...pool].sort((a, b) => ((a.key.length * 7) % 5) - ((b.key.length * 7) % 5)).slice(0, 3);
    const all = [p.s.top[0], ...picks];
    return all.sort((a, b) => (a.key > b.key ? 1 : -1));
  }, [p.s.top]);
  const [choice, setChoice] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => !choice && pick(null), 14000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choice]);
  const pick = (k: string | null) => {
    setChoice(k ?? '__none');
    const right = k === p.s.top[0].key;
    sound.play(right ? 'sparkle' : 'buzz');
    p.api.release(2500);
  };
  const right = choice === p.s.top[0].key;
  return (
    <div className="slide quiz">
      <p className="micro fade-up">Pop quiz</p>
      <h2 className="l"><Words text="Which one did you watch the most?" /></h2>
      <div className="quiz-grid no-tap">
        {opts.map((t, i) => (
          <button
            key={t.key}
            className={`quiz-opt fade-up ${choice ? (t.key === p.s.top[0].key ? 'right' : t.key === choice ? 'wrong' : 'out') : ''}`}
            style={d(300 + i * 90)}
            disabled={!!choice}
            onClick={() => pick(t.key)}
          >
            <Poster name={t.name} k={t.key} en={en(p, t)} size="w342" />
            <span className="micro">{t.name}</span>
          </button>
        ))}
      </div>
      {choice && (
        <p className="m fade-up quiz-verdict">
          {choice === '__none' ? `Time’s up. It was ${p.s.top[0].name}.` : right ? 'Correct. Obviously.' : `Close. It was ${p.s.top[0].name}.`}
        </p>
      )}
    </div>
  );
}

/* ── E3 Your Top 10 ─────────────────────────────────────────── */
function Top10(p: SlideProps) {
  const top = p.s.top.slice(0, 10);
  const n = top.length;
  const times = Array.from({ length: n - 1 }, (_, i) => 500 + i * 620);
  const oneAt = 500 + (n - 1) * 620 + 900;
  const step = useStep([...times, oneAt - 700, oneAt]);
  useCues([
    ...times.map((t, i) => [t, () => sound.play('tom', { pitch: i })] as [number, () => void]),
    [oneAt - 700, () => sound.hush(1.4)],
    [oneAt, () => { sound.play('impact'); sound.play('sparkle'); sound.vibrate([30, 40, 60]); }],
  ]);
  const revealed = (rank: number) => rank >= n - step + 1 && rank > 1; // 10 → 2
  const suspense = step >= n;
  const oneOn = step >= n + 1;
  return (
    <div className={`slide top10 ${suspense && !oneOn ? 'suspense' : ''}`}>
      <div className="top10-head">
        <p className="micro">Your Top 10 in {p.s.year}</p>
        <h2 className="l">The Top 10</h2>
      </div>
      <div className="top10-body">
        <ol className="top10-list">
          {top.slice(1).map((t, i) => {
            const rank = i + 2;
            return (
              <li key={t.key} className={`t10 ${revealed(rank) ? 'on shake' : ''}`}>
                <span className="t10-num outline-num">{rank}</span>
                <Poster name={t.name} k={t.key} en={en(p, t)} size="w185" className="t10-poster" />
                <span className="t10-meta">
                  <span className="m">{t.name}</span>
                  <span className="micro muted">{t.kind === 'series' ? `${t.plays} episodes` : 'Film'}</span>
                </span>
              </li>
            );
          })}
        </ol>
        <div className={`t10-one ${oneOn ? 'on' : ''}`}>
          <span className="t10-num one outline-num">1</span>
          <div className="t10-one-poster">
            <Poster name={top[0].name} k={top[0].key} en={en(p, top[0])} size="w500" eager />
            <div className="light-sweep" />
          </div>
          <p className="m" style={{ marginTop: 12 }}>{top[0].name}</p>
        </div>
      </div>
    </div>
  );
}

/* ── E4 The One ─────────────────────────────────────────────── */
function TheOne(p: SlideProps) {
  const t = p.s.top[0];
  const e = en(p, t);
  const step = useStep([900, 1800, 2700]);
  useCues([[0, () => sound.hush(0.8)], [700, () => sound.play('impact', { vol: 0.6 })]]);
  const span = dayNum(t.lastSeen) - dayNum(t.firstSeen) + 1;
  const line =
    t.kind === 'series'
      ? t.seasons.length > 1
        ? `You got through ${spell(t.seasons.length)} seasons in ${fmtInt(span)} days.`
        : span <= 10
          ? `All of it in ${spell(span)} days.`
          : `From ${fmtDate(t.firstSeen)} to ${fmtDate(t.lastSeen)}. Loyal.`
      : `You watched it ${spell(t.plays)} times.`;
  return (
    <div className="slide theone">
      <div className="theone-bg">
        <Poster name={t.name} k={t.key} en={e} wide bare size="w1280" className="kb" eager />
      </div>
      <div className="theone-scrim" />
      <div className="theone-copy">
        <p className="micro fade-up">Your number one</p>
        {e?.logo && e.confidence >= 0.6 ? (
          <img className="theone-logo fade-up" src={`https://image.tmdb.org/t/p/w500${e.logo}`} alt={t.name} />
        ) : (
          <div className="fade-up" style={d(100)}>
            <FitText className="display" max={200}>{t.name.toUpperCase()}</FitText>
          </div>
        )}
        <div className="subs">
          {step >= 1 && <p className="sub fade-up">{t.kind === 'series' ? `${fmtInt(t.plays)} episodes.` : 'Your film of the year.'}</p>}
          {step >= 2 && <p className="sub fade-up">{fmtHours(t.seconds).text} of your life{p.s.totals.estimated ? ' (roughly)' : ''}.</p>}
          {step >= 3 && <p className="sub fade-up">{line}</p>}
        </div>
      </div>
    </div>
  );
}

/* ── Next Episode card (post-play autoplay, spec §3.2) ──────── */
function NextEp(p: SlideProps) {
  const t = p.s.top[0];
  useCues([1000, 2000, 3000, 4000].map((ms) => [ms, () => sound.play('tick', { vol: 0.5 })] as [number, () => void]));
  const [n, setN] = useState(5);
  useEffect(() => {
    const i = setInterval(() => setN((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(i);
  }, []);
  return (
    <div className="slide nextep">
      <div className="nextep-thumb">
        <Poster name={t.name} k={t.key} en={en(p, t)} wide size="w780" />
        <span className="micro">Now playing · {possessive(p.who)} {p.s.year}</span>
      </div>
      <button className="nextep-card no-tap" onClick={p.api.next}>
        <span className="ring" aria-hidden="true">
          <svg viewBox="0 0 44 44"><circle className="ring-track" cx="22" cy="22" r="20" /><circle className="ring-fill" cx="22" cy="22" r="20" /></svg>
          <span className="ring-n tabular">{n}</span>
        </span>
        <span className="micro">Next episode</span>
        <span className="l">E{p.nextNum} “{p.nextTitle}”</span>
        <span className="serif">{p.nextTeaser}</span>
      </button>
    </div>
  );
}

/* ── E5 Are You Still Watching? ────────────────────────────── */
function StillWatching(p: SlideProps) {
  const b = p.s.biggestDay!;
  const showT = p.s.titles.find((t) => t.name === b.topShow);
  const [phase, setPhase] = useState<'show' | 'prompt' | 'break' | 'reveal'>('show');
  useCues([
    [2600, () => { sound.hush(30); setPhase('prompt'); sound.play('pop'); }],
  ]);
  useEffect(() => {
    if (phase !== 'prompt') return;
    const t = setTimeout(() => answer(), 9000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
  // never let the prompt's silence leak into the next slide
  useEffect(() => () => sound.unduck(), []);
  const answer = () => {
    if (phase !== 'prompt') return;
    setPhase('break');
    sound.play('click');
    sound.unduck(); // music comes straight back on "Continue watching"
    setTimeout(() => {
      setPhase('reveal');
      p.api.release(5500);
    }, 700);
  };
  const wd = WEEKDAYS[new Date(dayNum(b.date) * 86400000).getUTCDay()];
  const posters = p.s.top.filter((t) => b.titles.includes(t.name)).slice(0, 6);
  return (
    <div className={`slide still ${phase}`}>
      <div className="still-show" aria-hidden="true">
        {(posters.length ? posters : [showT!]).map((t, i) => t && (
          <div key={t.key} className="still-frame" style={d(i * 700)}>
            <Poster name={t.name} k={t.key} en={en(p, t)} wide bare size="w1280" className="kb" />
          </div>
        ))}
        <div className="still-scrub"><span /></div>
      </div>
      {(phase === 'prompt' || phase === 'break') && (
        <div className="aysw no-tap" role="dialog" aria-label="Are you still watching?">
          <p className="l">Are you still watching <span className="hl">{b.topShow}</span>?</p>
          <div className="aysw-btns">
            <button className="btn light" onClick={answer} autoFocus>Continue watching</button>
            <button className="btn" onClick={answer}>Back</button>
          </div>
        </div>
      )}
      {phase === 'reveal' && (
        <div className="still-reveal">
          <h2 className="xl"><Words text="You were." /></h2>
          <p className="l fade-up" style={d(500)}>
            For <span className="hl">{b.topShowPlays} episodes</span>.
          </p>
          <p className="l fade-up" style={d(1100)}>On a {wd}.</p>
          <p className="serif muted fade-up" style={d(1700)}>{fmtDate(b.date, { year: true })} · {b.topShow}{b.plays > b.topShowPlays ? ` (+${b.plays - b.topShowPlays} other plays that day)` : ''}</p>
        </div>
      )}
    </div>
  );
}

/* ── E6 After Dark: viewing by hour, peak in red ────────────── */
function AfterDark(p: SlideProps) {
  const h = p.s.byHour!;
  const max = Math.max(...h);
  const peak = h.indexOf(max);
  const step = useStep([1900, 2900]);
  // bars rise on a soft arpeggio; the peak lights up red with a pop
  useCues([[300, () => sound.play('arp')], [1900, () => sound.play('pop')]]);
  const lines: Record<string, string> = {
    late: 'Sleep is a suggestion.',
    night: 'Prime time, your time.',
    day: 'Daytime viewing. Bold. We respect it.',
    morning: 'Breakfast and a cliffhanger.',
  };
  const mood = peak >= 23 || peak < 5 ? 'late' : peak >= 18 ? 'night' : peak >= 11 ? 'day' : 'morning';
  const night = p.s.nightShare ?? 0;
  const nightLine = night < 0.01
    ? 'Almost nothing after 11pm. Early nights, apparently.'
    : `${pct(night)} of your viewing happened between 11pm and 4am.`;
  return (
    <div className="slide afterdark">
      <div className="ad-grid">
        <div className="ad-copy">
          <p className="ad-kicker fade-up">After Dark</p>
          <h2 className="xl fade-up" style={d(150)}>Peak hour: <span className="ad-peak">{fmtClock(peak)}</span></h2>
          {step >= 2 && <p className="l ad-line fade-up">{lines[mood]}</p>}
          {step >= 2 && <p className="ad-foot fade-up" style={d(250)}>{nightLine}</p>}
        </div>
        <div className="ad-chart" role="img" aria-label={`Viewing by hour of the day; peak at ${fmtClock(peak)} with ${fmtInt(max)} plays`}>
          <div className="ad-chart-head">
            <span>Your viewing by hour</span>
            <span>{fmtInt(max)} plays at peak</span>
          </div>
          <div className="ad-bars">
            {h.map((v, hr) => (
              <div key={hr} className={`ad-bar ${hr === peak && step >= 1 ? 'on' : ''}`} style={{ '--h': v / (max || 1), '--d': `${200 + hr * 30}ms` } as CSSProperties}>
                {hr === peak && step >= 1 && <span className={`ad-pin ${hr < 2 ? 'start' : hr > 21 ? 'end' : ''}`}>{fmtClock(hr)}</span>}
                <i />
              </div>
            ))}
          </div>
          <div className="ad-axis" aria-hidden="true"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div>
        </div>
      </div>
    </div>
  );
}

/* ── Your Week (quick-export replacement for After Dark) ───── */
function Week(p: SlideProps) {
  const w = p.s.byWeekday;
  const max = Math.max(...w);
  const top = w.indexOf(max);
  const order = [1, 2, 3, 4, 5, 6, 0];
  const step = useStep([2000]);
  useCues([[300, () => sound.play('whoosh', { vol: 0.35 })], [2000, () => sound.play('drop', { vol: 0.7 })]]);
  const avg = (p.s.totals.plays - max) / 6;
  return (
    <div className="slide week">
      <p className="micro">Your week</p>
      <div className="bars week-bars">
        {order.map((di, i) => (
          <div key={di} className={`bar ${di === top ? 'top' : ''}`}>
            <span className="bar-fill" style={{ '--h': w[di] / (max || 1), animationDelay: `${300 + i * 160}ms` } as CSSProperties} />
            <span className="micro">{WEEKDAYS[di].slice(0, 3)}</span>
          </div>
        ))}
      </div>
      {step >= 1 && (
        <>
          <h2 className="xl fade-up">{WEEKDAYS[top]}s.</h2>
          <p className="l fade-up" style={d(200)}>
            {fmtInt(max)} plays. {max > avg * 1.7 ? `Almost ${Math.round(max / (avg || 1))}× any other day.` : 'Your day, every week.'}
          </p>
        </>
      )}
    </div>
  );
}

/* ── E7 Your Seasons ─────────────────────────────────────────── */
function SeasonsSlide(p: SlideProps) {
  const m = p.s.byMonth;
  const max = Math.max(...m);
  const step = useStep([2600, 3400]);
  useCues([[300, () => sound.play('whoosh', { vol: 0.35 })], [2600, () => sound.play('drop', { vol: 0.7 })]]);
  return (
    <div className="slide seasons-slide">
      <p className="micro">Your seasons</p>
      <div className="bars month-bars">
        {m.map((v, i) => (
          <div key={i} className={`bar ${i === p.s.busiestMonth ? 'top' : ''} ${i === p.s.quietestMonth ? 'quiet' : ''}`}>
            {i === p.s.busiestMonth && step >= 1 && <span className="spotlight" />}
            <span className="bar-fill" style={{ '--h': Math.max(0.02, v / (max || 1)), animationDelay: `${300 + i * 150}ms` } as CSSProperties} />
            {i === p.s.quietestMonth && step >= 1 && <span className="sticker micro">On hiatus</span>}
            <span className="micro">{MON[i]}</span>
          </div>
        ))}
      </div>
      {step >= 1 && <h2 className="l fade-up">{MONTHS[p.s.busiestMonth]} was your <span className="hl">season finale</span>.</h2>}
      {step >= 2 && <p className="serif big-serif fade-up">{MONTHS[p.s.quietestMonth]} was a hiatus. {fmtInt(m[p.s.busiestMonth])} plays vs {fmtInt(m[p.s.quietestMonth])}.</p>}
    </div>
  );
}

/* ── E8 Comfort Rewatch ─────────────────────────────────────── */
function Comfort(p: SlideProps) {
  const r = p.s.rewatch!;
  const step = useStep([1800, 3200]);
  useCues([[200, () => sound.play('mystery', { vol: 0.5 })]]);
  return (
    <div className="slide comfort">
      <div className="bokeh" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 23) % 100}%`, animationDelay: `${i * 300}ms` }} />)}</div>
      <div className="comfort-grid">
        <div className="comfort-poster">
          <Poster name={r.title.name} k={r.title.key} en={en(p, r.title)} size="w500" eager />
          <span className="rewind-icon"><Icon.rewind size={36} /></span>
        </div>
        <div>
          <p className="micro">Comfort rewatch</p>
          <p className="mega tabular">×<CountUp to={r.times} duration={1500} /></p>
          {step >= 1 && <p className="l fade-up">{r.isFilm ? `You’ve seen ${r.title.name} ${spell(r.times)} times.` : `You’ve seen this episode ${spell(r.times)} times.`}</p>}
          {!r.isFilm && step >= 1 && <p className="serif muted fade-up">{r.title.name}: {r.label}</p>}
          {step >= 2 && <p className="l fade-up hl-line">It’s not a show. It’s a home.</p>}
        </div>
      </div>
    </div>
  );
}

/* ── E9 Cancelled After One Episode ─────────────────────────── */
function Cancelled(p: SlideProps) {
  const list = p.s.cancelled.slice(0, 8);
  const stampAt = (i: number) => 1500 + i * 380;
  const step = useStep(list.map((_, i) => stampAt(i)));
  useCues(list.map((_, i) => [stampAt(i), () => { sound.play('stamp'); sound.vibrate(50); }] as [number, () => void]));
  return (
    <div className="slide cancelled">
      <div className="cx-head">
        <p className="micro">Cancelled after one episode</p>
        <h2 className="l">
          {spell(p.s.cancelled.length).replace(/^./, (c) => c.toUpperCase())} pilots. <span className="hl">Zero</span> second dates.
        </h2>
      </div>
      <div className="cx-grid" style={{ '--cols': list.length, '--rows': 1, '--mcols': list.length <= 4 ? list.length : list.length <= 6 ? 3 : 4, '--mrows': list.length <= 4 ? 1 : 2 } as CSSProperties}>
        {list.map((t, i) => (
          <div key={t.key} className={`cx-card ${step > i ? 'axed' : ''}`} style={{ animationDelay: `${i * 90}ms` }}>
            <div className="cx-art">
              <Poster name={t.name} k={t.key} en={en(p, t)} size="w342" />
              {step > i && <span className="cx-tag">Cancelled</span>}
            </div>
            <span className="cx-name">{t.name}</span>
            <span className="cx-eps">1 episode</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── E10 The Streak ─────────────────────────────────────────── */
function Streak(p: SlideProps) {
  const st = p.s.streak;
  const start = dayNum(st.start!);
  const before = 6;
  const days = Array.from({ length: Math.min(st.length, 40) + before * 2 }, (_, i) => fromDayNum(start - before + i));
  const lit = new Set(st.days);
  const n = Math.min(st.length, 40);
  const at = (i: number) => 600 + 1800 * (1 - Math.pow(1 - i / Math.max(1, n), 1.6));
  useCues([
    ...Array.from({ length: n }, (_, i) => [at(i), () => sound.play('tick', { vol: 0.35 })] as [number, () => void]),
    [at(n) + 300, () => sound.play('drop', { vol: 0.7 })],
  ]);
  const step = useStep([at(n) + 300]);
  return (
    <div className="slide streak">
      <p className="micro">The streak</p>
      <div className="cal" aria-hidden="true">
        {days.map((dd, i) => (
          <span key={dd} className={`cal-day ${lit.has(dd) ? 'lit' : ''}`} style={{ transitionDelay: lit.has(dd) ? `${at(i - before)}ms` : '0ms' }}>
            <span className="micro">{MON[Number(dd.slice(5, 7)) - 1]}</span>
            <span className="m">{Number(dd.slice(8))}</span>
          </span>
        ))}
      </div>
      <div className="streak-num">
        <span className="mega tabular"><CountUp to={st.length} duration={2200} delay={500} /></span>
        {step >= 1 && <span className="flame"><Icon.flame size={64} /></span>}
      </div>
      {step >= 1 && (
        <p className="l fade-up">
          days in a row. {fmtDate(st.start!)} → {fmtDate(st.end!)}.
        </p>
      )}
      {step >= 1 && <p className="serif muted fade-up" style={d(300)}>{st.length >= 10 ? 'Your gym coach wishes.' : 'Consistency, of a kind.'}</p>}
    </div>
  );
}

/* ── E11 Where You Watched ──────────────────────────────────── */
function Devices(p: SlideProps) {
  const list = p.s.devices!.slice(0, 4);
  const win = list[0];
  const step = useStep([2200]);
  useCues([[2200, () => sound.play(win.name === 'Phone' ? 'buzz' : 'pop')]]);
  const quip: Record<string, string> = {
    Phone: 'In bed, probably.',
    TV: 'The big screen. Cinema, but with snacks you chose.',
    Computer: 'On a laptop. “Working.”',
    Tablet: 'Tablet propped on something. Respect.',
    Console: 'Controller in hand, game not running.',
    Other: 'Somewhere mysterious.',
  };
  return (
    <div className="slide devices">
      <p className="ad-kicker fade-up">Where you watched</p>
      <h2 className="xl fade-up" style={d(150)}>{pct(win.share)} on your <span className="ad-peak">{win.name.toLowerCase()}</span>.</h2>
      {step >= 1 && <p className="l ad-line fade-up">{quip[win.name]}</p>}
      <div className="dv-who">
        {list.map((dv, i) => (
          <div key={dv.name} className={`dv-prof ${i === 0 && step >= 1 ? 'win' : ''}`} style={{ '--d': `${300 + i * 140}ms` } as CSSProperties}>
            <span className={`dv-tile t${i}`}>{deviceIcon(dv.name, 40)}</span>
            <span className="dv-name">{dv.name}</span>
            <span className="dv-pct tabular"><CountUp to={dv.share * 100} delay={300 + i * 140} format={(x) => `${Math.round(x)}%`} /></span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── E13 Movies vs Series ───────────────────────────────────── */
function MoviesVsSeries(p: SlideProps) {
  const sp = p.s.split;
  const tot = sp.filmSeconds + sp.seriesSeconds || 1;
  const series = sp.seriesSeconds / tot;
  const step = useStep([1800]);
  return (
    <div className="slide mvs">
      <p className="micro">Movies vs series</p>
      <div className="mvs-split" style={{ '--split': series } as CSSProperties}>
        <div className="mvs-side">
          <span className="mvs-pct tabular">{pct(series)}</span>
          <span className="mvs-lab">Series</span>
          <span className="mvs-sub">{fmtInt(sp.seriesPlays)} episodes · {fmtInt(fmtHours(sp.seriesSeconds).h)} hours</span>
        </div>
        <div className="mvs-side r">
          <span className="mvs-pct tabular">{pct(1 - series)}</span>
          <span className="mvs-lab">Films</span>
          <span className="mvs-sub">{fmtInt(sp.filmPlays)} {sp.filmPlays === 1 ? 'film' : 'films'} · {fmtInt(fmtHours(sp.filmSeconds).h)} hours</span>
        </div>
        <div className="mvs-bar" aria-hidden="true"><i /><b /></div>
      </div>
      {step >= 1 && <p className="l fade-up">{series > 0.5 ? (series > 0.85 ? 'Series are your whole personality.' : 'Mostly series. A film now and then, for variety.') : 'Films first. Series are a trap, and you know it.'}</p>}
    </div>
  );
}

/* ── E14 Household Battle ───────────────────────────────────── */
function Household(p: SlideProps) {
  const hh = p.s.household!;
  const max = hh[0].seconds;
  const step = useStep([2400, 3200]);
  useCues([[2400, () => sound.play('impact', { vol: 0.5 })], [3200, () => sound.play('sparkle')]]);
  const rest = hh.slice(1).reduce((a, x) => a + x.seconds, 0);
  return (
    <div className="slide household">
      <p className="micro">Household battle</p>
      <div className="race">
        {hh.map((h, i) => (
          <div key={h.profile} className="lane">
            <span className="m lane-name">{h.profile}</span>
            <div className="lane-track">
              <span className="runner" style={{ '--x': h.seconds / max, animationDelay: `${200 + i * 120}ms` } as CSSProperties}>
                {i === 0 && step >= 2 && <span className="crown" aria-hidden="true">♛</span>}
                <span className="avatar sm">{h.profile[0]}</span>
              </span>
            </div>
            <span className="micro tabular">{fmtHours(h.seconds).text}</span>
          </div>
        ))}
      </div>
      {step >= 1 && (
        <h2 className="l fade-up">
          {hh[0].seconds > rest ? `${hh[0].profile} watched more than all of you combined.` : `${hh[0].profile} takes the crown.`}
        </h2>
      )}
      {step >= 1 && hh[0].top && <p className="serif muted fade-up">Mostly {hh[0].top}. No further questions.</p>}
    </div>
  );
}

/* ── E12 Genre DNA ──────────────────────────────────────────── */
const GENRE_COLORS = ['#F5B841', '#E8604C', '#5FB7A6', '#8DA2FB', '#E9A3C9'];

type Rect = { x: number; y: number; w: number; h: number };
/** Simple treemap: split the (sorted) values into two halves of similar weight, cut along the long side, recurse. */
function treemap(vals: number[], r: Rect): Rect[] {
  if (vals.length === 1) return [r];
  const total = vals.reduce((a, v) => a + v, 0) || 1;
  let acc = 0;
  let k = 1;
  for (let i = 0; i < vals.length - 1; i++) {
    acc += vals[i];
    k = i + 1;
    if (acc >= total / 2) break;
  }
  const f = vals.slice(0, k).reduce((a, v) => a + v, 0) / total;
  const [ra, rb]: [Rect, Rect] = r.w >= r.h
    ? [{ ...r, w: r.w * f }, { ...r, x: r.x + r.w * f, w: r.w * (1 - f) }]
    : [{ ...r, h: r.h * f }, { ...r, y: r.y + r.h * f, h: r.h * (1 - f) }];
  return [...treemap(vals.slice(0, k), ra), ...treemap(vals.slice(k), rb)];
}

function Genres(p: SlideProps) {
  const g = genreShares(p.s, p.store.enrich).slice(0, 5);
  const COOK = 2600;
  const step = useStep([COOK, COOK + 900]);
  const [pctCook, setPctCook] = useState(0);
  const [flick, setFlick] = useState(0);
  useCues([
    [150, () => sound.play('riser', { vol: 0.5 })],
    [COOK, () => sound.play('drop', { vol: 0.8 })],
  ]);
  useEffect(() => {
    const t0 = performance.now();
    const id = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / (COOK - 150));
      setPctCook(Math.round(100 * (1 - Math.pow(1 - k, 2))));
      setFlick((f) => f + 1);
      if (k >= 1) clearInterval(id);
    }, 70);
    return () => clearInterval(id);
  }, []);
  // one representative title per genre (most watched, not reused), plus a pool for the "cooking" grid
  const { reps, pool } = useMemo(() => {
    const sorted = [...p.s.titles].sort((a, b) => b.seconds - a.seconds);
    const used = new Set<string>();
    const reps = g.map((x) => {
      const t = sorted.find((t) => {
        const e = en(p, t);
        return !used.has(t.key) && e && e.confidence >= 0.6 && e.genres.slice(0, 2).includes(x.name);
      });
      if (t) used.add(t.key);
      return t;
    });
    return { reps, pool: sorted.slice(0, 18) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.s, p.store.enrich]);
  const narrow = typeof window !== 'undefined' && window.innerWidth < 700;
  const rects = useMemo(() => {
    const A = narrow ? 90 : 240; // container aspect (w:h = A:100)
    return treemap(g.map((x) => x.share), { x: 0, y: 0, w: A, h: 100 }).map((r) => ({ left: (r.x / A) * 100, top: r.y, width: (r.w / A) * 100, height: r.h }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.length, narrow]);
  if (!g.length) return <Chapter n="Genre DNA" t="Still decoding your taste…" />;
  const [first, second, third] = g;
  const max = first.share;
  const cooking = step < 1;
  return (
    <div className="slide genres" style={{ '--gc': GENRE_COLORS[0] } as CSSProperties}>
      <div className="gn-head">
        <p className="micro fade-up">Your genre DNA</p>
        {cooking ? (
          <h2 className="l gn-cook-title" aria-live="polite">
            Sequencing your taste<span className="gn-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>
          </h2>
        ) : (
          <h2 className="l fade-up">
            You’re <span className="gn-hi">{pct(first.share)}</span> {first.name.toLowerCase()}
            {second && step >= 2 ? <span className="gn-sub fade-up">, with a side of {second.name.toLowerCase()}{third ? ` and a splash of ${third.name.toLowerCase()}` : ''}.</span> : '.'}
          </h2>
        )}
      </div>
      <div className="gn-stage">
        {cooking ? (
          <div className="gn-lab" aria-hidden="true">
            <div className="gn-lab-grid">
              {pool.map((t, i) => (
                <span key={t.key} className="gn-lab-cell" style={{ '--i': i } as CSSProperties}>
                  <Poster name={t.name} k={t.key} en={en(p, t)} size="w185" />
                </span>
              ))}
            </div>
            <span className="gn-scan" />
            <div className="gn-readout">
              <span className="gn-flick">{g[flick % g.length].name}</span>
              <span className="gn-meter"><i style={{ width: `${pctCook}%` }} /></span>
              <span className="gn-pctc tabular">{pctCook}%</span>
            </div>
          </div>
        ) : (
          <div className="gn-map">
            {g.map((x, i) => {
              const r = rects[i];
              const t = reps[i];
              const big = x.share / max;
              return (
                <div
                  key={x.name}
                  className="gn-tile"
                  style={{ left: `${r.left}%`, top: `${r.top}%`, width: `${r.width}%`, height: `${r.height}%`, '--c': GENRE_COLORS[i], '--d': `${i * 110}ms`, '--fs': `${Math.round(18 + 46 * Math.sqrt(big))}px` } as CSSProperties}
                >
                  <div className="gn-tile-in">
                    {t && <Poster name={t.name} k={t.key} en={en(p, t)} wide bare size="w780" />}
                    <span className="gn-tint" />
                    <span className="gn-label">
                      <b className="tabular">{pct(x.share)}</b>
                      <span>{x.name}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Around the World ───────────────────────────────────────── */
function World(p: SlideProps) {
  const c = countryShares(p.s, p.store.enrich);
  const names = useMemo(() => {
    try {
      const dn = new Intl.DisplayNames(['en'], { type: 'region' });
      return c.countries.map((x) => ({ ...x, name: dn.of(x.code) ?? x.code }));
    } catch {
      return c.countries.map((x) => ({ ...x, name: x.code }));
    }
  }, [c.countries]);
  useCues(names.slice(0, 10).map((_, i) => [400 + i * 260, () => sound.play('tick', { vol: 0.5 })] as [number, () => void]));
  const step = useStep([400 + Math.min(10, names.length) * 260 + 200]);
  return (
    <div className="slide world">
      <p className="micro">Around the world</p>
      <ul className="countries">
        {names.slice(0, 10).map((x, i) => (
          <li key={x.code} className="fade-up" style={d(400 + i * 260)}>
            <span className="l">{x.name}</span>
            <span className="micro tabular">{pct(x.share)}</span>
          </li>
        ))}
      </ul>
      {step >= 1 && (
        <h2 className="l fade-up">
          {names.length} countries · {c.languages} languages. {c.nonEnglishShare >= 0.4 ? 'Subtitles on, always.' : 'All from your sofa.'}
        </h2>
      )}
    </div>
  );
}

/* ── E15 Persona reveal (spec §17.9) ─────────────────────────── */
function PersonaSlide(p: SlideProps) {
  const per = p.s.persona;
  const [phase, setPhase] = useState<'buffer' | 'card' | 'shake' | 'flip'>('buffer');
  const [pctv, setPct] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  useCues([
    [0, () => sound.hush(4)],
    [1400, () => setPct(100)],
    [1600, () => setPhase('card')],
    [2300, () => { setPhase('shake'); sound.play('riser'); }],
    [4500, () => { setPhase('flip'); sound.play('impact'); sound.play('sparkle'); sound.vibrate([30, 40, 60]); }],
  ]);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 900);
      setPct((x) => (x >= 100 ? 100 : Math.floor(99 * (1 - Math.pow(1 - k, 3)))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const move = (e: PointerEvent) => {
      if (!card.current) return;
      const r = card.current.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.current.style.setProperty('--rx', `${-y * 16}deg`);
      card.current.style.setProperty('--ry', `${x * 20}deg`);
      card.current.style.setProperty('--fx', `${(x + 0.5) * 100}%`);
      card.current.style.setProperty('--fy', `${(y + 0.5) * 100}%`);
    };
    const tilt = (e: DeviceOrientationEvent) => {
      if (!card.current || e.gamma == null || e.beta == null) return;
      card.current.style.setProperty('--ry', `${Math.max(-20, Math.min(20, e.gamma / 2))}deg`);
      card.current.style.setProperty('--rx', `${Math.max(-16, Math.min(16, (e.beta - 45) / 3))}deg`);
      card.current.style.setProperty('--fx', `${50 + e.gamma}%`);
    };
    addEventListener('pointermove', move);
    addEventListener('deviceorientation', tilt);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', move);
      removeEventListener('deviceorientation', tilt);
    };
  }, []);
  return (
    <div className={`slide persona ${phase}`} style={{ '--pc': per.color, '--pi': per.ink } as CSSProperties}>
      {phase === 'buffer' && (
        <div className="buffer">
          <div className="spinner" />
          <p className="m tabular">{pctv}%</p>
          <p className="serif">Rewinding your tape…</p>
        </div>
      )}
      {phase !== 'buffer' && (
        <div className="persona-stage">
          <div className="tape-wrap">
          <div className="card3d" ref={card}>
            <div className="card-inner">
              <div className="card-face card-front">
                <div className="foil" />
                <span className="micro">{possessive(p.who)} viewer persona</span>
                <div className="persona-art"><PersonaArt id={per.id} /></div>
                <span className="display persona-name">{per.name}</span>
                <span className="serif persona-tag">{per.tagline}</span>
                <span className="micro persona-why">{per.reason}</span>
              </div>
            </div>
          </div>
          {/* the tape: reels spin while it "loads", then it ejects and the card rises out from behind it */}
          <div className="tape" aria-hidden="true">
            <i className="tape-screw tl" /><i className="tape-screw tr" /><i className="tape-screw bl" /><i className="tape-screw br" />
            <div className="tape-label">
              <span className="tape-label-top"><b>BINGE TAPE</b><span>SP · T-120</span></span>
              <span className="tape-title">{possessive(p.who)} persona</span>
              <span className="tape-label-foot">{p.s.year}</span>
            </div>
            <div className="tape-window">
              <span className="tape-pack big"><i className="tape-hub" /></span>
              <span className="tape-pack small"><i className="tape-hub" /></span>
            </div>
            <div className="tape-foot"><i className="tape-grip" /><span className="tape-logo">VHS</span><i className="tape-grip" /></div>
          </div>
          </div>
          {phase === 'flip' && <div className="burst" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--a': `${i * 15}deg` } as CSSProperties} />)}</div>}
          {phase === 'flip' && p.s.secondary.length > 0 && (
            <div className="chips">
              <span className="micro muted fade-up" style={d(900)}>Also a bit of</span>
              {p.s.secondary.map((x, i) => (
                <span key={x.id} className="chip micro fade-up" style={d(1000 + i * 120)}>{x.name.replace('The ', '')}</span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Character Profile (editorial, spec §20.1 + §23.5C) ──────── */
function Character(p: SlideProps) {
  const [dismissed, setDismissed] = useState<string[]>(() => JSON.parse(localStorage.getItem('binged:dismissed') ?? '[]'));
  const ins = p.s.insights.filter((i) => !dismissed.includes(i.id));
  const L = characterLines(p.s, p.who, ins);
  const top = p.s.top[0];
  return (
    <div className="slide character glance">
      <p className="micro fade-up">Character profile</p>
      <h2 className="xl char-name"><Words text={p.who} /></h2>
      <p className="micro muted fade-up" style={d(300)}>Played by {p.who} (yourself)</p>
      <p className="char-line fade-up" style={d(500)}>{L.bio.split(/(?<=\.)\s/)[0]}</p>
      <div className="char-traits fade-up" style={d(800)}>
        {ins.slice(0, 3).map((i) => (
          <span key={i.id} className="trait-chip">
            {i.trait}
            <button className="notme no-tap" aria-label={`Not me: ${i.trait}`} onClick={() => {
              const n = [...dismissed, i.id];
              setDismissed(n);
              localStorage.setItem('binged:dismissed', JSON.stringify(n));
            }}>×</button>
          </span>
        ))}
      </div>
      <dl className="char-facts fade-up" style={d(1100)}>
        <div><dt className="micro">Strength</dt><dd>{L.strength}</dd></div>
        <div><dt className="micro">Catchphrase</dt><dd>{L.catchphrase}</dd></div>
      </dl>
      {top && <span className="sr-only">Main storyline: {top.name}</span>}
    </div>
  );
}

/* ── Your year in one sentence ──────────────────────────────── */
function Sentence(p: SlideProps) {
  const parts = buildSentence(p.s);
  useCues([[300, () => sound.play('mystery', { vol: 0.4 })]]);
  let k = 0;
  return (
    <div className="slide sentence">
      <p className="micro fade-up">Your year in one sentence</p>
      <p className="sentence-text serif">
        {parts.map((part, i) => {
          const delay = 400 + k++ * 380;
          return typeof part === 'string' ? (
            <span key={i} className="fade-in" style={d(delay)}>{part}</span>
          ) : (
            <b key={i} className="u-draw fade-in" style={{ ...d(delay), '--ud': `${delay + 300}ms` } as CSSProperties}>{part.hl}</b>
          );
        })}
      </p>
    </div>
  );
}

/* ── End Credits (spec §3.4, §17.10) ────────────────────────── */
function Credits(p: SlideProps) {
  const s = p.s;
  const [ff, setFf] = useState(false);
  const roll = useRef<HTMLDivElement>(null);
  const guilty = [...s.titles].filter((t) => t.plays >= 2 && t !== s.top[0]).sort((a, b) => a.lastSeen.localeCompare(b.lastSeen))[0];
  const rows: [string, string[]][] = [
    ['Directed by', [p.who]],
    ['Starring', s.top.slice(0, 4).map((t) => t.name)],
    ...(guilty ? [['Special guest', [`${guilty.name} (a guilty pleasure)`]] as [string, string[]]] : []),
    ['Supporting cast', s.top.slice(4, 10).map((t) => t.name)],
    ['Filmed on location in', s.devices?.[0]?.name === 'Phone' ? ['Bed', 'The sofa', 'Under a blanket'] : ['The sofa', 'Bed', 'Under a blanket']],
    ['Total runtime', [`${fmtInt(Math.floor(s.totals.seconds / 3600))} hours, ${Math.round((s.totals.seconds % 3600) / 60)} minutes${s.totals.estimated ? ' (estimated)' : ''}`]],
    ['Episodes', [fmtInt(s.totals.episodes)]],
    ['Persona', [s.persona.name]],
    ...(s.cancelled.length ? [['Cancelled too soon', s.cancelled.slice(0, 4).map((t) => t.name)] as [string, string[]]] : []),
    ['Snacks consumed', ['Unknown (but significant)']],
    ['Sound design', ['Synthesized in your browser']],
    ['Artwork & metadata', ['TMDB (when enabled)']],
    ['Data', ['Your viewing history, read on your device only']],
  ];
  useEffect(() => {
    const el = roll.current;
    if (!el) return;
    let y = innerHeight;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const paused = el.closest('.is-paused') && !ff;
      if (!paused) y -= dt * (ff ? 160 : 62);
      el.style.transform = `translateY(${y}px)`;
      if (y < -el.scrollHeight) {
        p.api.next();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ff, p.api]);
  const top = s.top[0];
  return (
    <div className="slide credits" onPointerDown={() => setFf(true)} onPointerUp={() => setFf(false)} onPointerLeave={() => setFf(false)}>
      <div className="credit-roll" ref={roll}>
        <h2 className="l center">{possessive(p.who).toUpperCase()} {s.year}</h2>
        {rows.map(([role, names]) => (
          <div key={role} className="credit">
            <span className="micro role">{role}</span>
            <span className="names">{names.map((n) => <span key={n} className="m">{n}</span>)}</span>
          </div>
        ))}
        <p className="serif center" style={{ marginTop: 80 }}>No sleep schedules were harmed in the making of this year.</p>
        <p className="serif center muted">(That’s a lie.)</p>
        <p className="micro center muted" style={{ marginTop: 60 }}>Unofficial fan project. Not affiliated with or endorsed by Netflix.</p>
      </div>
      {top && (
        <div className="credits-pip">
          <Poster name={top.name} k={top.key} en={en(p, top)} wide size="w500" />
        </div>
      )}
      {ff && <span className="ff micro">▶▶ 2.5×</span>}
      <div className="credit-btns no-tap">
        <button className="btn outline" onClick={() => p.api.go('finale')}>Skip credits</button>
        <button className="btn light" onClick={() => p.api.next()}><Icon.play /> Post-credits scene</button>
      </div>
    </div>
  );
}

/* ── Post-credits scene (spec §3.5) ─────────────────────────── */
function PostCredits(p: SlideProps) {
  const [on, setOn] = useState(false);
  useCues([[1500, () => { setOn(true); sound.play('mystery'); }]]);
  const s = p.s;
  const lateNight = s.byHour ? s.titles.flatMap((t) => t.list).filter((x) => x.hour !== undefined && x.hour >= 2 && x.hour < 5).pop() : undefined;
  const once = s.titles.filter((t) => t.kind === 'series' && t.plays === 1).sort((a, b) => b.firstSeen.localeCompare(a.firstSeen))[0];
  return (
    <div className="slide postcredits">
      {on && (
        <div className="flicker">
          <p className="micro">Post-credits scene</p>
          {lateNight ? (
            <p className="l">Your latest late-night watch: <span className="hl">{lateNight.show}</span>, at {fmtTime(lateNight.minute)} on {fmtDate(lateNight.date)}.</p>
          ) : once ? (
            <p className="l">The one show you gave exactly one episode, then vanished: <span className="hl">{once.name}</span>.</p>
          ) : null}
          <p className="xl" style={{ marginTop: 40 }}>Season {s.year + 1} is being written.</p>
          <p className="serif muted">Keep watching.</p>
        </div>
      )}
    </div>
  );
}

/* ── Finale: post-play options + rate your year ─────────────── */
function Finale(p: SlideProps) {
  const [rated, setRated] = useState<number | null>(null);
  const [burst, setBurst] = useState(0);
  return (
    <div className="slide finale">
      <p className="micro fade-up">That’s a wrap</p>
      <h2 className="xl"><Words text={`${possessive(p.who)} ${p.s.year}`} /></h2>
      <div className="row finale-actions fade-up no-tap" style={d(400)}>
        {p.store.isSample
          ? <button className="btn light" onClick={() => p.store.go('upload')}><Icon.play /> Try it with yours</button>
          : <button className="btn light" onClick={() => p.store.go('share')}><Icon.share /> Share your year</button>}
        <button className="btn" onClick={() => p.store.go('browse')}><Icon.info /> Browse your year</button>
        <button className="btn" onClick={() => p.api.restart()}><Icon.replay /> Watch again</button>
      </div>
      <div className="rate fade-up no-tap" style={d(700)}>
        <p className="micro">Rate your year</p>
        <div className="row">
          {[
            { v: 0, label: 'Not for me', icon: <Icon.thumbDown size={30} /> },
            { v: 1, label: 'I like this', icon: <Icon.thumbUp size={30} /> },
            { v: 2, label: 'Love this', icon: <Icon.thumbsTwo size={36} /> },
          ].map((o) => (
            <button key={o.v} className={`rate-btn ${rated === o.v ? 'on' : ''}`} aria-label={o.label} title={o.label} onClick={() => {
              setRated(o.v);
              sound.play(o.v === 2 ? 'sparkle' : 'click');
              if (o.v === 2) setBurst((b) => b + 1);
            }}>
              {o.icon}
            </button>
          ))}
        </div>
        {burst > 0 && <div key={burst} className="thumbs-burst" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <span key={i} style={{ '--x': `${(i * 37) % 100 - 50}px`, animationDelay: `${i * 40}ms` } as CSSProperties}><Icon.thumbUp size={20} /></span>)}</div>}
        {rated !== null && <p className="serif muted fade-up">{rated === 2 ? 'Two thumbs. We’re blushing.' : rated === 1 ? 'Noted. Thank you.' : 'Fair. Next season will be better.'}</p>}
      </div>
      {tipsOn && (
        <div className="tip-card fade-up no-tap" style={d(1000)}>
          <div>
            <p className="tip-title">Enjoyed your year?</p>
            <p className="tip-body">Binge Tape is free, has no ads, and your file never leaves your device. If it made you smile, chip in for my next month of streaming.</p>
          </div>
          <button className="btn light tip-btn" onClick={() => openTip('finale')}><span aria-hidden="true">🍿</span> Fund my next binge</button>
        </div>
      )}
    </div>
  );
}

export const EPISODES: Record<EpisodeId, ComponentType<SlideProps>> = {
  chapter1: () => <Chapter n="Chapter one" t="The Setup" />,
  previously: Previously,
  numbers: Numbers,
  quiz: Quiz,
  top10: Top10,
  theone: TheOne,
  next1: NextEp,
  chapter2: () => <Chapter n="Chapter two" t="The Binge" />,
  stillwatching: StillWatching,
  afterdark: AfterDark,
  week: Week,
  seasons: SeasonsSlide,
  comfort: Comfort,
  next2: NextEp,
  cancelled: Cancelled,
  streak: Streak,
  devices: Devices,
  moviesvsseries: MoviesVsSeries,
  household: Household,
  chapter3: () => <Chapter n="Chapter three" t="The Reveal" />,
  genres: Genres,
  world: World,
  persona: PersonaSlide,
  character: Character,
  sentence: Sentence,
  credits: Credits,
  postcredits: PostCredits,
  finale: Finale,
};
