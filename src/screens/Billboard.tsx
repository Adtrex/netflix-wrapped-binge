import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { possessive, useStore } from '../lib/store';
import { CountUp, FitText, Icon, Poster } from '../components/ui';
import { fmtHours, fmtInt } from '../engine/format';
import type { Stats } from '../engine/types';
import { sound } from '../audio/sound';

export function maturity(s: Stats) {
  const d: string[] = [];
  if ((s.nightShare ?? 0) > 0.25) d.push('Mild Sleep Deprivation');
  if ((s.biggestDay?.topShowPlays ?? 0) >= 6) d.push('Binge-watching');
  if (s.cancelled.length >= 4) d.push('Commitment Issues');
  if (s.rewatch && s.rewatch.times >= 3) d.push('Repeated Scenes');
  if (s.weekendShare > 0.5) d.push('Weekend Excess');
  if (d.length < 2) d.push('Language', 'Snacking');
  const rating = s.totals.plays > 600 ? '18+' : s.totals.plays > 200 ? '16+' : '13+';
  return { rating, text: d.slice(0, 3).join(', ') };
}

export function tagline(s: Stats) {
  const late = new Date().getHours() >= 2 && new Date().getHours() < 5;
  if (late) return '…and you’re here at 3am. Of course you are.';
  const n = s.totals.episodes;
  return `One year. ${fmtInt(n)} episodes. Zero regrets (some regrets).`;
}

export function Billboard() {
  const { stats, who, enrich, go } = useStore();
  const [idle, setIdle] = useState(false);
  const [frame, setFrame] = useState(0);
  const [reveal, setReveal] = useState<{ x: number; y: number } | null>(null);
  const bg = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setIdle(true), 5000);
    const f = setInterval(() => setFrame((x) => x + 1), 7000);
    const move = (e: MouseEvent) => {
      if (!bg.current) return;
      const x = (e.clientX / innerWidth - 0.5) * -24;
      const y = (e.clientY / innerHeight - 0.5) * -24;
      bg.current.style.translate = `${x}px ${y}px`;
    };
    addEventListener('mousemove', move);
    return () => {
      clearTimeout(t);
      clearInterval(f);
      removeEventListener('mousemove', move);
    };
  }, []);

  if (!stats) return null;
  const top5 = stats.top.slice(0, 5);
  const hero = top5[frame % Math.max(1, top5.length)];
  const h = fmtHours(stats.totals.seconds);
  const m = maturity(stats);
  const match = 90 + (stats.totals.plays % 9);

  const play = (e: React.MouseEvent) => {
    sound.unlock(); // the one gesture that allows sound (spec §16.1)
    sound.play('click');
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setReveal({ x: r.left + 28, y: r.top + r.height / 2 });
    setTimeout(() => go('intro'), 650);
  };

  return (
    <main className={`billboard ${idle ? 'idle' : ''}`}>
      <div className="bb-bg" ref={bg} aria-hidden="true">
        {top5.map((t, i) => (
          <div key={t.key} className={`bb-frame ${hero?.key === t.key ? 'on' : ''}`}>
            <Poster name={t.name} k={t.key} en={enrich[t.key]} wide bare size="w1280" className="kb" eager={i === 0} />
          </div>
        ))}
        <div className="bb-mosaic">
          {top5.map((t) => (
            <Poster key={t.key} name={t.name} k={t.key} en={enrich[t.key]} size="w342" />
          ))}
        </div>
      </div>
      <div className="bb-scrim" />
      <div className="bb-content">
        <p className="micro bb-original fade-up" style={{ '--d': '200ms' } as CSSProperties}>
          {/^[aeiou]/i.test(who) ? 'AN' : 'A'} {who.toUpperCase()} ORIGINAL
        </p>
        <div className="bb-title fade-up" style={{ '--d': '290ms' } as CSSProperties}>
          <FitText className="display" max={260}>{`${possessive(who).toUpperCase()} ${stats.year}`}</FitText>
        </div>
        <p className="bb-meta fade-up" style={{ '--d': '380ms' } as CSSProperties}>
          <span className="match"><CountUp to={match} duration={1400} delay={400} />% Match</span>
          <span>{stats.year}</span>
          <span>{h.text}{stats.totals.estimated ? ' (est.)' : ''}</span>
          <span className="rating">{m.rating}</span>
          <span className="hd">HD</span>
        </p>
        <p className="bb-tag serif fade-up" style={{ '--d': '470ms' } as CSSProperties}>“{tagline(stats)}”</p>
        <div className="row bb-actions fade-up" style={{ '--d': '560ms' } as CSSProperties}>
          <button className="btn light bb-play" onClick={play} autoFocus>
            <Icon.play size={20} /> Play
          </button>
          <button className="btn bb-info" onClick={() => go('browse')}>
            <Icon.info size={20} /> More info
          </button>
        </div>
        <p className="micro bb-rating fade-up" style={{ '--d': '650ms' } as CSSProperties}>
          <span className="rating">{m.rating}</span> {m.text}
        </p>
        <p className="bb-starring serif fade-up" style={{ '--d': '740ms' } as CSSProperties}>
          <span className="muted">Starring:</span> {top5.slice(0, 4).map((t) => t.name).join(', ')}
        </p>
      </div>
      {reveal && <div className="circle-reveal" style={{ left: reveal.x, top: reveal.y }} />}
    </main>
  );
}
