import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { Icon, Toggle } from '../components/ui';
import { DESIGNS, renderCard, SIZES, toBlob, type CardType, type Format, type PosterStyle } from './render';
import { COLORWAYS, DESIGN_LABELS, type Design } from './designs';
import { track } from '../lib/analytics';
import { openTip, tipsOn } from '../lib/support';
import { sound } from '../audio/sound';

const TYPES: { id: CardType; label: string }[] = [
  ...DESIGNS.map((d) => ({ id: d as CardType, label: DESIGN_LABELS[d] })),
  { id: 'summary', label: 'Summary' },
  { id: 'top10', label: 'Top 10' },
  { id: 'still', label: 'Still watching?' },
  { id: 'persona', label: 'Persona' },
  { id: 'credits', label: 'End credits' },
];

export function Share() {
  const { stats, who, enrich, theme, go } = useStore();
  const titleKey = useMemo(() => sessionStorage.getItem('binged:shareTitle'), []);
  const single = titleKey ? stats?.titles.find((t) => t.key === titleKey) : undefined;
  const [type, setType] = useState<CardType>(single ? 'title' : 'review');
  const [format, setFormat] = useState<Format>('post');
  const [colorway, setColorway] = useState(0);
  const isDesign = (DESIGNS as string[]).includes(type);
  // classic cards always use the Bold look
  const look: PosterStyle = 'bold';
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [guilty, setGuilty] = useState<string | null>(null);
  const [hideName, setHideName] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => () => sessionStorage.removeItem('binged:shareTitle'), []);

  useEffect(() => {
    if (!stats) return;
    let cancelled = false;
    setBusy(true);
    renderCard({ type, format, s: stats, who, enrich, theme, privacy: { hidden, guilty, hideName }, title: single, style: look, colorway }).then(async (c) => {
      if (cancelled) return;
      canvas.current = c;
      try {
        const b = await toBlob(c);
        setUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(b);
        });
      } catch {
        setMsg('Some artwork blocked export. Using generated art instead.');
      }
      setBusy(false);
    });
    return () => {
      cancelled = true;
    };
  }, [type, format, look, colorway, stats, who, enrich, theme, hidden, guilty, hideName, single]);

  if (!stats) return null;
  const flash = (t: string) => {
    setMsg(t);
    setTimeout(() => setMsg(null), 2000);
  };
  const filename = `bingetape-${stats.year}-${type}${isDesign ? '-' + COLORWAYS[type as Design][colorway].name.toLowerCase() : ''}-${format}.png`;
  const blob = async () => toBlob(canvas.current!);

  const card = { card: type, format };
  const share = async () => {
    sound.play('shutter');
    track('poster_shared', card);
    const file = new File([await blob()], filename, { type: 'image/png' });
    const data = { files: [file], title: `My ${stats.year} Binge Tape`, text: `My ${stats.year}, binge-watched 🍿 Get yours at ${location.host.replace(/^www\./, '')}` };
    if (navigator.canShare?.(data)) {
      try {
        await navigator.share(data);
      } catch {
        /* user cancelled */
      }
    } else download();
  };
  const download = async () => {
    sound.play('shutter');
    track('poster_downloaded', card);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await blob());
    a.download = filename;
    a.click();
    flash('Saved');
  };
  const copy = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': await blob() })]);
      sound.play('shutter');
      track('poster_copied', card);
      flash('Copied');
    } catch {
      flash('Copy isn’t supported here. Try Download.');
    }
  };
  const toggleHidden = (k: string) => {
    const n = new Set(hidden);
    if (n.has(k)) n.delete(k);
    else n.add(k);
    setHidden(n);
  };
  const [w, h] = SIZES[format];
  const titles = stats.top.slice(0, 10);

  return (
    <main className="page share">
      <div className="share-grid">
        <div className="share-preview">
          <div className={`print ${busy ? 'printing' : ''}`} style={{ aspectRatio: `${w} / ${h}`, '--ar': w / h } as CSSProperties}>
            {url && <img src={url} alt={`${type} share card preview`} />}
            <span className="print-bar" />
          </div>
        </div>
        <div className="share-panel">
          <p className="micro share-kicker">Share</p>
          <h1 className="l share-title">Make it a poster.</h1>
          <div className="seg-ctl share-cards" role="radiogroup" aria-label="Card">
            {(single ? [{ id: 'title' as CardType, label: single.name }, ...TYPES] : TYPES).map((t) => (
              <button key={t.id} role="radio" aria-checked={type === t.id} className={`micro ${type === t.id ? 'on' : ''}`} onClick={() => setType(t.id)} disabled={t.id === 'still' && !stats.biggestDay}>
                {t.label}
              </button>
            ))}
          </div>
          {isDesign && (
            <>
              <p className="micro muted share-label share-opt">Colour</p>
              <div className="colorways share-opt" role="radiogroup" aria-label="Colourway">
                {COLORWAYS[type as Design].map((c, i) => (
                  <button key={c.name} role="radio" aria-checked={colorway === i} className={`colorway ${colorway === i ? 'on' : ''}`} onClick={() => setColorway(i)}>
                    <span className="cw-dot" style={{ background: c.swatch }} />
                    <span className="micro">{c.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <p className="micro muted share-label share-opt">Format</p>
          <div className="seg-ctl share-opt share-formats" role="radiogroup" aria-label="Format">
            {(['post', 'story', 'square', 'wide'] as Format[]).map((f) => (
              <button key={f} role="radio" aria-checked={format === f} className={`micro ${format === f ? 'on' : ''}`} onClick={() => setFormat(f)}>
                {f === 'post' ? 'Post 4:5' : f === 'story' ? 'Story 9:16' : f === 'square' ? 'Square 1:1' : 'Wide 16:9'}
              </button>
            ))}
          </div>
          <div className="row share-actions">
            <button className="btn primary" onClick={share} disabled={busy}><Icon.share /> Share</button>
            <button className="btn" onClick={download} disabled={busy}><Icon.download /> Download</button>
            <button className="btn" onClick={copy} disabled={busy}><Icon.copy /> Copy</button>
          </div>
          {tipsOn && (
            <p className="tip-line">
              Free, no ads, made by one person.{' '}
              <button type="button" className="dz-link" onClick={() => openTip('share')}>Fund my next binge 🍿</button>
            </p>
          )}
          {msg && <p className="micro fade-up" role="status"><Icon.check size={14} /> {msg}</p>}

          <h2 className="m" style={{ marginTop: 32 }}>Hide titles</h2>
          <p className="serif muted small">Anything hidden becomes a “Classified” tile. Nobody needs to know.</p>
          <hr className="rule" />
          <ul className="hide-list">
            {titles.map((t, i) => (
              <li key={t.key}>
                <span className="micro muted tabular">{i + 1}</span>
                <span className="serif hide-name">{t.name}</span>
                <button className={`micro chipbtn ${guilty === t.key ? 'on' : ''}`} onClick={() => setGuilty(guilty === t.key ? null : t.key)} title="Guilty pleasure mode">
                  Redact
                </button>
                <Toggle on={hidden.has(t.key)} onChange={() => toggleHidden(t.key)}>
                  <span className="sr-only">Hide {t.name}</span>
                </Toggle>
              </li>
            ))}
          </ul>
          <hr className="rule" />
          <div style={{ marginTop: 14 }}>
            <Toggle on={hideName} onChange={setHideName}><span className="serif">Hide my name</span></Toggle>
          </div>
          <div className="row" style={{ marginTop: 28 }}>
            <button className="btn ghost" onClick={() => go('browse')}>Browse your year</button>
          </div>
        </div>
      </div>
    </main>
  );
}
