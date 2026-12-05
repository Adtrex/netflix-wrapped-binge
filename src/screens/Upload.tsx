import { bucket, track } from '../lib/analytics';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useStore } from '../lib/store';
import { Icon, Toggle } from '../components/ui';
import { Footer } from '../components/chrome';
import type { ParseResult } from '../engine/types';
import type { WorkerIn, WorkerOut } from '../workers/parse.worker';
import { enrichAvailable } from '../lib/enrich';
import { isTouch, onHandOff, takePending, VIEWING_ACTIVITY_URL } from '../lib/pendingFile';
import { HowToDemo, OpenNetflix } from '../components/getfile';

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
  const [dropped, setDropped] = useState(false);
  const [back, setBack] = useState(false); // came back from the Netflix tab: the drop target takes centre stage
  const away = useRef(false);
  const zone = useRef<HTMLDivElement>(null);
  const touch = isTouch();
  const [narrow] = useState(() => matchMedia('(max-width: 899px)').matches); // phones: the demo starts folded
  const [rows, setRows] = useState(0);
  const [reel, setReel] = useState<string[]>([]);
  const [joke, setJoke] = useState(0);
  const [err, setErr] = useState<{ code: string; message: string } | null>(null);
  const [tmdb, setTmdb] = useState<boolean | null>(null);
  const [result, setResult] = useState<ParseResult | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const started = useRef(0);
  const isSampleRun = useRef(false);
  const sampleFrom = useRef('upload'); // for the sample_used count: which button started it

  useEffect(() => {
    enrichAvailable().then(setTmdb);
    const from = sessionStorage.getItem('binged:autosample');
    if (from) {
      sessionStorage.removeItem('binged:autosample');
      sampleFrom.current = from === '1' ? 'home' : from;
      run({ kind: 'sample', year: new Date().getFullYear() });
    }
    // a file dropped on another screen (or anywhere on this one) starts right away
    const pick = () => onFileRef.current(takePending());
    pick();
    return onHandOff(pick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // once the layout has switched to "welcome back", bring the drop target into view
  useEffect(() => {
    if (back) zone.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [back]);

  // after "Get my Netflix history", returning to this tab means they probably have the file
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== 'visible' || !away.current) return;
      away.current = false;
      setBack(true);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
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
      if (isSampleRun.current) track('sample_used', { from: sampleFrom.current });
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
  const onFileRef = useRef(onFile);
  onFileRef.current = onFile;

  if (phase === 'error' && err)
    return (
      <main className="page error-screen">
        <div className="glitch-once">
          <p className="micro">Error {err.code}</p>
          <h1 className="xl" style={{ marginTop: 12 }}>{err.code === 'BNG-500' ? 'Something went wrong.' : 'Not quite the right file.'}</h1>
          <p className="serif" style={{ maxWidth: '52ch', marginTop: 20 }}>{err.message}</p>
          <p className="serif muted" style={{ maxWidth: '52ch', marginTop: 12 }}>
            You want <em>NetflixViewingHistory.csv</em>: Viewing activity, then <em>Download all</em>. Drop it anywhere on this page.
          </p>
          <div className="row" style={{ marginTop: 28 }}>
            <button className="btn primary" onClick={() => setPhase('idle')}>Try another file</button>
            <a className="btn" href={VIEWING_ACTIVITY_URL} target="_blank" rel="noopener noreferrer">Open Viewing activity ↗</a>
            <button className="btn ghost" onClick={() => go('guide')}>Step-by-step help</button>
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
    <main className={`page upload ${back ? 'is-back' : ''}`}>
      <p className="micro fade-up">Chapter one</p>
      <h1 className="xl" style={{ marginTop: 12 }}>
        <span className="mask"><span>{back ? 'Got your file?' : 'Two clicks and a drop.'}</span></span>
      </h1>

      {!back && (
        <div className="have-file">
          <span>Already have your file?</span>
          <button type="button" className="btn light" onClick={() => input.current?.click()}>Choose file</button>
        </div>
      )}

      <div className="upload-steps">
        <section className="ustep" aria-labelledby="ustep1">
          <p className="ustep-n micro" id="ustep1"><span>1</span> Don’t have a file? Get it from Netflix</p>
          <OpenNetflix onOpen={() => (away.current = true)} />
          <details className="howto-toggle" open={!narrow}>
            <summary>Show me how</summary>
            <HowToDemo />
          </details>
        </section>

        <section className="ustep" aria-labelledby="ustep2">
          <p className="ustep-n micro" id="ustep2"><span>2</span> Drop it here</p>
          <div
            ref={zone}
            className={`dropzone ${back ? 'ready' : ''} ${dropped ? 'dropped' : ''}`}
            role="button"
            tabIndex={0}
            aria-label="Choose your NetflixViewingHistory.csv file"
            onClick={() => input.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                input.current?.click();
              }
            }}
          >
            <div className="dz-icon" aria-hidden="true">
              <Icon.download size={44} />
            </div>
            <p className="l">{back ? 'Drop it here' : touch ? 'Tap to choose your file' : 'Drop your file anywhere'}</p>
            <p className="serif muted">
              {touch ? 'It’s in your Downloads or Files app as ' : 'Look for '}
              <b className="dz-file">NetflixViewingHistory.csv</b>
            </p>
            <span className="btn primary" aria-hidden="true">Choose file</span>
            <input ref={input} type="file" accept=".csv,.zip,text/csv,application/zip" hidden
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                onFile(e.target.files?.[0]);
                e.target.value = ''; // so picking the same file again still fires
              }}
            />
            <p className="dz-help">Your recap starts the moment the file lands. The full data-export .zip works too.</p>
          </div>
          <p className="trust micro">
            <span className="lock" aria-hidden="true" /> Your file never leaves your device. Everything runs in your browser, with nothing uploaded.
          </p>
        </section>
      </div>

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
          More help: other devices &amp; the full export
        </button>
      </div>
      <Footer />
    </main>
  );
}
