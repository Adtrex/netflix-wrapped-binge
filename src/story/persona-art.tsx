import type { PersonaId } from '../engine/types';

/** Original line-art emblems, one per persona. */
export function PersonaArt({ id }: { id: PersonaId }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'square' as const };
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      {id === 'binger' && (
        <g {...common}>
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={20 + i * 6} y={24 + i * 10} width={60} height={34} opacity={0.35 + i * 0.16} />)}
          <path d="M57 76l14 8-14 8z" fill="currentColor" />
        </g>
      )}
      {id === 'nightowl' && (
        <g {...common}>
          <path d="M78 22a38 38 0 1 0 20 52A30 30 0 0 1 78 22z" />
          {[[30, 30], [22, 52], [44, 18], [96, 30]].map(([x, y]) => <path key={x + '-' + y} d={`M${x} ${y - 4}v8M${x - 4} ${y}h8`} strokeWidth={2} />)}
        </g>
      )}
      {id === 'comfort' && (
        <g {...common}>
          <path d="M92 60a32 32 0 1 1-10-23" />
          <path d="M84 22v16H68" />
          <path d="M44 72c0-10 16-10 16-2 0-8 16-8 16 2 0 8-16 16-16 16S44 80 44 72z" fill="currentColor" stroke="none" />
        </g>
      )}
      {id === 'explorer' && (
        <g {...common}>
          <circle cx="60" cy="60" r="38" />
          <path d="M60 22v8M60 90v8M22 60h8M90 60h8" />
          <path d="M74 46L52 54 46 74 68 66z" fill="currentColor" />
        </g>
      )}
      {id === 'loyalist' && (
        <g {...common}>
          <circle cx="60" cy="60" r="40" />
          <circle cx="60" cy="60" r="30" strokeWidth={1.5} />
          <path d="M54 44l10-6v46" strokeWidth={6} />
        </g>
      )}
      {id === 'weekend' && (
        <g {...common}>
          <rect x="18" y="28" width="84" height="66" />
          <path d="M18 44h84M36 20v14M84 20v14" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={22 + i * 11.4} y={56} width={8} height={8} fill={i >= 5 ? 'currentColor' : 'none'} strokeWidth={1.5} />)}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={'b' + i} x={22 + i * 11.4} y={72} width={8} height={8} fill={i >= 5 ? 'currentColor' : 'none'} strokeWidth={1.5} />)}
        </g>
      )}
      {id === 'quitter' && (
        <g {...common}>
          <rect x="20" y="30" width="80" height="54" />
          <path d="M52 46l20 11-20 11z" fill="currentColor" />
          <path d="M30 98h60" />
          <path d="M30 98h8" strokeWidth={6} />
          <path d="M86 18l16 16M102 18L86 34" />
        </g>
      )}
      {id === 'cinephile' && (
        <g {...common}>
          <circle cx="60" cy="56" r="34" />
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
            return <circle key={i} cx={60 + Math.cos(a) * 18} cy={56 + Math.sin(a) * 18} r={7} />;
          })}
          <circle cx="60" cy="56" r="4" fill="currentColor" />
          <path d="M94 56h12v40H70" />
        </g>
      )}
    </svg>
  );
}
