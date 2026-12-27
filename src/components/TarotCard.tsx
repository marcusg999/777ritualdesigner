import { ASTRO_GLYPH, type Trump } from '@/lib/tarot';
import type { Path } from '@/lib/tree';

/** The alchemical triangle of an element, drawn rather than typed: few fonts carry the glyphs. */
function ElementGlyph({ element, cx, cy, size, color }: { element: string; cx: number; cy: number; size: number; color: string }) {
  const h = size * 0.87;
  const up = element === 'Fire' || element === 'Air';
  const pts = up
    ? `${cx},${cy - h / 2} ${cx + size / 2},${cy + h / 2} ${cx - size / 2},${cy + h / 2}`
    : `${cx - size / 2},${cy - h / 2} ${cx + size / 2},${cy - h / 2} ${cx},${cy + h / 2}`;
  const bar = element === 'Air' || element === 'Earth';
  return (
    <g stroke={color} strokeWidth={2.2} fill="none" strokeLinejoin="round">
      <polygon points={pts} />
      {bar && <line x1={cx - size * 0.36} y1={cy + (up ? 1 : -1) * h * 0.08} x2={cx + size * 0.36} y2={cy + (up ? 1 : -1) * h * 0.08} />}
    </g>
  );
}

/**
 * An original card face for a trump: its numeral, the path's Hebrew letter
 * on a disc of the path's color, its element, planet or sign, and its name.
 */
export default function TarotCard({ trump, path, className = '' }: { trump: Trump; path: Path; className?: string }) {
  const glyph = ASTRO_GLYPH[path.attribution];
  const words = trump.name.replace(/^The /, '').toUpperCase();
  return (
    <svg
      viewBox="0 0 140 240"
      className={className}
      role="img"
      aria-label={`${trump.numeral} ${trump.name}: the card of the path of ${path.letter}, ${path.attribution}`}
    >
      <defs>
        <radialGradient id={`glow-${path.number}`} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor={path.fill} stopOpacity={0.45} />
          <stop offset="100%" stopColor={path.fill} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={1} y={1} width={138} height={238} rx={9} fill="#14111c" stroke="var(--gold)" strokeOpacity={0.7} strokeWidth={1.5} />
      <rect x={8} y={8} width={124} height={224} rx={5} fill={`url(#glow-${path.number})`} stroke={path.fill} strokeWidth={1.5} />
      <rect x={12} y={12} width={116} height={216} rx={3} fill="none" stroke="var(--gold)" strokeOpacity={0.25} strokeWidth={0.75} />

      <text x={70} y={34} textAnchor="middle" fontSize={15} fill="#e9d9a6" style={{ fontFamily: 'var(--font-display, serif)', letterSpacing: '0.12em' }}>
        {trump.numeral}
      </text>
      <line x1={46} y1={42} x2={94} y2={42} stroke="var(--gold)" strokeOpacity={0.4} strokeWidth={0.75} />

      {/* Rays */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return (
          <line
            key={i}
            x1={70 + Math.cos(a) * 36}
            y1={104 + Math.sin(a) * 36}
            x2={70 + Math.cos(a) * 46}
            y2={104 + Math.sin(a) * 46}
            stroke={path.fill}
            strokeOpacity={0.7}
            strokeWidth={1.2}
          />
        );
      })}
      <circle cx={70} cy={104} r={31} fill={path.fill} />
      <circle cx={70} cy={104} r={31} fill="none" stroke="#e9d9a6" strokeOpacity={0.6} strokeWidth={1} />
      <text x={70} y={117} textAnchor="middle" fontSize={36} fill="#14111c" lang="he" style={{ fontFamily: 'serif' }}>
        {path.glyph}
      </text>

      {glyph ? (
        <text x={70} y={176} textAnchor="middle" fontSize={22} fill="#e9d9a6" style={{ fontFamily: 'serif' }}>
          {glyph}
        </text>
      ) : (
        <ElementGlyph element={path.attribution} cx={70} cy={168} size={20} color="#e9d9a6" />
      )}

      <line x1={30} y1={194} x2={110} y2={194} stroke="var(--gold)" strokeOpacity={0.4} strokeWidth={0.75} />
      <text
        x={70}
        y={213}
        textAnchor="middle"
        fontSize={words.length > 11 ? 8.5 : 10.5}
        fill="#e9d9a6"
        style={{ fontFamily: 'var(--font-display, serif)', letterSpacing: '0.14em' }}
      >
        {words}
      </text>
    </svg>
  );
}
