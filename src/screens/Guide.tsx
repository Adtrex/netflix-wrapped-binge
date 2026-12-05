import { useState } from 'react';
import { useStore } from '../lib/store';
import { Icon } from '../components/ui';
import { Footer } from '../components/chrome';
import { HowToDemo, OpenNetflix } from '../components/getfile';

const PATHS = {
  quick: {
    title: 'Quick',
    tag: 'Instant',
    unlocks: 'Titles and dates. Counts, Top 10, months, streaks, binges, rewatches, persona.',
    steps: {
      Web: [
        'Go to netflix.com and sign in.',
        'Open Account, then Profiles, and pick your profile. The file only covers that one profile.',
        'Choose Viewing activity.',
        'Scroll to the bottom and click Download all. You’ll get NetflixViewingHistory.csv.',
      ],
      'Phone app': [
        'The app can’t download the file, so open netflix.com in your phone’s browser instead.',
        'Tap your profile icon, then Account, then Profiles, and pick your profile. If the Netflix app opens instead, copy the link into your browser.',
        'Tap Viewing activity, then Download all at the bottom of the page.',
        'The file lands in your Downloads or Files app.',
      ],
      TV: [
        'TVs can’t download files. Use a phone or computer browser and follow the Web steps.',
        'Then open Binge Tape on any device and upload the file there.',
      ],
    },
  },
  full: {
    title: 'Full',
    tag: 'Takes a day or so',
    unlocks: 'Everything: real hours watched, time of day (After Dark), devices, every profile (Household Battle).',
    steps: {
      Web: [
        'Go to netflix.com/account/getmyinfo while signed in.',
        'Request a copy of your personal information and confirm the email Netflix sends you.',
        'When the download is ready (usually within a day), download the .zip.',
        'Upload the whole .zip here. We find CONTENT_INTERACTION/ViewingActivity.csv inside it for you.',
      ],
      'Phone app': [
        'Open netflix.com/account/getmyinfo in your phone’s browser.',
        'Request your information and confirm the email.',
        'Download the .zip when it’s ready, then upload it here.',
      ],
      TV: ['Request it from a phone or computer browser (see Web). TVs can’t download files.'],
    },
  },
} as const;

type Platform = keyof typeof PATHS.quick.steps;

export function Guide() {
  const { go } = useStore();
  const [open, setOpen] = useState<'quick' | 'full'>('quick');
  const [platform, setPlatform] = useState<Platform>('Web');
  return (
    <main className="page guide">
      <p className="micro fade-up">How to get your file</p>
      <h1 className="xl" style={{ marginTop: 12 }}>
        <span className="mask"><span>Two ways in.</span></span>
      </h1>
      <div className="guide-fast">
        <OpenNetflix />
        <HowToDemo />
      </div>
      <div className="guide-platforms row" role="tablist" aria-label="Device">
        {(Object.keys(PATHS.quick.steps) as Platform[]).map((p) => (
          <button key={p} role="tab" aria-selected={platform === p} className={`micro nav-link ${platform === p ? 'active' : ''}`} onClick={() => setPlatform(p)}>
            {p}
          </button>
        ))}
      </div>
      {(['quick', 'full'] as const).map((k, i) => {
        const p = PATHS[k];
        const isOpen = open === k;
        return (
          <section key={k} className="accordion fade-up" style={{ '--d': `${i * 100}ms` } as React.CSSProperties}>
            <hr className="rule draw" />
            <button className="acc-head" aria-expanded={isOpen} onClick={() => setOpen(k)}>
              <span className="l">{p.title}</span>
              <span className="micro muted">{p.tag}</span>
              <span className="spacer" />
              <span style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 300ms' }}>
                <Icon.down size={24} />
              </span>
            </button>
            {isOpen && (
              <div className="acc-body">
                <p className="serif unlocks"><em>Unlocks:</em> {p.unlocks}</p>
                <ol className="steps">
                  {p.steps[platform].map((s, j) => (
                    <li key={j} className="fade-up" style={{ '--d': `${j * 70}ms` } as React.CSSProperties}>
                      <span className="outline-num step-n">{j + 1}</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        );
      })}
      <hr className="rule" />
      <p className="serif muted" style={{ marginTop: 24 }}>
        Start with the quick file. If you upload the full export later, six more episodes unlock: real hours, After Dark, devices and the Household Battle.
      </p>
      <div className="row" style={{ marginTop: 28 }}>
        <button className="btn primary" onClick={() => go('upload')}>
          I have my file <Icon.right />
        </button>
        <button className="btn" onClick={() => go('landing')}>Back</button>
      </div>
      <Footer />
    </main>
  );
}
