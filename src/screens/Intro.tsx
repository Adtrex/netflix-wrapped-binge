import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { sound } from '../audio/sound';

/**
 * The cold open, kept deliberately simple: black, the BINGE TAPE wordmark settles in on a
 * tape click and a low bloom, then "A {NAME} ORIGINAL" — and straight into the story.
 */
export function Intro() {
  const { who, go, settings } = useStore();
  const [phase, setPhase] = useState<'logo' | 'byline' | 'out'>('logo');
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    go('story');
  };

  useEffect(() => {
    const at = (ms: number, f: () => void) => window.setTimeout(f, settings.calm ? ms * 0.8 : ms);
    const timers = [
      at(250, () => sound.play('logo')),
      at(1900, () => setPhase('byline')),
      at(3300, () => setPhase('out')),
      at(3700, finish),
    ];
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className={`intro intro2 ${phase} ${settings.calm ? 'calm' : ''}`} aria-label={`A ${who} original`}>
      <div className="i2-logo" aria-hidden={phase !== 'logo'}>
        <span className="i2-word">BINGE TAPE</span>
      </div>
      <div className="i2-credit" aria-hidden={phase === 'logo'}>
        <span className="i2-a">{/^[aeiou]/i.test(who) ? 'AN' : 'A'}</span>
        <span className="i2-name">{who.toUpperCase()}</span>
        <span className="i2-orig">ORIGINAL</span>
      </div>
      <button className="btn skip-intro" onClick={finish}>Skip intro</button>
    </main>
  );
}
