import { bucket, track } from '../lib/analytics';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useStore } from '../lib/store';
import { Icon, Toggle } from '../components/ui';
import { Footer } from '../components/chrome';
import type { ParseResult } from '../engine/types';
import type { WorkerIn, WorkerOut } from '../workers/parse.worker';
import { enrichAvailable } from '../lib/enrich';

const JOKES = [
  'Reading your file…',
  'Counting “just one more” episodes…',
  'Finding that show you’ll deny watching…',
  'Calculating hours you’ll never get back…',
  'Locating your 3am decisions…',
  'Rolling the opening credits…',
];

type Phase = 'idle' | 'loading' | 'finishing' | 'error';

export function Upload() {
  const { go, setData, setName, enrichOn, setEnrichOn, remember, setRemember, setIsSample, setProfile, setYear } = useStore();
  const [phase, setPhase] = useState<Phase>('idle');
  const [drag, setDrag] = useState(false);
  const [dropped, setDropped] = useState(false);
  const [rows, setRows] = useState(0);
  const [reel, setReel] = useState<string[]>([]);
  const [joke, setJoke] = useState(0);
  const [err, setErr] = useState<{ code: string; message: string } | null>(null);
  const [tmdb, setTmdb] = useState<boolean | null>(null);
  const [result, setResult] = useState<ParseResult | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const started = useRef(0);
  const isSampleRun = useRef(false);

  useEffect(() => {
    enrichAvailable().then(setTmdb);
    if (sessionStorage.getItem('binged:autosample')) {
      sessionStorage.removeItem('binged:autosample');
      run({ kind: 'sample', year: new Date().getFullYear() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== 'loading') return;
    const t = setInterval(() => setJoke((j) => (j + 1) % JOKES.length), 1300);
    return () => clearInterval(t);
  }, [phase]);

  function run(msg: WorkerIn) {
    setPhase('loading');
    setErr(null);
    setRows(0);
    setReel([]);
    started.current = performance.now();
    setIsSample(msg.kind === 'sample');
    isSampleRun.current = msg.kind === 'sample';
    const w = new Worker(new URL('../workers/parse.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<WorkerOut>) => {
      const m = e.data;
      if (m.type === 'progress') {
        setRows(m.rows);
        setReel((r) => [...r, ...m.titles].slice(-80));
      } else if (m.type === 'done') {
        w.terminate();
        const wait = Math.max(0, 1400 - (performance.now() - started.current));
        setRows(m.result.plays.length);
        setReel((r) => (r.length ? r : m.result.plays.slice(-60).map((p) => p.raw)));
        setTimeout(() => {
          setResult(m.result);
          setPhase('finishing');
        }, wait);
      } else {
        w.terminate();
        setErr({ code: m.code, message: m.message });
        setPhase('error');
      }
    };
    w.onerror = () => {
      setErr({ code: 'BNG-500', message: 'Something went wrong reading that file.' });
      setPhase('error');
    };
    w.postMessage(msg);
  }

  useEffect(() => {
    if (phase !== 'finishing' || !result) return;
    const t = setTimeout(() => {
      setData(result);
      if (isSampleRun.current) track('sample_used');
      else track('file_loaded', { format: result.format, profiles: bucket(result.profiles.length), years: bucket(result.years.length) });
      setProfile(null);
      setName(''); // a new file starts with no name unless its profiles provide one
      const cy = new Date().getFullYear();
      setYear(result.years.includes(cy) ? cy : result.years[result.years.length - 1]);
      go('who');
    }, 900);
    return () => clearTimeout(t);
  }, [phase, result, go, setData, setName, setProfile, setYear]);

  const onFile = (f?: File | null) => {
    if (!f) return;
    setDropped(true);
    setTimeout(() => setDropped(false), 700);
    run({ kind: 'file', file: f, locale: navigator.language });
  };

  if (phase === 'error' && err)
    return (
      <main className="page error-screen">
        <div className="glitch-once">
          <p className="micro">Error {err.code}</p>
          <h1 className="xl" style={{ marginTop: 12 }}>Something went wrong.</h1>
          <p className="serif" style={{ maxWidth: '52ch', marginTop: 20 }}>
            {err.message} Upload <em>NetflixViewingHistory.csv</em> (the quick file) or the full data-export <em>.zip</em>.
          </p>
          <div className="row" style={{ marginTop: 28 }}>
            <button className="btn primary" onClick={() => setPhase('idle')}>Try another file</button>
            <button className="btn" onClick={() => go('guide')}>How to get the right file</button>
          </div>
        </div>
      </main>
    );

  if (phase === 'loading' || phase === 'finishing')
    return (
      <main className={`loader-screen ${phase === 'finishing' ? 'finishing' : ''}`} aria-busy="true" aria-live="polite">
        <div className="reel" aria-hidden="true">
          {[0, 1, 2].map((col) => (
            <div key={col} className="reel-col" style={{ '--dur': `${14 + col * 4}s`, '--dir': col === 1 ? 'reverse' : 'normal' } as CSSProperties}>
              {[...reel, ...reel].filter((_, i) => i % 3 === col).map((t, i) => (
                <span key={i}>{t}</span>
              ))}
            </div>
          ))}
        </div>
        <div className="loader-center">
          <div className="spinner" />
          <p className="m loader-count tabular">
            Found {rows.toLocaleString()} {rows === 1 ? 'row' : 'rows'}
          </p>
          <p key={joke} className="serif loader-joke fade-up">{JOKES[joke]}</p>
        </div>
        <div className="flash" />
      </main>
    );

  return (
    <main className="page upload">
      <p className="micro fade-up">Chapter one</p>
      <h1 className="xl" style={{ marginTop: 12 }}>
        <span className="mask"><span>Drop your file.</span></span>
      </h1>
      <div
        className={`dropzone ${drag ? 'drag' : ''} ${dropped ? 'dropped' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          onFile(e.dataTransfer.files?.[0]);
        }}
      >
        <div className="dz-icon" aria-hidden="true">
          <Icon.download size={44} />
        </div>
        <p className="l">{drag ? 'Drop it' : 'NetflixViewingHistory.csv'}</p>
        <p className="serif muted">or the full data-export .zip</p>
        <button className="btn primary" onClick={() => input.current?.click()}>
          Choose file
        </button>
        <input ref={input} type="file" accept=".csv,.zip,text/csv,application/zip" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <p className="dz-help">
          Don’t have it yet?{' '}
          <button type="button" className="dz-link" onClick={() => go('guide')}>How to get your file</button>
          <span className="dz-sep" aria-hidden="true">·</span>
          <a className="dz-link" href="https://www.netflix.com/viewingactivity" target="_blank" rel="noopener noreferrer">Open Netflix viewing activity ↗</a>
        </p>
      </div>
      <p className="trust micro">
        <span className="lock" aria-hidden="true" /> Your file never leaves your device. Everything runs in your browser.
      </p>

      <div className="upload-options">
        <hr className="rule" />
        <Toggle on={enrichOn && tmdb !== false} onChange={setEnrichOn}>
          <span className="serif">
            Fetch posters &amp; genres <span className="muted">(sends show titles only, never your dates or history)</span>
            {tmdb === false && <span className="muted"> · not set up on this site yet</span>}
          </span>
        </Toggle>
        <hr className="rule" />
        <Toggle on={remember} onChange={setRemember}>
          <span className="serif">
            Remember on this device <span className="muted">(stored locally; delete any time from the menu)</span>
          </span>
        </Toggle>
        <hr className="rule" />
      </div>

      <div className="row" style={{ marginTop: 28 }}>
        <button className="btn" onClick={() => run({ kind: 'sample', year: new Date().getFullYear() })}>
          Try with sample data
        </button>
        <button className="btn ghost" onClick={() => go('guide')}>
          Where do I find my file?
        </button>
      </div>
      <Footer />
    </main>
  );
}
