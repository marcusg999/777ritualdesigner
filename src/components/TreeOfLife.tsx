'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  PATHS,
  PLANET_DAY,
  angelsOfPath,
  SEPHIROTH,
  SIGN_DATES,
  entitiesOn,
  entityNamed,
  intentsOfElement,
  intentsOfPlanet,
  namedParts,
  pathsOf,
  sephirah,
  sephirahOfSphere,
  type Path,
  type Sephirah,
  type SephirahId,
} from '@/lib/tree';
import { SIGN_RULER } from '@/lib/cycles';
import { ordinal } from '@/lib/timing';
import { trumpOfPath } from '@/lib/tarot';
import TarotCard from './TarotCard';
import type { Entity } from '@/lib/types';

type Labels = 'letters' | 'trumps';

type Selection = { kind: 'sephirah'; id: SephirahId } | { kind: 'path'; number: number };

const ritualHref = (query: string) => `/?q=${encodeURIComponent(query)}`;
const libraryHref = (entityId: string) => `/library/?entity=${encodeURIComponent(entityId)}`;
const R = 30;
// Where along its path (0 at the upper end) a letter sits: off Daath, off the
// crossbars' letters and clear of Yesod's name.
const LABEL_AT: Record<number, number> = { 13: 0.38, 25: 0.32, 29: 0.68, 31: 0.68 };
const MALKUTH_QUARTERS = ['#c9b04a', '#6b7a34', '#8a4b2a', '#141414']; // citrine, olive, russet, black

function activate(e: KeyboardEvent, go: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    go();
  }
}

// ─── The diagram ────────────────────────────────────────────────────────────

function TreeDiagram({
  selected,
  onSelect,
  labels,
}: {
  selected: Selection;
  onSelect: (s: Selection) => void;
  labels: Labels;
}) {
  const isSel = (s: Selection) =>
    s.kind === selected.kind && (s.kind === 'sephirah' ? s.id === (selected as typeof s).id : s.number === (selected as typeof s).number);
  const lit = selected.kind === 'sephirah' ? new Set(pathsOf(selected.id).map((p) => p.number)) : new Set<number>();

  return (
    <svg viewBox="0 0 400 760" className="w-full h-auto max-h-[80vh]" role="group" aria-label="The Tree of Life">
      {/* The three pillars, faintly. */}
      {[70, 200, 330].map((x) => (
        <line key={x} x1={x} y1={20} x2={x} y2={745} stroke="var(--hairline)" strokeWidth={1} strokeDasharray="2 6" />
      ))}

      {PATHS.map((p) => {
        const a = sephirah(p.from);
        const b = sephirah(p.to);
        const sel: Selection = { kind: 'path', number: p.number };
        const on = isSel(sel);
        const t = LABEL_AT[p.number] ?? 0.5;
        const mx = a.x + (b.x - a.x) * t;
        const my = a.y + (b.y - a.y) * t;
        return (
          <g
            key={p.number}
            role="button"
            tabIndex={0}
            aria-label={`Path ${p.number}, ${p.letter}: ${p.tarot}, ${p.attribution}`}
            aria-pressed={on}
            className="cursor-pointer outline-none tree-target"
            onClick={() => onSelect(sel)}
            onKeyDown={(e) => activate(e, () => onSelect(sel))}
          >
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={18} />
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={p.fill}
              strokeWidth={on ? 9 : 6}
              strokeLinecap="round"
              opacity={on || lit.has(p.number) ? 1 : 0.55}
            />
            <circle
              cx={mx}
              cy={my}
              r={labels === 'trumps' ? 12.5 : 11}
              fill="var(--surface)"
              stroke={on ? 'var(--gold)' : p.fill}
              strokeWidth={on ? 2.5 : 1.5}
            />
            {labels === 'trumps' ? (
              <text
                x={mx}
                y={my + 3}
                textAnchor="middle"
                fontSize={trumpOfPath(p.number).numeral.length > 3 ? 7.5 : 9}
                fill="var(--foreground)"
                style={{ fontFamily: 'var(--font-display, serif)' }}
              >
                {trumpOfPath(p.number).numeral}
              </text>
            ) : (
              <text x={mx} y={my + 4.5} textAnchor="middle" fontSize={13} fill="var(--foreground)" style={{ fontFamily: 'serif' }}>
                {p.glyph}
              </text>
            )}
          </g>
        );
      })}

      {SEPHIROTH.map((s) => {
        const sel: Selection = { kind: 'sephirah', id: s.id };
        const on = isSel(sel);
        const daath = s.id === 'daath';
        return (
          <g
            key={s.id}
            role="button"
            tabIndex={0}
            aria-label={`${s.number ? `${s.number}. ` : ''}${s.name}, ${s.meaning}`}
            aria-pressed={on}
            className="cursor-pointer outline-none tree-target"
            onClick={() => onSelect(sel)}
            onKeyDown={(e) => activate(e, () => onSelect(sel))}
          >
            {s.fill === 'quartered' ? (
              <g>
                {MALKUTH_QUARTERS.map((c, i) => {
                  const a0 = -135 + i * 90;
                  const rad = (d: number) => (d * Math.PI) / 180;
                  const p1 = [s.x + R * Math.cos(rad(a0)), s.y + R * Math.sin(rad(a0))];
                  const p2 = [s.x + R * Math.cos(rad(a0 + 90)), s.y + R * Math.sin(rad(a0 + 90))];
                  return <path key={c} d={`M${s.x},${s.y} L${p1[0]},${p1[1]} A${R},${R} 0 0 1 ${p2[0]},${p2[1]} Z`} fill={c} />;
                })}
                <circle cx={s.x} cy={s.y} r={R} fill="none" stroke={on ? 'var(--gold)' : 'var(--card-border)'} strokeWidth={on ? 3 : 1.5} />
              </g>
            ) : (
              <circle
                cx={s.x}
                cy={s.y}
                r={daath ? R - 6 : R}
                fill={daath ? 'transparent' : s.fill}
                stroke={on ? 'var(--gold)' : daath ? 'var(--foreground)' : 'color-mix(in srgb, var(--foreground) 25%, transparent)'}
                strokeOpacity={daath && !on ? 0.4 : 1}
                strokeDasharray={daath ? '4 4' : undefined}
                strokeWidth={on ? 3 : 1.5}
              />
            )}
            {s.number && (
              <text
                x={s.x}
                y={s.y + 6}
                textAnchor="middle"
                fontSize={17}
                fontWeight={600}
                fill={['kether', 'chokmah', 'tiphareth'].includes(s.id) ? '#1a1720' : '#f4f1ea'}
                style={{ fontFamily: 'var(--font-display, serif)' }}
              >
                {s.number}
              </text>
            )}
            {/* The middle pillar's paths run straight down, so its names go beside the circle. */}
            <text
              x={s.pillar === 'Equilibrium' ? s.x - (daath ? R : R + 7) : s.x}
              y={s.pillar === 'Equilibrium' ? s.y + 4 : s.y + R + 15}
              textAnchor={s.pillar === 'Equilibrium' ? 'end' : 'middle'}
              fontSize={12}
              fill={on ? 'var(--gold)' : 'var(--foreground)'}
              opacity={on ? 1 : daath ? 0.5 : 0.8}
              style={{ letterSpacing: '0.08em' }}
            >
              {s.name.toUpperCase()}
            </text>
          </g>
        );
      })}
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

const present = (v?: string | string[]) => (Array.isArray(v) ? v.length > 0 : !!v && v !== '—');

/** Gods' names, each linked to its entry in the Library. */
function Names({ names }: { names: string[] }) {
  return (
    <>
      {names.map((n, i) => (
        <span key={n}>
          {i > 0 && ', '}
          {namedParts(n).map((part, j) =>
            part.entity ? (
              <Link
                key={j}
                href={libraryHref(part.entity.id)}
                className="text-gold hover:underline"
                title={`${part.entity.name} in the Library`}
              >
                {part.text}
              </Link>
            ) : (
              <span key={j}>{part.text}</span>
            )
          )}
        </span>
      ))}
    </>
  );
}

function Chips({ items }: { items: Array<{ key: string; label: string; query: string }> }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((i) => (
        <Link key={i.key} href={ritualHref(i.query)} className="tag hover:text-gold">
          {i.label}
        </Link>
      ))}
    </div>
  );
}

function PathLink({ p, onSelect }: { p: Path; onSelect: (s: Selection) => void }) {
  return (
    <button type="button" onClick={() => onSelect({ kind: 'path', number: p.number })} className="tag hover:text-gold">
      <bdi className="mr-1.5" style={{ fontFamily: 'serif' }}>
        {p.glyph}
      </bdi>
      {p.number} · {p.tarot.replace(/^[0IVXL]+ · /, '')}
    </button>
  );
}

function InTheApp({ planets, sephirahId }: { planets: string[]; sephirahId: SephirahId }) {
  const byTradition = entitiesOn(sephirahId);
  const intents = intentsOfPlanet(planets);
  if (byTradition.size === 0 && intents.length === 0) return null;
  return (
    <section className="space-y-3">
      <h3 className="section-label">In the Generator</h3>
      {intents.length > 0 && (
        <div>
          <p className="text-xs text-foreground/50 mb-1.5">Workings of {planets.join(' and ')}</p>
          <Chips items={intents.map((i) => ({ key: i.id, label: i.label, query: i.label }))} />
        </div>
      )}
      {[...byTradition.entries()].map(([tradition, list]) => (
        <div key={tradition}>
          <p className="text-xs text-foreground/50 mb-1.5">{tradition}</p>
          <Chips items={list.map((e) => ({ key: e.id, label: e.name, query: e.name }))} />
        </div>
      ))}
    </section>
  );
}

function SephirahPanel({ s, onSelect }: { s: Sephirah; onSelect: (sel: Selection) => void }) {
  const planet = s.planets.find((p) => PLANET_DAY[p]);
  const archangel = s.archangel && entityNamed(`Archangel ${s.archangel}`);
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow text-gold/70">
          {s.number ? `The ${['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][s.number]} sephirah` : 'The hidden sephirah'}{' '}
          · Pillar of {s.pillar}
        </p>
        <h2 className="display-title text-3xl sm:text-4xl mt-2 flex items-baseline gap-3 flex-wrap">
          <span className="gilt">{s.name}</span>
          <span className="text-2xl text-foreground/60" lang="he" style={{ fontFamily: 'serif' }}>
            {s.hebrew}
          </span>
        </h2>
        <p className="text-foreground/60 mt-1">{s.meaning}</p>
        <p className="text-foreground/80 mt-4 leading-relaxed">{s.about}</p>
        {planet && (
          <p className="text-sm text-foreground/60 mt-3">
            Work {s.name} on {PLANET_DAY[planet]}, in the hours of {planet === 'Sun' || planet === 'Moon' ? `the ${planet}` : planet}. The
            Generator’s Timing card finds the days when the hour, the day, the Moon and the Sun all favour {planet}.
          </p>
        )}
      </header>

      <dl>
        {present(s.divineName) && <Row label="Divine name">{s.divineName}</Row>}
        {s.archangel && (
          <Row label="Archangel">
            {archangel ? (
              <Link href={libraryHref(archangel.id)} className="text-gold hover:underline" title={`${archangel.name} in the Library`}>
                {s.archangel}
              </Link>
            ) : (
              s.archangel
            )}
          </Row>
        )}
        {s.choir && <Row label="Angelic choir">{s.choir}</Row>}
        <Row label="Sphere">{s.planet}</Row>
        {present(s.kingScale) && (
          <Row label="Colors">
            {s.queenScale} <span className="text-foreground/50">(Queen scale, as painted)</span> · {s.kingScale}{' '}
            <span className="text-foreground/50">(King scale)</span>
          </Row>
        )}
        {present(s.magicalImage) && <Row label="Magical image">{s.magicalImage}</Row>}
        {present(s.experience) && <Row label="Spiritual experience">{s.experience}</Row>}
        {present(s.virtue) && <Row label="Virtue">{s.virtue}</Row>}
        {s.vice && present(s.vice) && <Row label="Vice">{s.vice}</Row>}
        {present(s.tarot) && <Row label="Tarot">{s.tarot}</Row>}
        <Row label="In the body">{s.body}</Row>
        {present(s.stones) && <Row label="Stones">{s.stones.join(', ')}</Row>}
        {present(s.plants) && <Row label="Plants">{s.plants.join(', ')}</Row>}
        {present(s.scents) && <Row label="Perfumes">{s.scents.join(', ')}</Row>}
        {present(s.animals) && <Row label="Animals">{s.animals.join(', ')}</Row>}
        {present(s.gods.greek) && (
          <Row label="Greek gods">
            <Names names={s.gods.greek} />
          </Row>
        )}
        {present(s.gods.roman) && (
          <Row label="Roman gods">
            <Names names={s.gods.roman} />
          </Row>
        )}
        {present(s.gods.egyptian) && (
          <Row label="Egyptian gods">
            <Names names={s.gods.egyptian} />
          </Row>
        )}
        {present(s.gods.hindu) && (
          <Row label="Hindu gods">
            <Names names={s.gods.hindu} />
          </Row>
        )}
      </dl>

      <InTheApp planets={s.planets} sephirahId={s.id} />

      {pathsOf(s.id).length > 0 && (
        <section>
          <h3 className="section-label mb-2">Paths from {s.name}</h3>
          <div className="flex flex-wrap gap-1.5">
            {pathsOf(s.id).map((p) => (
              <PathLink key={p.number} p={p} onSelect={onSelect} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

const KIND_LABEL = { mother: 'A mother letter', double: 'A double letter', simple: 'A simple letter' };

function PathPanel({ p, onSelect }: { p: Path; onSelect: (sel: Selection) => void }) {
  const a = sephirah(p.from);
  const b = sephirah(p.to);
  const isSign = !!SIGN_DATES[p.attribution];
  const isPlanet = !!PLANET_DAY[p.attribution];
  const ruler = isSign ? SIGN_RULER[p.attribution] : undefined;
  const planetSphere = isPlanet ? sephirahOfSphere(p.attribution) : ruler ? sephirahOfSphere(ruler) : undefined;
  const intents = isPlanet || ruler ? intentsOfPlanet([isPlanet ? p.attribution : ruler!]) : intentsOfElement(p.attribution);
  const seph = (s: Sephirah) => (
    <button type="button" onClick={() => onSelect({ kind: 'sephirah', id: s.id })} className="text-gold hover:underline">
      {s.name}
    </button>
  );
  const trump = trumpOfPath(p.number);
  const angels = angelsOfPath(p);
  const angelLink = (name: string, entity?: Entity) =>
    entity ? (
      <Link href={libraryHref(entity.id)} className="text-gold hover:underline" title={`${entity.name} in the Library`}>
        {name}
      </Link>
    ) : (
      name
    );
  return (
    <div className="space-y-6">
      <header className="flex flex-col-reverse sm:flex-row gap-5 sm:gap-6">
        <div className="flex-1 min-w-0">
          <p className="eyebrow text-gold/70">
            The {ordinal(p.number)} path · {KIND_LABEL[p.kind]}
          </p>
          <h2 className="display-title text-3xl sm:text-4xl mt-2 flex items-baseline gap-3 flex-wrap">
            <span className="text-5xl text-gold" lang="he" style={{ fontFamily: 'serif' }}>
              {p.glyph}
            </span>
            <span className="gilt">{p.letter}</span>
          </h2>
          <p className="text-foreground/60 mt-1">
            “{p.meaning}” · {seph(a)} to {seph(b)}
          </p>
          <p className="text-foreground/80 mt-4 leading-relaxed">{p.about}</p>
        </div>
        <TarotCard trump={trump} path={p} className="w-32 sm:w-36 shrink-0 self-center sm:self-start drop-shadow-lg" />
      </header>

      <section>
        <h3 className="section-label mb-2">
          The card · {trump.numeral} {trump.name}
        </h3>
        <p className="text-sm italic text-gold/80">{trump.title}</p>
        <p className="text-sm text-foreground/75 mt-2 leading-relaxed">{trump.imagery}</p>
        <div className="grid sm:grid-cols-2 gap-3 mt-3">
          <div>
            <p className="eyebrow text-foreground/45 mb-1.5">Upright</p>
            <div className="flex flex-wrap gap-1.5">
              {trump.upright.map((m) => (
                <span key={m} className="tag">
                  {m}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="eyebrow text-foreground/45 mb-1.5">Reversed</p>
            <div className="flex flex-wrap gap-1.5">
              {trump.reversed.map((m) => (
                <span key={m} className="tag opacity-70">
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <dl>
        <Row label={isSign ? 'Sign' : isPlanet ? 'Planet' : 'Element'}>
          {p.attribution}
          {isSign && <span className="text-foreground/50"> · the Sun there {SIGN_DATES[p.attribution]}</span>}
          {ruler && <span className="text-foreground/50"> · ruled by {ruler}</span>}
          {isPlanet && <span className="text-foreground/50"> · its day {PLANET_DAY[p.attribution]}</span>}
        </Row>
        {angels.archangel === angels.angel ? (
          <Row label="Archangel and angel">{angelLink(angels.archangel, angels.archangelEntity)}</Row>
        ) : (
          <>
            <Row label="Archangel">{angelLink(angels.archangel, angels.archangelEntity)}</Row>
            <Row label="Angel">{angelLink(angels.angel, angels.angelEntity)}</Row>
          </>
        )}
        <Row label="Value">{p.value}</Row>
        <Row label="Color">
          <span className="inline-block w-3 h-3 rounded-full align-middle mr-1.5" style={{ background: p.fill }} />
          {p.kingScale} <span className="text-foreground/50">(King scale)</span>
        </Row>
        {planetSphere && (
          <Row label="Its planet’s sphere">
            {seph(sephirah(planetSphere))}
          </Row>
        )}
      </dl>
      {intents.length > 0 && (
        <section>
          <h3 className="section-label mb-2">
            In the Generator · workings of {isPlanet ? p.attribution : ruler ?? p.attribution}
          </h3>
          <Chips items={intents.map((i) => ({ key: i.id, label: i.label, query: i.label }))} />
        </section>
      )}
    </div>
  );
}

// ─── The page ───────────────────────────────────────────────────────────────

export default function TreeOfLife() {
  const [selected, setSelected] = useState<Selection>({ kind: 'sephirah', id: 'tiphareth' });
  // Open at a sephirah or path named in the address (?sephirah=binah, ?path=13), as the Library links do.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const id = q.get('sephirah');
    const n = Number(q.get('path'));
    const target: Selection | null = SEPHIROTH.some((s) => s.id === id)
      ? { kind: 'sephirah', id: id as SephirahId }
      : PATHS.some((p) => p.number === n)
        ? { kind: 'path', number: n }
        : null;
    if (!target) return;
    setSelected(target); // eslint-disable-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'start' }));
    }
  }, []);
  const [labels, setLabels] = useState<Labels>('letters');
  const panel = useRef<HTMLDivElement>(null);
  const select = (s: Selection) => {
    setSelected(s);
    // On a phone the panel is below the tree: bring it into view.
    if (panel.current && window.matchMedia('(max-width: 1023px)').matches) {
      panel.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
  const content =
    selected.kind === 'sephirah' ? (
      <SephirahPanel s={sephirah(selected.id)} onSelect={select} />
    ) : (
      <PathPanel p={PATHS.find((p) => p.number === selected.number)!} onSelect={select} />
    );

  return (
    <div className="grid lg:grid-cols-[minmax(0,26rem)_1fr] gap-6">
      {/* Sticky on a plain wrapper: .card sets position: relative, which would turn top-20 into a plain offset. */}
      <div className="lg:sticky lg:top-20 self-start">
        <div className="card p-4 sm:p-6">
          <div className="flex justify-center gap-1 mb-3" role="group" aria-label="Label the paths with">
            {(['letters', 'trumps'] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={labels === l}
                onClick={() => setLabels(l)}
                className={`px-3 py-1 rounded-md text-xs eyebrow transition-colors ${
                  labels === l ? 'text-gold' : 'text-foreground/50 hover:text-foreground'
                }`}
                style={labels === l ? { background: 'color-mix(in srgb, var(--gold) 12%, transparent)' } : undefined}
              >
                {l === 'letters' ? 'Hebrew letters' : 'Tarot trumps'}
              </button>
            ))}
          </div>
          <TreeDiagram selected={selected} onSelect={select} labels={labels} />
          <p className="text-xs text-foreground/45 text-center mt-2">Choose a sephirah or a path</p>
        </div>
      </div>
      <div ref={panel} className="card p-5 sm:p-8 scroll-mt-20 self-start" aria-live="polite">
        {content}
      </div>
    </div>
  );
}
