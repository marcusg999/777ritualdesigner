'use client';

import Link from 'next/link';
import { useMemo, useState, useSyncExternalStore } from 'react';
import type { Correspondence } from '@/lib/types';
import { birthChart } from '@/lib/birthchart';
import { getBirthSnapshot, getServerBirth, subscribeBirth } from '@/lib/birth';
import { grahaInfo, type Graha } from '@/lib/jyotish';
import { fitsChart, natalWorking, type FocusGraha, type Role } from '@/lib/natal';

const ORD = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
const BENEFIC: Graha[] = ['Jupiter', 'Venus', 'Mercury', 'Moon'];

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const fmt = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function GrahaLink({ g }: { g: Graha }) {
  return (
    <Link href={`/library/?entity=${grahaInfo(g).entityId}`} className="text-gold hover:underline">
      {grahaInfo(g).sanskrit}
    </Link>
  );
}

function roleText(role: Role, house?: number, via?: string) {
  if (role === 'house') return `lord of your ${ORD(house!)} house`;
  if (role === 'deity') return 'the graha you invoke';
  return `the planet of this working${via ? ` (through ${via})` : ''}`;
}

const STANDING = {
  strong: { text: 'A strong ally: call on it in the work.', color: 'var(--gold)' },
  weak: { text: 'Strengthen it before the work — see the outline.', color: 'var(--caution-title)' },
  steady: { text: 'Honour it on its day; it supports the work.', color: 'var(--foreground)' },
};

function Focus({ f, house, via }: { f: FocusGraha; house?: number; via?: string }) {
  const r = f.remedies;
  const chips = [
    r.day,
    r.color && `${r.color}`,
    r.grain && r.grain.toLowerCase(),
    r.stone && r.stone.split(' (')[0].toLowerCase(),
    r.metal && r.metal.toLowerCase(),
  ].filter(Boolean) as string[];
  return (
    <li className="py-3 space-y-1.5" style={{ borderTop: '1px solid var(--hairline)' }}>
      <p className="text-sm text-foreground/80 leading-relaxed">
        <span className="text-gold/80 mr-1.5">{grahaInfo(f.graha).glyph}</span>
        <GrahaLink g={f.graha} />, {f.roles.map((role) => roleText(role, house, via)).join(' and ')}, stands {f.why}
        {f.natal.retrograde && f.graha !== 'Rahu' && f.graha !== 'Ketu' ? ', retrograde' : ''}.{' '}
        <span style={{ color: STANDING[f.standing].color }}>{STANDING[f.standing].text}</span>
      </p>
      <div className="flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <span key={c} className="tag">
            {c}
          </span>
        ))}
      </div>
      {r.mantra && <p className="text-xs text-foreground/55 italic">{r.mantra}</p>}
    </li>
  );
}

/** The working fitted to the viewer's own birth chart: the grahas it runs through, the period now running, the birth star. */
export default function NatalCard({ correspondences: c }: { correspondences: Correspondence }) {
  const birth = useSyncExternalStore(subscribeBirth, getBirthSnapshot, getServerBirth);
  const [now] = useState(() => new Date());
  const w = useMemo(() => (birth && fitsChart(c) ? natalWorking(birthChart(birth), c, now) : null), [birth, c, now]);

  if (!fitsChart(c)) return null;
  if (!w) {
    return (
      <div className="card !py-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-foreground/65 max-w-2xl">
          <span className="text-gold">✦</span> Fit this ritual to your birth chart: the graha to work through, how it
          stood when you were born, the period you are passing through, and dates judged by your own Moon.
        </p>
        <Link href="/sidereal/#birth-chart" className="btn-ghost px-4 py-2 text-sm">
          Add your birth chart
        </Link>
      </div>
    );
  }

  const occupants = w.occupants;
  return (
    <section className="card space-y-4" aria-labelledby="natal-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 id="natal-heading" className="text-xl font-display text-gold font-semibold">
          Your chart in this working
        </h3>
        <Link href="/sidereal/#birth-chart" className="eyebrow text-foreground/45 hover:text-gold">
          Janma kundali →
        </Link>
      </div>

      {w.bhava && w.houseSign && (
        <p className="text-sm text-foreground/75 leading-relaxed">
          A matter of your <span className="text-gold">{ORD(w.bhava.n)} house</span>, {w.bhava.sanskrit} — {w.bhava.governs} —
          which falls in {w.houseSign.name} for you.{' '}
          {occupants.length === 0 ? (
            'No graha stood there when you were born, so its lord carries the matter.'
          ) : (
            <>
              {occupants.map((g, i) => (
                <span key={g.graha}>
                  {i > 0 && (i === occupants.length - 1 ? ' and ' : ', ')}
                  <GrahaLink g={g.graha} />
                </span>
              ))}{' '}
              stood there at your birth
              {occupants.every((g) => BENEFIC.includes(g.graha))
                ? ', a gentle presence that favours the matter'
                : occupants.every((g) => !BENEFIC.includes(g.graha))
                  ? ', a hard presence: honour it too, so the matter is not obstructed'
                  : ', a mixed presence: honour each in turn'}
              {occupants.some((g) => g.dignity === 'debilitated')
                ? ` — though ${list(occupants.filter((g) => g.dignity === 'debilitated').map((g) => grahaInfo(g.graha).sanskrit))} ${occupants.filter((g) => g.dignity === 'debilitated').length > 1 ? 'are' : 'is'} debilitated there, and want${occupants.filter((g) => g.dignity === 'debilitated').length > 1 ? '' : 's'} strengthening.`
                : '.'}
            </>
          )}
        </p>
      )}

      {w.focus.length > 0 && (
        <div>
          <p className="section-label">The grahas this working runs through</p>
          <ul className="list-none mt-1">
            {w.focus.map((f) => (
              <Focus key={f.graha} f={f} house={w.bhava?.n} via={w.planetVia} />
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-2 text-sm text-foreground/75 leading-relaxed" style={{ borderTop: '1px solid var(--hairline)', paddingTop: '0.75rem' }}>
        {w.dasha && (
          <p>
            <span className="section-label mr-2">Your period</span>
            <GrahaLink g={w.dasha.maha.lord} />, sub-period of <GrahaLink g={w.dasha.antar.lord} />, until{' '}
            {fmt(w.dasha.antar.end)}.{' '}
            {w.dasha.touches
              ? `It touches this matter: ${w.dasha.touches}, so the time is ripe for it.`
              : `Salute ${grahaInfo(w.dasha.maha.lord).sanskrit} at the opening: every working in these years passes through its period.`}
          </p>
        )}
        <p>
          <span className="section-label mr-2">Your birth star</span>
          <Link href={`/sidereal/?nakshatra=${w.birthStar.id}`} className="text-gold hover:underline">
            {w.birthStar.name}
          </Link>
          , under {w.birthStar.deity.split(',')[0]}: salute its deity as your own guardian at the start of the work.
        </p>
        {w.ruler && (
          <p>
            <span className="section-label mr-2">Your chart’s ruler</span>
            <GrahaLink g={w.ruler.graha} />, lord of your rising sign, stands in {w.ruler.rashi.name}, your{' '}
            {ORD(w.ruler.house)} house{w.ruler.dignity ? `, ${w.ruler.dignity}` : ''}.
          </p>
        )}
      </div>

      <p className="text-xs text-foreground/45 leading-relaxed">
        Houses are counted whole-sign from your rising sign{w.ruler ? '' : ' — without a birth time, from your Moon’s sign'}
        . A graha is strong exalted or in its own sign, and weak debilitated or in the 6th, 8th or 12th house; the
        remedies — day, colour, grain, gem, metal and bija mantra — follow common Navagraha practice, which varies by
        region and family. A gem is a strong remedy: keep it on the altar unless a jyotishi advises wearing it.
      </p>
    </section>
  );
}
