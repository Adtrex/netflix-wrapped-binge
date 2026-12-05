import { useEffect, useState } from 'react';
import { useStore, possessive, type Screen } from '../lib/store';
import { FitText, Poster, Toggle } from './ui';
import type { EpisodeId } from '../engine/types';
import { analyticsOn, track } from '../lib/analytics';
import { openTip, tipsOn } from '../lib/support';

/** The developer credit shown in the footer and the menu. Leave a link empty to hide it. */
const MAKER = {
  name: 'adtrex',
  links: [
    { label: 'X / Twitter', href: 'https://x.com/adtrex_dev' },
    { label: 'Instagram', href: 'https://www.instagram.com/adtrex_dev' },
    { label: 'LinkedIn', href: '' }, // TODO: paste your LinkedIn profile URL
  ],
};

function MadeBy() {
  return (
    <span className="made-by">
      <span>Developed by <b>{MAKER.name}</b></span>
      {MAKER.links.filter((l) => l.href).map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>
      ))}
      {tipsOn && <button type="button" className="made-tip" onClick={() => openTip('footer')}>🍿 Fund my next binge</button>}
    </span>
  );
}

/** A small "Sample data" tag, so a made-up recap is never mistaken for a real one. */
export function SampleTag({ className = '' }: { className?: string }) {
  const { isSample } = useStore();
  if (!isSample) return null;
  return <span className={`sample-tag micro ${className}`} title="You're viewing a made-up sample household, not your own history">Sample<span className="sample-tag-more">data</span></span>;
}

/** Shown to people who tried the sample: nudges them to load their own file. */
export function SampleNudge({ where, compact }: { where: string; compact?: boolean }) {
  const { isSample, go } = useStore();
  if (!isSample) return null;
  return (
    <div className={`sample-nudge no-tap ${compact ? 'compact' : ''}`}>
      <div className="sn-copy">
        <p className="sn-title">This is a sample recap</p>
        <p className="sn-body">See your own year in a couple of minutes. Your file never leaves your device.</p>
      </div>
      <div className="sn-btns">
        <button className="btn light" onClick={() => { track('sample_cta', { where }); go('upload'); }}>Try it with yours</button>
        <button className="sn-link" onClick={() => go('guide')}>How to get your file</button>
      </div>
    </div>
  );
}

export function ThemeSwitch() {
  const { theme, setTheme } = useStore();
  return (
    <div className="theme-switch micro" role="group" aria-label="Colour theme">
      <button className={theme === 'red' ? 'on' : ''} aria-pressed={theme === 'red'} onClick={() => setTheme('red')}>RED</button>
      <button className={theme === 'white' ? 'on' : ''} aria-pressed={theme === 'white'} onClick={() => setTheme('white')}>WHITE</button>
    </div>
  );
}

export function Nav({ solid }: { solid?: boolean }) {
  const { go, data, stats, who, setMenuOpen, screen } = useStore();
  const hasRecap = Boolean(data && stats);
  // like the streaming apps: the bar turns solid once the page scrolls, so content never shows through it
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = (e: Event) => {
      const t = e.target as Element | Document;
      if (t instanceof Element && t.scrollHeight <= t.clientHeight + 1) return; // sideways rows don't count
      const y = t instanceof Element ? t.scrollTop : window.scrollY;
      setScrolled(y > 8 || window.scrollY > 8);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', onScroll, { capture: true });
  }, [screen]);
  return (
    <header className={`nav ${solid || scrolled ? 'solid' : ''}`}>
      <button className="brand-logo" onClick={() => go(hasRecap ? 'browse' : 'landing')} aria-label="Binge Tape home">
        BINGE TAPE
      </button>
      <SampleTag />
      {hasRecap ? (
        <button className="micro nav-link hide-phone" onClick={() => go('billboard')}>
          {possessive(who)} {stats!.year}
        </button>
      ) : (
        screen !== 'upload' && (
          <button className="micro nav-link" onClick={() => go('upload')}>
            Get started
          </button>
        )
      )}
      <span className="spacer" />
      <span className="hide-phone">
        <ThemeSwitch />
      </span>
      <button className="micro menu-btn" onClick={() => setMenuOpen(true)} aria-haspopup="dialog">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        Menu
      </button>
    </header>
  );
}

interface Item { label: string; screen: Screen; at?: EpisodeId; needs?: boolean }

export function Menu() {
  const s = useStore();
  const { menuOpen, setMenuOpen, go, stats, enrich, data, who, settings, setSettings, remember, setRemember, forget } = s;
  const [hover, setHover] = useState(0);
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuOpen]);
  if (!menuOpen) return null;
  const close = () => {
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      setMenuOpen(false);
    }, 380);
  };
  const has = Boolean(stats);
  const items: Item[] = has
    ? ([
        { label: 'Your story', screen: 'story' },
        { label: 'Your top 10', screen: 'story', at: 'top10' },
        { label: 'Browse your year', screen: 'browse' },
        { label: 'Your persona', screen: 'story', at: 'persona' },
        { label: 'Share', screen: 'share', needs: !s.isSample },
        { label: 'Switch season', screen: 'seasons', needs: (data?.years.length ?? 0) > 1 },
        { label: 'Start over', screen: 'upload' },
      ] as Item[]).filter((i) => i.needs !== false)
    : [
        { label: 'Get started', screen: 'upload' },
        { label: 'How to get your file', screen: 'guide' },
        { label: 'Try with sample data', screen: 'upload' },
        { label: 'Home', screen: 'landing' },
      ];
  const pics = has ? stats!.top.slice(0, items.length) : [];
  const pic = pics[hover % Math.max(1, pics.length)];
  return (
    <div className={`menu ${closing ? 'closing' : ''}`} role="dialog" aria-modal="true" aria-label="Menu">
      <div className="menu-image">
        {pic ? (
          <Poster key={pic.key} name={pic.name} k={pic.key} en={enrich[pic.key]} size="w780" className="kb menu-poster" />
        ) : (
          <div className="menu-art" />
        )}
        <div className="menu-image-text">
          <FitText spread className="display">{(pic?.name ?? 'BINGE TAPE').slice(0, 18).toUpperCase()}</FitText>
          <p className="micro" style={{ marginTop: 10 }}>{has ? `${possessive(who)} ${stats!.year} · #${(pics.indexOf(pic!) + 1) || 1}` : 'YOUR YEAR. BINGE-WATCHED.'}</p>
        </div>
      </div>
      <div className="menu-panel">
        <div className="menu-top">
          <ThemeSwitch />
          <button className="micro nav-link active" onClick={close}>CLOSE</button>
        </div>
        <nav className="menu-list" aria-label="Main">
          {items.map((it, i) => (
            <button
              key={it.label}
              className="menu-item l"
              style={{ '--d': `${120 + i * 60}ms` } as React.CSSProperties}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onClick={() => {
                if (it.label === 'Try with sample data') sessionStorage.setItem('binged:autosample', 'menu');
                go(it.screen, { storyAt: it.at });
              }}
            >
              <span className="mask"><span style={{ '--d': `${140 + i * 60}ms` } as React.CSSProperties}>{it.label}</span></span>
            </button>
          ))}
        </nav>
        <div className="menu-settings">
          <Toggle on={settings.manual} onChange={(b) => setSettings({ manual: b })}>Advance stories manually</Toggle>
          <Toggle on={settings.calm} onChange={(b) => setSettings({ calm: b })}>Calm mode (less motion)</Toggle>
          <Toggle on={settings.cc} onChange={(b) => setSettings({ cc: b })}>Sound captions [CC]</Toggle>
          <Toggle on={remember} onChange={setRemember}>Remember on this device</Toggle>
          {data && (
            <button className="text-btn" onClick={() => forget()}>
              Delete my data
            </button>
          )}
        </div>
        <footer className="menu-foot">
          <div>
            <div className="m">A BINGE TAPE RECAP</div>
            <div className="micro muted" style={{ marginTop: 6 }}>
              Unofficial fan project. Not affiliated with or endorsed by Netflix.
              <br />
              Artwork and metadata from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
            </div>
          </div>
          <div className="micro"><MadeBy /></div>
        </footer>
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="site-foot micro muted">
      <MadeBy />
      <span>BINGE TAPE · YOUR FILE NEVER LEAVES YOUR DEVICE</span>
      <span>Unofficial fan project. Not affiliated with or endorsed by Netflix.</span>
      <span>
        Artwork &amp; data from{' '}
        <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
          TMDB
        </a>{' '}
        when enabled. This product uses the TMDB API but is not endorsed or certified by TMDB.
      </span>
      <span>
        Music: “Drill Strings” by <a href="https://www.youtube.com/watch?v=Q8vfpVPTD40" target="_blank" rel="noreferrer">Infraction</a>. “Slow Pop” by Arulo, via <a href="https://mixkit.co/free-stock-music/" target="_blank" rel="noreferrer">Mixkit</a>. “Phoenix” by Scott Buckley (
        <a href="https://www.scottbuckley.com.au" target="_blank" rel="noreferrer">scottbuckley.com.au</a>), licensed under{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Additional music and sound effects from{' '}
        <a href="https://mixkit.co" target="_blank" rel="noreferrer">Mixkit</a>.
      </span>
      {analyticsOn && <span>We count visits and a few anonymous actions (like “poster downloaded”) with cookieless analytics. Never your name, titles or viewing history.</span>}
    </footer>
  );
}
