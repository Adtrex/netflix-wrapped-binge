import { useEffect, useState, type CSSProperties } from 'react';
import { useStore } from '../lib/store';
import { FitText, GenPoster, Icon } from '../components/ui';
import { Footer } from '../components/chrome';
import { img, trending } from '../lib/enrich';
import { SampleDock } from '../components/getfile';

const CHAPTERS = [
  { n: 'Chapter one', t: 'Upload', go: 'upload' as const },
  { n: 'Chapter two', t: 'Press play', go: 'upload' as const },
  { n: 'Chapter three', t: 'Meet yourself', go: 'upload' as const },
  { n: 'View', t: 'Sample', go: 'sample' as const },
];

const DECOY = ['Late Night Static', 'The Last Episode', 'Sofa Kingdom', 'Season Finale', 'Cliffhanger', 'Autoplay', 'Are You Still There', 'One More', 'Binge Theory'];

function PanelArt({ i, img: src }: { i: number; img?: string }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) return <img src={src} alt="" className="graded panel-img kb" onError={() => setFailed(true)} />;
  if (i === 0)
    return (
      <div className="panel-art art-upload" aria-hidden="true">
        <div className="perf" />
        <div className="perf right" />
        <span className="outline-num">01</span>
        <div className="art-doc"><span>NetflixViewingHistory.csv</span></div>
      </div>
    );
  if (i === 1)
    return (
      <div className="panel-art art-play" aria-hidden="true">
        <div className="beam" />
        <Icon.play size={120} />
      </div>
    );
  if (i === 2)
    return (
      <div className="panel-art art-persona" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((k) => (
          <span key={k} style={{ '--k': k } as CSSProperties} />
        ))}
        <b>?</b>
      </div>
    );
  return (
    <div className="panel-art art-mosaic" aria-hidden="true">
      {DECOY.map((d) => (
        <div key={d} className="poster">
          <GenPoster name={d} k={d} />
        </div>
      ))}
    </div>
  );
}

export function Landing() {
  const { go } = useStore();
  const [art, setArt] = useState<string[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const late = new Date().getHours() >= 2 && new Date().getHours() < 5;

  useEffect(() => {
    trending().then((items) => setArt(items.slice(0, 4).map((x) => img(x.poster, 'w780')!)));
  }, []);

  const start = (k: 'upload' | 'sample') => {
    if (k === 'sample') sessionStorage.setItem('binged:autosample', 'home-panel');
    go('upload');
  };

  return (
    <main className="landing">
      <section className="chapters" aria-label="How Binge Tape works">
        <div className="panels">
          {CHAPTERS.map((c, i) => (
            <button
              key={c.t}
              className={`panel ${active !== null && active !== i ? 'dim' : ''} ${active === i ? 'on' : ''}`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => start(c.go === 'sample' ? 'sample' : 'upload')}
              style={{ '--d': `${i * 90}ms` } as CSSProperties}
              aria-label={`${c.n}: ${c.t}`}
            >
              <div className="panel-media wipe" style={{ '--d': `${200 + i * 80}ms` } as CSSProperties}>
                <PanelArt i={i} img={art[i]} />
              </div>
              <div className={`panel-label ${i === 1 ? 'c' : i === 2 ? 'c' : i === 3 ? 'r' : ''}`}>
                <span className="micro">{c.n}</span>
                <span className="l">{c.t}</span>
              </div>
            </button>
          ))}
        </div>
        <h1 className="sr-only">Netflix Wrapped 2026 by Binge Tape: your year, binge-watched</h1>
        <FitText spread className="display wordmark" max={420}>BINGE TAPE</FitText>
      </section>

      <section className="intro-copy">
        <h2 className="xl center">
          <span className="mask"><span>Your year.</span></span>
          <span className="mask"><span style={{ '--d': '120ms' } as CSSProperties}>Binge-watched.</span></span>
        </h2>
        <div className="intro-cols cols-2 dropcap editorial-wide">
          <p>
            Somewhere in your account sits a small file most people never open. It knows every “just one more” at 1am, every
            show you swore you’d finish, every comfort rewatch on a slow Sunday. Read the right way, it isn’t a log at all.
            It’s a series, and you’re the lead. Binge Tape turns that file into a show about you, with a cold open, a Top 10,
            an “are you still watching?” moment you can’t argue with, and end credits where you get top billing.
          </p>
          <p>
            {late ? '…and you’re here at 3am. Of course you are. ' : ''}
            Press play and it unfolds episode by episode, like a series. Skip the intro if you must. When it’s over, browse your
            year like a home screen built only from what you watched, then share a card that doesn’t give away your guilty
            pleasures unless you want it to. Your file never leaves your device. Everything runs in your browser.
          </p>
        </div>
        <div className="landing-cta">
          <button className="btn primary" onClick={() => start('upload')}>
            Get started <Icon.right />
          </button>
          <button className="btn ghost" onClick={() => go('guide')}>
            How to get your file
          </button>
        </div>
        <p className="trust micro">
          <span className="lock" aria-hidden="true" /> Your file never leaves your device. Everything runs in your browser.
        </p>
      </section>

      <section className="how">
        {[
          ['01', 'Download', 'One button takes you to your Netflix viewing activity. Click Download all. That’s it.'],
          ['02', 'Drop it in', 'Drop the file anywhere on this site. We read it right here in your browser. No accounts, no uploads.'],
          ['03', 'Press play', 'Your year plays out as a series. Twelve-ish episodes. One persona. Full credits.'],
          ['04', 'Share it', 'Story, square and wide cards. Hide anything you’d rather not explain.'],
        ].map(([n, t, d], i) => (
          <div key={n} className="how-row">
            <hr className="rule draw" style={{ animationDelay: `${i * 120}ms` }} />
            <div className="how-inner">
              <span className="outline-num how-n">{n}</span>
              <span className="l">{t}</span>
              <p className="serif">{d}</p>
            </div>
          </div>
        ))}
        <hr className="rule" />
      </section>
      <Footer />
      <SampleDock />
    </main>
  );
}
