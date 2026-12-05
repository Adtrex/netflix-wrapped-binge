import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { track } from '../lib/analytics';
import { handOff, isTouch, VIEWING_ACTIVITY_URL } from '../lib/pendingFile';
import { Icon } from './ui';

/**
 * A looping, three-beat mock of the export: pick your profile → Viewing activity → Download all.
 * Drawn in CSS (a generic streaming page, no real screenshots or branding) so it stays crisp and tiny.
 */
export function HowToDemo() {
  const steps = ['Pick your profile', 'Open Viewing activity', 'Click Download all'];
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setBeat((b) => (b + 1) % 4), 1700);
    return () => clearInterval(t);
  }, []);
  const s = Math.min(beat, 2); // beat 3 holds on the finished download
  return (
    <figure className={`howto beat-${beat}`} aria-label="How to download your viewing history: pick your profile, open Viewing activity, click Download all">
      <div className="howto-screen" aria-hidden="true">
        <div className="ht-bar"><i /><i /><i /><span>netflix.com/viewingactivity</span></div>
        <div className="ht-body">
          <div className="ht-profiles">
            {['#e50914', '#2b6cd4', '#f5b841', '#3aa564'].map((c, i) => (
              <span key={c} className={i === 0 ? 'me' : ''} style={{ background: c }} />
            ))}
          </div>
          <div className="ht-list">
            <b>Viewing activity</b>
            {[78, 62, 70, 54, 66].map((w, i) => (
              <span key={i} style={{ width: `${w}%` }} />
            ))}
            <em className="ht-dl">Download all</em>
          </div>
          <div className="ht-file"><Icon.download size={14} /> NetflixViewingHistory.csv</div>
          <div className="ht-cursor" />
        </div>
      </div>
      <figcaption>
        <ol className="ht-steps">
          {steps.map((t, i) => (
            <li key={t} className={i === s ? 'on' : i < s || beat === 3 ? 'done' : ''}>
              <span className="ht-n">{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}

/** The "go get it" button, plus a copy-link fallback for phones where the Netflix app hijacks the link. */
export function OpenNetflix({ onOpen, className = '' }: { onOpen?: () => void; className?: string }) {
  const [copied, setCopied] = useState(false);
  const touch = isTouch();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(VIEWING_ACTIVITY_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      prompt('Copy this link into your browser:', VIEWING_ACTIVITY_URL);
    }
  };
  return (
    <div className={`open-netflix ${className}`}>
      <a className="btn primary" href={VIEWING_ACTIVITY_URL} target="_blank" rel="noopener noreferrer" onClick={onOpen}>
        Get my Netflix history <span aria-hidden="true">↗</span>
      </a>
      <p className="on-tips">
        <b>Pick your profile first.</b> The file only covers the profile you’re on. Then scroll down and click <b>Download all</b>.
      </p>
      {touch && (
        <p className="on-tips on-phone">
          Use your browser, not the Netflix app. App opens instead?{' '}
          <button type="button" className="dz-link" onClick={copy}>{copied ? 'Link copied ✓' : 'Copy the link'}</button>
        </p>
      )}
    </div>
  );
}

/**
 * Drop a file anywhere on the pre-upload screens. A full-screen target appears while dragging,
 * and the file goes straight to the Upload screen, which starts reading it.
 */
export function DropAnywhere() {
  const { screen, go } = useStore();
  const [over, setOver] = useState(false);
  const live = screen === 'landing' || screen === 'guide' || screen === 'upload';

  useEffect(() => {
    if (!live) return;
    let depth = 0;
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth++;
      setOver(true);
    };
    const overFn = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) setOver(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setOver(false);
      const f = e.dataTransfer?.files?.[0];
      if (!f) return;
      handOff(f);
      if (screen !== 'upload') go('upload');
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragover', overFn);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragover', overFn);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, [live, screen, go]);

  if (!live || !over) return null;
  return (
    <div className="drop-anywhere" aria-hidden="true">
      <div className="da-inner">
        <Icon.download size={56} />
        <p className="l">Drop it anywhere</p>
        <p className="serif muted">We’ll start your recap right away.</p>
      </div>
    </div>
  );
}

/** On the sample's profile picker, season picker and title card: a pinned reminder that it's made up, with a way out. */
export function SampleBar() {
  const { isSample, screen, go } = useStore();
  if (!isSample || !['who', 'seasons', 'billboard'].includes(screen)) return null;
  return (
    <aside className="sample-dock sample-pin" aria-label="You're viewing sample data">
      <div className="sd-copy">
        <p className="sd-title">This is a sample recap<span className="sd-more">. Want to see yours?</span></p>
        <p className="sd-body">Made-up household. Your own file never leaves your device.</p>
      </div>
      <button className="btn light" onClick={() => { track('sample_cta', { where: screen }); go('upload'); }}>
        Try it with yours
      </button>
    </aside>
  );
}

/** Pinned "see a sample" bar on the home screen: a full-width bar on phones, a floating card on desktop. */
export function SampleDock() {
  const { go } = useStore();
  const open = () => {
    sessionStorage.setItem('binged:autosample', 'dock');
    go('upload');
  };
  return (
    <aside className="sample-dock" aria-label="Try a sample">
      <div className="sd-copy">
        <p className="sd-title">Not ready yet?<span className="sd-more"> Watch a sample first.</span></p>
        <p className="sd-body">See what you get. No file needed.</p>
      </div>
      <button className="btn light" onClick={open}>
        <Icon.play size={18} /> Watch sample
      </button>
    </aside>
  );
}
