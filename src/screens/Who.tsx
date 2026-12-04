import { useState, type CSSProperties } from 'react';
import { AVATAR_COLORS, useStore } from '../lib/store';
import { Avatar, Icon } from '../components/ui';

export function Who() {
  const { data, setProfile, name, setName, color, setColor, go, isSample } = useStore();
  const [picked, setPicked] = useState<string | null>(null);
  const [colors, setColors] = useState<Record<string, string>>({});
  // only pre-fill with a name that came from the file itself (a single profile)
  const [typed, setTyped] = useState(() => name || (data?.profiles.length === 1 ? data.profiles[0] : ''));
  if (!data) return null;
  const multi = data.profiles.length > 1;
  const next = () => go(data.years.length > 1 ? 'seasons' : 'billboard');

  const choose = (p: string | null, key: string) => {
    setPicked(key);
    setProfile(p);
    if (p) setName(p);
    setColor(colors[key] ?? (p ? AVATAR_COLORS[data.profiles.indexOf(p) % AVATAR_COLORS.length] : '#F5F2EB'));
    setTimeout(next, 750);
  };

  if (!multi) {
    const single = data.profiles[0];
    return (
      <main className="page who single">
        {data.format === 'quick' && (
          <p className="banner micro fade-up">
            Quick file detected. You’re good to go. Upload the full data export later to unlock hours, times of day and devices.
          </p>
        )}
        <h1 className="xl center"><span className="mask"><span>Who’s watching?</span></span></h1>
        <form
          className="who-form fade-up"
          style={{ '--d': '200ms' } as CSSProperties}
          onSubmit={(e) => {
            e.preventDefault();
            setName(typed.trim() || single || 'You');
            if (single) setProfile(null);
            setPicked('me');
            setTimeout(next, 700);
          }}
        >
          <div className={`who-tile big ${picked ? 'zoom' : ''}`}>
            <Avatar color={color} label={typed || single || 'Y'} size={140} />
          </div>
          <label className="micro" htmlFor="name">Your name (it goes on the title card)</label>
          <input id="name" className="name-input l" value={typed} maxLength={18} placeholder={single ?? 'YOUR NAME'} onChange={(e) => setTyped(e.target.value)} autoFocus autoComplete="given-name" />
          <div className="swatches" role="radiogroup" aria-label="Avatar colour">
            {AVATAR_COLORS.map((c) => (
              <button type="button" key={c} role="radio" aria-checked={c === color} aria-label={`Colour ${c}`} className={`swatch ${c === color ? 'on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} />
            ))}
          </div>
          <button className="btn primary" type="submit">Continue <Icon.right /></button>
        </form>
      </main>
    );
  }

  const tiles = [...data.profiles.map((p) => ({ key: p, p })), { key: '__everyone', p: null as string | null }];
  return (
    <main className={`page who ${picked ? 'picking' : ''}`}>
      {isSample && <p className="banner micro fade-up">Sample household: three made-up profiles. Pick one, or Everyone for the Household Battle.</p>}
      <h1 className="xl center"><span className="mask"><span>Who’s watching?</span></span></h1>
      <div className="who-grid">
        {tiles.map(({ key, p }, i) => {
          const c = colors[key] ?? (p ? AVATAR_COLORS[i % AVATAR_COLORS.length] : '#F5F2EB');
          const kids = p && /kid|child|junior/i.test(p);
          return (
            <div key={key} className={`who-cell fade-up ${picked === key ? 'zoom' : picked ? 'fade' : ''}`} style={{ '--d': `${150 + i * 80}ms` } as CSSProperties}>
              <button className="who-tile" onClick={() => choose(p, key)}>
                {p ? <Avatar color={c} label={p} /> : <div className="avatar everyone" style={{ width: 120, height: 120 }}><span>ALL</span></div>}
                <span className="m">{p ?? 'Everyone'}</span>
                {kids && <span className="badge micro">Kids</span>}
              </button>
              {p && (
                <div className="mini-swatches" aria-label={`Colour for ${p}`}>
                  {AVATAR_COLORS.slice(0, 5).map((sw) => (
                    <button key={sw} aria-label={`Colour ${sw}`} className={`swatch xs ${sw === c ? 'on' : ''}`} style={{ background: sw }} onClick={() => setColors({ ...colors, [key]: sw })} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}

export function Seasons() {
  const { data, year, setYear, go, profile } = useStore();
  if (!data) return null;
  const plays = (y: number) => data.plays.filter((p) => p.date.startsWith(String(y)) && (!profile || p.profile === profile)).length;
  const years = data.years.filter((y) => plays(y) > 0);
  const max = Math.max(...years.map(plays));
  return (
    <main className="page seasons">
      <p className="micro fade-up">Previous seasons available</p>
      <h1 className="xl"><span className="mask"><span>Pick a season.</span></span></h1>
      <div className="season-row" role="radiogroup" aria-label="Year">
        {[...years].reverse().map((y, i) => (
          <button key={y} role="radio" aria-checked={y === year} className={`season fade-up ${y === year ? 'on' : ''}`} style={{ '--d': `${i * 60}ms` } as CSSProperties} onClick={() => setYear(y)}>
            <span className="micro">Season</span>
            <span className="l tabular">{y}</span>
            <span className="season-bar" style={{ transform: `scaleY(${plays(y) / max})` }} />
            <span className="micro muted">{plays(y).toLocaleString()} plays</span>
          </button>
        ))}
      </div>
      <button className="btn primary" style={{ marginTop: 36 }} onClick={() => go('billboard')}>
        Watch season {year} <Icon.right />
      </button>
    </main>
  );
}
