'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  NAKSHATRAS,
  NATURES,
  NAVAGRAHA,
  RASHIS,
  grahaInfo,
  grahaPositions,
  moonNakshatra,
  naturesFor,
  nextMoonIn,
  nextSankranti,
  nakshatraById,
  rashiById,
  INTENT_NAKSHATRAS,
  type Graha,
  type GrahaPosition,
  type Nakshatra,
  type Rashi,
} from '@/lib/jyotish';
import { ayanamsa } from '@/lib/panchang';
import { intentsOfPlanet } from '@/lib/tree';
import { formatTime } from './Sky';
import BirthChart from './BirthChart';
import intentsData from '@/data/intents.json';
import type { Intent } from '@/lib/types';

type Selection = { kind: 'rashi'; id: string } | { kind: 'nakshatra'; id: string } | { kind: 'graha'; graha: Graha };

const ritualHref = (query: string) => `/?q=${encodeURIComponent(query)}`;
const libraryHref = (entityId: string) => `/library/?entity=${encodeURIComponent(entityId)}`;
const GLYPH = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((g) => `${g}\uFE0E`);
const ELEMENT_FILL = { Fire: '#d0602d', Earth: '#7d8a3a', Air: '#c9b04a', Water: '#3b6fd1' };
/** Library entries for the gods who preside over a nakshatra, where the Library has them. */
const NAKSHATRA_GOD: Record<string, string> = {
  rohini: 'brahma', mrigashira: 'chandra', ardra: 'shiva', pushya: 'guru', vishakha: 'indra', jyeshtha: 'indra', shravana: 'vishnu',
};
const intents = intentsData as Intent[];

const dm = (deg: number) => {
  const d = Math.floor(deg);
  return `${d}°${String(Math.floor((deg - d) * 60)).padStart(2, '0')}′`;
};
const formatDay = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

function activate(e: KeyboardEvent, go: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    go();
  }
}

// ─── The wheel ──────────────────────────────────────────────────────────────

const C = 200;
// 0° of Mesha at the left, the zodiac running counter-clockwise, as charts draw it.
const point = (lon: number, r: number) => {
  const a = ((180 + lon) * Math.PI) / 180;
  return [C + r * Math.cos(a), C - r * Math.sin(a)];
};
function sector(from: number, to: number, r1: number, r2: number) {
  const [x1, y1] = point(from, r2);
  const [x2, y2] = point(to, r2);
  const [x3, y3] = point(to, r1);
  const [x4, y4] = point(from, r1);
  const large = to - from > 180 ? 1 : 0;
  // Counter-clockwise on screen as longitude grows: sweep flag 0 outside, 1 back inside.
  return `M${x1},${y1} A${r2},${r2} 0 ${large} 0 ${x2},${y2} L${x3},${y3} A${r1},${r1} 0 ${large} 1 ${x4},${y4} Z`;
}

function Wheel({
  positions,
  ayan,
  selected,
  onSelect,
}: {
  positions: GrahaPosition[];
  ayan: number;
  selected: Selection;
  onSelect: (s: Selection) => void;
}) {
  // Spread grahas that stand close together onto inner rings.
  const placed = useMemo(() => {
    const sorted = [...positions].sort((a, b) => a.lon - b.lon);
    const out: Array<GrahaPosition & { r: number }> = [];
    for (const p of sorted) {
      const near = out.filter((q) => Math.abs(((p.lon - q.lon + 540) % 360) - 180) < 9);
      out.push({ ...p, r: 98 - near.length * 22 });
    }
    return out;
  }, [positions]);
  const equinox = (360 - ayan) % 360;
  const [ex1, ey1] = point(equinox, 40);
  // The label sits just inside the line's inner end.
  const [ex2, ey2] = point(equinox, 196);
  const [elx, ely] = point(equinox, 28);

  return (
    <svg viewBox="0 0 400 400" className="w-full h-auto" role="group" aria-label="The sidereal zodiac">
      {RASHIS.map((r) => {
        const sel = selected.kind === 'rashi' && selected.id === r.id;
        const [tx, ty] = point(r.index * 30 + 15, 172);
        return (
          <g
            key={r.id}
            role="button"
            tabIndex={0}
            aria-label={`${r.name}, ${r.western}`}
            aria-pressed={sel}
            onClick={() => onSelect({ kind: 'rashi', id: r.id })}
            onKeyDown={(e) => activate(e, () => onSelect({ kind: 'rashi', id: r.id }))}
            className="cursor-pointer focus:outline-none"
          >
            <path
              d={sector(r.index * 30, r.index * 30 + 30, 150, 194)}
              fill={ELEMENT_FILL[r.element]}
              fillOpacity={sel ? 0.55 : 0.16}
              stroke="var(--gold)"
              strokeOpacity={sel ? 0.9 : 0.35}
              strokeWidth={sel ? 1.5 : 0.7}
            />
            <text x={tx} y={ty - 4} textAnchor="middle" fontSize={15} fill="var(--gold)">
              {GLYPH[r.index]}
            </text>
            <text x={tx} y={ty + 11} textAnchor="middle" fontSize={7.5} fill="var(--foreground)" opacity={0.75}>
              {r.name}
            </text>
          </g>
        );
      })}
      {NAKSHATRAS.map((n) => {
        const from = (n.index * 360) / 27;
        const sel = selected.kind === 'nakshatra' && selected.id === n.id;
        const [tx, ty] = point(from + 360 / 54, 133);
        return (
          <g
            key={n.id}
            role="button"
            tabIndex={0}
            aria-label={`${n.name}, nakshatra ${n.index + 1}`}
            aria-pressed={sel}
            onClick={() => onSelect({ kind: 'nakshatra', id: n.id })}
            onKeyDown={(e) => activate(e, () => onSelect({ kind: 'nakshatra', id: n.id }))}
            className="cursor-pointer focus:outline-none"
          >
            <title>{n.name}</title>
            <path
              d={sector(from, from + 360 / 27, 116, 150)}
              fill="var(--gold)"
              fillOpacity={sel ? 0.4 : n.index % 2 ? 0.04 : 0.09}
              stroke="var(--gold)"
              strokeOpacity={0.3}
              strokeWidth={0.6}
            />
            <text x={tx} y={ty + 3} textAnchor="middle" fontSize={8} fill="var(--foreground)" opacity={sel ? 1 : 0.6}>
              {n.index + 1}
            </text>
          </g>
        );
      })}
      {/* Where the spring equinox — 0° of tropical Aries — now falls among the stars. */}
      <line x1={ex1} y1={ey1} x2={ex2} y2={ey2} stroke="var(--foreground)" strokeOpacity={0.45} strokeDasharray="3 4" />
      <text x={elx} y={ely + 2.5} fontSize={7} fill="var(--foreground)" opacity={0.6} textAnchor="middle">
        equinox
      </text>
      <circle cx={C} cy={C} r={116} fill="none" stroke="var(--gold)" strokeOpacity={0.25} />
      {placed.map((p) => {
        const [x, y] = point(p.lon, p.r);
        const sel = selected.kind === 'graha' && selected.graha === p.graha;
        const info = grahaInfo(p.graha);
        return (
          <g
            key={p.graha}
            role="button"
            tabIndex={0}
            aria-label={`${info.sanskrit} in ${p.rashi.name}`}
            aria-pressed={sel}
            onClick={() => onSelect({ kind: 'graha', graha: p.graha })}
            onKeyDown={(e) => activate(e, () => onSelect({ kind: 'graha', graha: p.graha }))}
            className="cursor-pointer focus:outline-none"
          >
            <line x1={C} y1={C} x2={x} y2={y} stroke="var(--gold)" strokeOpacity={0.12} />
            <circle cx={x} cy={y} r={10} fill="var(--background)" stroke="var(--gold)" strokeWidth={sel ? 2 : 0.8} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fill="var(--gold)">
              {info.glyph}
            </text>
          </g>
        );
      })}
      <circle cx={C} cy={C} r={3} fill="var(--gold)" opacity={0.6} />
    </svg>
  );
}

// ─── The panels ─────────────────────────────────────────────────────────────

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] sm:grid-cols-[9rem_1fr] gap-3 py-1.5" style={{ borderTop: '1px solid var(--hairline)' }}>
      <dt className="eyebrow text-foreground/45 pt-0.5">{label}</dt>
      <dd className="text-sm text-foreground/85">{children}</dd>
    </div>
  );
}

function GrahaLink({ g }: { g: Graha }) {
  const info = grahaInfo(g);
  return (
    <Link href={libraryHref(info.entityId)} className="text-gold hover:underline">
      {info.sanskrit} <span className="text-foreground/50">({g})</span>
    </Link>
  );
}

function Chips({ items }: { items: Intent[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((i) => (
        <Link key={i.id} href={ritualHref(i.label)} className="tag hover:text-gold">
          {i.label}
        </Link>
      ))}
    </div>
  );
}

function RashiPanel({
  r,
  positions,
  ingress,
  ayan,
  onSelect,
}: {
  r: Rashi;
  positions: GrahaPosition[];
  ingress?: Date;
  ayan: number;
  onSelect: (s: Selection) => void;
}) {
  const here = positions.filter((p) => p.rashi.id === r.id);
  // The nakshatra padas the sign holds: nine quarters of 3°20′.
  const padas = Array.from({ length: 9 }, (_, i) => {
    const q = r.index * 9 + i;
    return { n: NAKSHATRAS[Math.floor(q / 4)], pada: (q % 4) + 1 };
  });
  const mansions = [...new Set(padas.map((p) => p.n))].map((n) => ({
    n,
    padas: padas.filter((p) => p.n === n).map((p) => p.pada),
  }));
  const workings = r.lord === 'Rahu' || r.lord === 'Ketu' ? [] : intentsOfPlanet([r.lord]);
  const tropStart = r.index * 30 + ayan;
  const trop = (lon: number) => `${dm(lon % 30)} ${RASHIS[Math.floor((lon % 360) / 30)].western}`;
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow text-gold/70">
          The {r.index + 1}
          {['st', 'nd', 'rd'][r.index] ?? 'th'} rashi · {r.element} · {r.modality}
        </p>
        <h2 className="display-title text-3xl sm:text-4xl mt-2 flex items-baseline gap-3">
          <span className="text-gold text-4xl">{GLYPH[r.index]}</span>
          <span className="gilt">{r.name}</span>
        </h2>
        <p className="text-foreground/60 mt-1">
          “{r.meaning}” · sidereal {r.western}
        </p>
        <p className="text-foreground/80 mt-4 leading-relaxed">
          Among the fixed stars, {r.name} now spans {trop(tropStart)} to {trop(tropStart + 30)} of the tropical
          zodiac, because the equinox has slipped {dm(ayan)} back since the two coincided.
        </p>
      </header>
      <dl>
        <Row label="Lord">
          <GrahaLink g={r.lord} />
        </Row>
        {r.exalted && (
          <Row label="Exalted here">
            <GrahaLink g={r.exalted} />
          </Row>
        )}
        {r.debilitated && (
          <Row label="Debilitated here">
            <GrahaLink g={r.debilitated} />
          </Row>
        )}
        <Row label="Element · quality">
          {r.element} · {r.modality === 'Movable' ? 'movable (chara)' : r.modality === 'Fixed' ? 'fixed (sthira)' : 'dual (dvisvabhava)'}
        </Row>
        <Row label="Body">{r.body} of Kalapurusha, the cosmic man</Row>
        <Row label="Nakshatras">
          {mansions.map(({ n, padas: p }, i) => (
            <span key={n.id}>
              {i > 0 && ' · '}
              <button type="button" className="text-gold hover:underline" onClick={() => onSelect({ kind: 'nakshatra', id: n.id })}>
                {n.name}
              </button>{' '}
              <span className="text-foreground/50">{p.length === 4 ? 'all four padas' : `pada ${p.join(', ')}`}</span>
            </span>
          ))}
        </Row>
        <Row label="The Sun">
          {positions.find((p) => p.graha === 'Sun')!.rashi.id === r.id
            ? 'is here now'
            : ingress
              ? `enters on ${formatDay(ingress)} — ${r.name} Sankranti`
              : '—'}
        </Row>
        <Row label="Here now">
          {here.length === 0
            ? 'No graha'
            : here.map((p, i) => (
                <span key={p.graha}>
                  {i > 0 && ' · '}
                  <button type="button" className="text-gold hover:underline" onClick={() => onSelect({ kind: 'graha', graha: p.graha })}>
                    {grahaInfo(p.graha).sanskrit}
                  </button>{' '}
                  <span className="text-foreground/50">
                    {dm(p.degree)}
                    {p.retrograde && p.graha !== 'Rahu' && p.graha !== 'Ketu' ? ' ℞' : ''}
                  </span>
                </span>
              ))}
        </Row>
      </dl>
      {workings.length > 0 && (
        <section>
          <h3 className="section-label mb-2">In the Generator · workings of its lord, {r.lord}</h3>
          <Chips items={workings} />
        </section>
      )}
    </div>
  );
}

function NakshatraPanel({ n, now, positions, onSelect }: { n: Nakshatra; now: Date; positions: GrahaPosition[]; onSelect: (s: Selection) => void }) {
  const from = (n.index * 360) / 27;
  const start = RASHIS[Math.floor(from / 30)];
  const end = RASHIS[Math.floor((from + 360 / 27 - 0.0001) / 30)];
  const moon = useMemo(() => moonNakshatra(now), [now]);
  const next = useMemo(() => nextMoonIn(n, now), [n, now]);
  const isNow = moon.nakshatra.id === n.id;
  const god = NAKSHATRA_GOD[n.id];
  const here = positions.filter((p) => p.nakshatra.id === n.id);
  const workings = intents.filter(
    (i) => INTENT_NAKSHATRAS[i.id]?.includes(n.id) || naturesFor([i.id, i.label, ...i.tags].join(' ')).includes(n.nature)
  );
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow text-gold/70">
          Nakshatra {n.index + 1} of 27 · {NATURES[n.nature].name} ({NATURES[n.nature].sanskrit})
        </p>
        <h2 className="display-title text-3xl sm:text-4xl mt-2">
          <span className="gilt">{n.name}</span>
        </h2>
        <p className="text-foreground/60 mt-1">“{n.meaning}”</p>
        <p className="text-foreground/80 mt-4 leading-relaxed">
          A mansion of the Moon, which passes through one of the twenty-seven each day or so of her sidereal month.
          Its stars are {n.stars}. Its nature is {NATURES[n.nature].name.toLowerCase()}: a time for{' '}
          {NATURES[n.nature].suits}.
        </p>
      </header>
      <dl>
        <Row label="Deity">
          {god ? (
            <Link href={libraryHref(god)} className="text-gold hover:underline">
              {n.deity}
            </Link>
          ) : (
            n.deity
          )}
        </Row>
        <Row label="Lord">
          <GrahaLink g={n.lord} /> <span className="text-foreground/50">· {grahaInfo(n.lord).dashaYears} years in the Vimshottari dasha</span>
        </Row>
        <Row label="Symbol">{n.symbol}</Row>
        <Row label="Stars">{n.stars}</Row>
        <Row label="Span">
          {dm(from % 30)} {start.name} to {dm((from + 360 / 27) % 30 || 30)} {end.name}
        </Row>
        <Row label="The Moon">
          {isNow
            ? `is here now, until ${formatDay(moon.ends)}, ${formatTime(moon.ends)}`
            : `comes next on ${formatDay(next.start)}, ${formatTime(next.start)}, until ${formatTime(next.end)}`}
        </Row>
        {here.length > 0 && (
          <Row label="Here now">
            {here.map((p, i) => (
              <span key={p.graha}>
                {i > 0 && ' · '}
                <button type="button" className="text-gold hover:underline" onClick={() => onSelect({ kind: 'graha', graha: p.graha })}>
                  {grahaInfo(p.graha).sanskrit}
                </button>{' '}
                <span className="text-foreground/50">pada {p.pada}</span>
              </span>
            ))}
          </Row>
        )}
      </dl>
      {workings.length > 0 && (
        <section>
          <h3 className="section-label mb-2">In the Generator · workings this mansion suits</h3>
          <Chips items={workings} />
        </section>
      )}
    </div>
  );
}

function GrahaPanel({ p, onSelect }: { p: GrahaPosition; onSelect: (s: Selection) => void }) {
  const info = grahaInfo(p.graha);
  const node = p.graha === 'Rahu' || p.graha === 'Ketu';
  const owns = RASHIS.filter((r) => r.lord === p.graha);
  const exalted = RASHIS.find((r) => r.exalted === p.graha);
  const debilitated = RASHIS.find((r) => r.debilitated === p.graha);
  const mansions = NAKSHATRAS.filter((n) => n.lord === p.graha);
  const workings = node ? [] : intentsOfPlanet([p.graha]);
  const rashiBtn = (r: Rashi) => (
    <button key={r.id} type="button" className="text-gold hover:underline" onClick={() => onSelect({ kind: 'rashi', id: r.id })}>
      {r.name}
    </button>
  );
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow text-gold/70">
          One of the Navagraha · {node ? 'a shadow graha, a node of the Moon' : p.graha}
        </p>
        <h2 className="display-title text-3xl sm:text-4xl mt-2 flex items-baseline gap-3">
          <span className="text-gold text-4xl">{info.glyph}</span>
          <span className="gilt">{info.sanskrit}</span>
        </h2>
        <p className="text-foreground/80 mt-4 leading-relaxed">
          Now in {p.rashi.name} at {dm(p.degree)}, in the nakshatra {p.nakshatra.name}, pada {p.pada}
          {p.dignity ? ` — ${p.dignity}` : ''}
          {p.retrograde && !node ? ', and retrograde' : ''}.
        </p>
        <Link href={libraryHref(info.entityId)} className="inline-block mt-2 text-sm text-gold hover:underline">
          {info.sanskrit} in the Library — gem, grain, mantra and temple →
        </Link>
      </header>
      <dl>
        {owns.length > 0 && <Row label="Rules">{owns.map((r, i) => <span key={r.id}>{i > 0 && ' · '}{rashiBtn(r)}</span>)}</Row>}
        {exalted && <Row label="Exalted in">{rashiBtn(exalted)}</Row>}
        {debilitated && <Row label="Debilitated in">{rashiBtn(debilitated)}</Row>}
        <Row label="Lord of">
          {mansions.map((n, i) => (
            <span key={n.id}>
              {i > 0 && ' · '}
              <button type="button" className="text-gold hover:underline" onClick={() => onSelect({ kind: 'nakshatra', id: n.id })}>
                {n.name}
              </button>
            </span>
          ))}
        </Row>
        <Row label="Dasha">{info.dashaYears} years of the 120-year Vimshottari cycle</Row>
      </dl>
      {workings.length > 0 && (
        <section>
          <h3 className="section-label mb-2">In the Generator · workings of {p.graha}</h3>
          <Chips items={workings} />
        </section>
      )}
    </div>
  );
}

// ─── The tab ────────────────────────────────────────────────────────────────

export default function SiderealView() {
  // The sky is read in the browser, at the moment the page is opened.
  const [now, setNow] = useState<Date | null>(null);
  const [selected, setSelected] = useState<Selection>({ kind: 'rashi', id: 'mesha' });
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = new Date();
    const q = new URLSearchParams(window.location.search);
    const r = rashiById(q.get('rashi') ?? '');
    const n = nakshatraById(q.get('nakshatra') ?? '');
    const g = NAVAGRAHA.find((x) => x.graha.toLowerCase() === q.get('graha') || x.entityId === q.get('graha'));
    const sun = grahaPositions(t).find((p) => p.graha === 'Sun')!;
    /* eslint-disable react-hooks/set-state-in-effect -- the time and the address are only known in the browser */
    setNow(t);
    setSelected(
      r ? { kind: 'rashi', id: r.id } : n ? { kind: 'nakshatra', id: n.id } : g ? { kind: 'graha', graha: g.graha } : { kind: 'rashi', id: sun.rashi.id }
    );
    /* eslint-enable react-hooks/set-state-in-effect */
    if ((r || n || g) && window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'start' }));
    }
  }, []);
  // The birth chart is drawn only once the sky is read, so go to it then if the address asks.
  useEffect(() => {
    if (now && window.location.hash === '#birth-chart') {
      requestAnimationFrame(() => document.getElementById('birth-chart')?.scrollIntoView({ block: 'start' }));
    }
  }, [now]);

  const positions = useMemo(() => (now ? grahaPositions(now) : []), [now]);
  const ayan = useMemo(() => (now ? ayanamsa(now) : 24.2), [now]);
  // The Sun's entry into each sign over the coming year.
  const ingresses = useMemo(() => {
    const out = new Map<string, Date>();
    if (!now) return out;
    let t = now;
    for (let i = 0; i < 12; i++) {
      const s = nextSankranti(t);
      out.set(s.rashi.id, s.time);
      t = new Date(s.time.getTime() + 3_600_000);
    }
    return out;
  }, [now]);

  const select = (s: Selection) => {
    setSelected(s);
    if (panel.current && window.matchMedia('(max-width: 1023px)').matches) {
      panel.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (!now) return <div className="card p-8 text-foreground/50">Reading the sky…</div>;

  const content =
    selected.kind === 'rashi' ? (
      <RashiPanel r={rashiById(selected.id)!} positions={positions} ingress={ingresses.get(selected.id)} ayan={ayan} onSelect={select} />
    ) : selected.kind === 'nakshatra' ? (
      <NakshatraPanel n={nakshatraById(selected.id)!} now={now} positions={positions} onSelect={select} />
    ) : (
      <GrahaPanel p={positions.find((p) => p.graha === selected.graha)!} onSelect={select} />
    );

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-[minmax(0,28rem)_1fr] gap-6">
        <div className="lg:sticky lg:top-20 self-start space-y-4">
          <div className="card p-4 sm:p-6">
            <Wheel positions={positions} ayan={ayan} selected={selected} onSelect={select} />
            <p className="text-xs text-foreground/45 text-center mt-2">
              Choose a sign, a nakshatra (1–27) or a graha · the dashed line is the spring equinox
            </p>
          </div>
          <div className="card p-4 sm:p-5">
            <p className="section-label mb-2">
              The grahas now · {now.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, {formatTime(now)}
            </p>
            <ul className="text-sm space-y-1">
              {positions.map((p) => (
                <li key={p.graha} className="flex items-baseline gap-2">
                  <span className="text-gold w-5 text-center">{grahaInfo(p.graha).glyph}</span>
                  <button type="button" className="text-gold hover:underline w-20 text-left" onClick={() => select({ kind: 'graha', graha: p.graha })}>
                    {grahaInfo(p.graha).sanskrit}
                  </button>
                  <span className="text-foreground/75 min-w-0">
                    {p.rashi.name} {dm(p.degree)} · {p.nakshatra.name}
                    <span className="text-foreground/45">
                      {p.dignity ? ` · ${p.dignity}` : ''}
                      {p.retrograde && p.graha !== 'Rahu' && p.graha !== 'Ketu' ? ' · ℞' : ''}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-foreground/45 mt-3">Ayanamsa (Lahiri) {dm(ayan)}</p>
          </div>
        </div>
        <div ref={panel} className="card p-5 sm:p-8 scroll-mt-20 self-start" aria-live="polite">
          {content}
        </div>
      </div>
      <BirthChart />
    </div>
  );
}
