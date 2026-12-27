'use client';

import Link from 'next/link';
import { useMemo, useState, useSyncExternalStore } from 'react';
import type { Correspondence } from '@/lib/types';
import {
  moonInfo,
  parseTiming,
  planetaryHours,
  sunSign,
  suggestDates,
  type DateSuggestion,
  type Planet,
  type PlanetaryHour,
} from '@/lib/timing';
import { getLocationSnapshot, getServerLocation, subscribeLocation } from '@/lib/location';
import { alignmentFor, alignmentNow, mostAlignedDate, type Alignment } from '@/lib/cycles';
import { formatTime, HoursFor, LocationControls, MoonGlyph, timeOn, voidOnDay } from './Sky';
import Moon3D from './three/Moon3D';
import {
  GRAHA_OF_DEITY,
  NATURES,
  grahaInfo,
  nakshatraAt,
  nextMoonInAny,
  panchangOn,
  suitedNakshatras,
  type Panchang,
} from '@/lib/jyotish';
import { bhavaOfIntent, birthChart, lordOfHouse, rashiOfHouse, taraOf, type BirthChart } from '@/lib/birthchart';
import { getBirthSnapshot, getServerBirth, subscribeBirth } from '@/lib/birth';

interface TimingCardProps {
  correspondences: Correspondence;
}

const TIME_OF_DAY_NOTE = {
  dawn: 'Traditionally begun at dawn.',
  noon: 'Traditionally performed at noon, with the sun at its height.',
  midnight: 'Traditionally performed at midnight.',
};

function formatDay(d: Date, now: Date): string {
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
}

const HARMONY_STYLE = {
  color: 'var(--gold)',
  borderColor: 'color-mix(in srgb, var(--gold) 45%, transparent)',
  background: 'color-mix(in srgb, var(--gold) 10%, transparent)',
};
const AGAINST_STYLE = {
  color: 'var(--caution-title)',
  borderColor: 'var(--caution-border)',
  background: 'var(--caution-bg)',
};

/** Each cycle as a chip: ✓ in harmony with the working's planet, ✗ against it, plain when neither. */
function CycleChips({ a }: { a: Alignment }) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1.5">
        {a.layers.map((l) => (
          <span
            key={l.cycle}
            className="tag"
            style={l.aligned === true ? HARMONY_STYLE : l.aligned === false ? AGAINST_STYLE : { opacity: 0.7 }}
          >
            {l.aligned === true ? '✓ ' : l.aligned === false ? '✗ ' : ''}
            {l.label}
          </span>
        ))}
      </div>
      <p className="text-xs text-foreground/50">
        {a.inHarmony} {a.inHarmony === 1 ? 'cycle' : 'cycles'} in harmony with {a.for}
        {a.against > 0 && ` · ${a.against} against`}
      </p>
    </div>
  );
}

/** The day in the Panchang: the Moon's mansion, the yoga, and the hours to avoid and to seek. */
function VedicDay({ p, day, own }: { p: Panchang; day: Date; own: string[] }) {
  const n = p.nakshatra.nakshatra;
  return (
    <p className="text-xs text-foreground/60 leading-relaxed">
      <span className="text-foreground/75">Panchang</span> · Moon in{' '}
      <Link href={`/sidereal/?nakshatra=${n.id}`} className="text-gold hover:underline">
        {n.name}
      </Link>{' '}
      ({NATURES[n.nature].name.toLowerCase()}
      {own.includes(n.id) ? `; mansion of ${n.deity.split(',')[0]}, as the work asks` : ''}) until {timeOn(p.nakshatra.ends, day)} · {p.yoga.name} yoga
      {p.yoga.inauspicious ? ' (unfavourable)' : ''} ·{' '}
      <span style={{ color: 'var(--caution-title)' }}>
        Rahu Kalam {formatTime(p.rahuKalam.start)}–{formatTime(p.rahuKalam.end)}
      </span>{' '}
      · Abhijit muhurta {formatTime(p.abhijit.start)}–{formatTime(p.abhijit.end)}
    </p>
  );
}

const ordinalHouse = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

/** What the practitioner's own birth chart says of this working: its house, that house's lord, and today's tara. */
function NatalNote({ chart, intentId, deity, now }: { chart: BirthChart | null; intentId?: string; deity?: string; now: Date }) {
  if (!chart) {
    return (
      <p className="text-xs text-foreground/55">
        <Link href="/sidereal/#birth-chart" className="text-gold hover:underline">
          Add your birth chart
        </Link>{' '}
        on the Sidereal tab, and these dates will also be judged by your own Tara Bala, the Moon’s mansion counted from
        the one you were born under.
      </p>
    );
  }
  const bhava = intentId ? bhavaOfIntent(intentId) : undefined;
  const graha = deity ? GRAHA_OF_DEITY[deity] : undefined;
  const lord = bhava ? lordOfHouse(chart, bhava.n) : graha;
  const natal = lord ? chart.grahas.find((g) => g.graha === lord)! : undefined;
  const tara = taraOf(chart.moon.nakshatra.index, nakshatraAt(now).index);
  return (
    <div className="space-y-1">
      <p className="section-label">In your birth chart</p>
      {(bhava || graha) && (
      <p className="text-sm text-foreground/70 leading-relaxed">
        {bhava && (
          <>
            This is a matter of your {ordinalHouse(bhava.n)} house ({bhava.sanskrit}: {bhava.governs}) — {rashiOfHouse(chart.first, bhava.n).name}, ruled by{' '}
          </>
        )}
        {!bhava && graha && <>Your </>}
        {natal && lord && (
          <>
            <Link href={`/library/?entity=${grahaInfo(lord).entityId}`} className="text-gold hover:underline">
              {grahaInfo(lord).sanskrit}
            </Link>
            {bhava ? ', who stands' : ' stands'} in {natal.rashi.name}, your {ordinalHouse(natal.house)} house
            {natal.dignity ? `, ${natal.dignity}` : ''}.{' '}
            {natal.dignity === 'debilitated'
              ? `Strengthen ${grahaInfo(lord).sanskrit} before or within the work — on its day, with its mantra and offerings.`
              : natal.dignity === 'exalted' || natal.dignity === 'own sign'
                ? `A strong ally: call on ${grahaInfo(lord).sanskrit} in the work.`
                : `Honouring ${grahaInfo(lord).sanskrit} on its day supports the work.`}
          </>
        )}
      </p>
      )}
      <p className="text-xs text-foreground/55">
        Today the Moon is in your {tara.name} tara ({tara.meaning}). Dates below are judged by your Tara Bala too.
      </p>
    </div>
  );
}

function Suggestion({
  s,
  now,
  hours,
  planets,
  cycles,
  highlight,
  panchang,
  own = [],
}: {
  s: DateSuggestion;
  now: Date;
  hours: PlanetaryHour[] | null | undefined;
  planets: Planet[];
  cycles?: Alignment;
  highlight?: string;
  panchang?: Panchang;
  own?: string[];
}) {
  return (
    <li className="py-4 flex gap-4" style={{ borderTop: '1px solid var(--hairline)' }}>
      <div className="w-14 shrink-0 text-center">
        <p className="eyebrow text-foreground/50">{s.date.toLocaleDateString(undefined, { month: 'short' })}</p>
        <p className="text-3xl font-display text-gold font-bold leading-none mt-1" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {s.date.getDate()}
        </p>
      </div>
      <div className="flex-1 min-w-0 space-y-2">
        {highlight && <p className="eyebrow text-gold">{highlight}</p>}
        <p className="text-sm text-foreground/90 font-semibold">{formatDay(s.date, now)}</p>
        {s.reasons.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {s.reasons.map((r) => (
              <span key={r} className="tag">{r}</span>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2 text-xs text-foreground/60">
          <MoonGlyph angle={s.moon.angle} size={18} />
          <span>
            {s.moon.phaseName} · {Math.round(s.moon.illumination * 100)}% lit
            {s.exactPhase && <> · exact {s.exactPhase.name.toLowerCase()} at {formatTime(s.exactPhase.time)}</>}
            {s.exactEvent && <> · {s.exactEvent.name.toLowerCase()} at {formatTime(s.exactEvent.time)}</>}
          </span>
        </div>
        {s.festival && (
          <p className="text-xs text-foreground/70">
            {s.festival.detail}
            {s.festival.start && (
              <span className="text-foreground/50">
                {' · '}
                {s.festival.end
                  ? `puja ${timeOn(s.festival.start, s.date)} – ${timeOn(s.festival.end, s.date)}`
                  : `moonrise ${timeOn(s.festival.start, s.date)}`}
              </span>
            )}
          </p>
        )}
        {s.voids.length > 0 && (
          <p className="text-xs text-foreground/60">
            Moon void of course {s.voids.map((v) => voidOnDay(v, s.date)).join(' and ')}
            {s.voidAtWorking
              ? ' — including the usual time for this working, so begin before or after it.'
              : ' — begin the working outside it.'}
          </p>
        )}
        {s.partial && (
          <p className="text-xs text-foreground/50 italic">Closest available — not every condition is met.</p>
        )}
        {cycles && <CycleChips a={cycles} />}
        {panchang && <VedicDay p={panchang} day={s.date} own={own} />}
        {planets.length > 0 && hours && <HoursFor hours={hours} planets={planets} voids={s.voids} />}
        {planets.length > 0 && hours === null && (
          <p className="text-xs text-foreground/50 italic">
            The sun doesn&apos;t both rise and set here that day, so there are no planetary hours.
          </p>
        )}
      </div>
    </li>
  );
}

export default function TimingCard({ correspondences: c }: TimingCardProps) {
  const [now] = useState(() => new Date());
  const location = useSyncExternalStore(subscribeLocation, getLocationSnapshot, getServerLocation);
  const birth = useSyncExternalStore(subscribeBirth, getBirthSnapshot, getServerBirth);
  const chart = useMemo(() => (birth ? birthChart(birth) : null), [birth]);
  // The practitioner's birth nakshatra, from which the taras are counted.
  const janma = chart?.moon.nakshatra.index ?? null;

  const plan = useMemo(() => parseTiming(c), [c]);
  // A location sets the sunrise from which Hindu festival days, Rahu Kalam and the Panchang are reckoned.
  const place = location;
  const suggestions = useMemo(() => suggestDates(plan, now, { place }), [plan, now, place]);
  const tonight = useMemo(() => moonInfo(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21)), [now]);

  // The cycles — hour, day, the Moon's sign and phase, the Sun's sign and the
  // planet's own condition — judged at each day's working time.
  const cyclesFor = (s: DateSuggestion) => alignmentFor(plan, s.date, place, s.festival, janma);
  const best = useMemo(() => mostAlignedDate(plan, now, { place, birth: janma }), [plan, now, place, janma]);
  const skyNow = useMemo(() => alignmentNow(plan, now, place, janma), [plan, now, place, janma]);
  // The most aligned date leads the list, unless it is already one of the next dates.
  const listed = useMemo(
    () => (best && !suggestions.some((s) => s.date.getTime() === best.date.getTime()) ? [best, ...suggestions] : suggestions),
    [best, suggestions]
  );

  // The day of each suggestion in the Panchang.
  const panchangs = useMemo(() => listed.map((s) => panchangOn(s.date, location)), [listed, location]);
  // The mansions of the Moon that suit this kind of work, and the next time she enters one.
  const suited = useMemo(() => suitedNakshatras(plan.natures, plan.ownNakshatras), [plan]);
  const nextSuited = useMemo(() => nextMoonInAny(suited, now), [suited, now]);

  const hoursByDay = useMemo(() => {
    if (!location || plan.hourPlanets.length === 0) return undefined;
    return listed.map((s) => planetaryHours(s.date, location.lat, location.lon));
  }, [location, plan.hourPlanets, listed]);

  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <div className="card space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-display text-gold font-semibold">Timing</h3>
        <span className="eyebrow text-foreground/40 text-right">Next favorable dates</span>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="flex items-center gap-2.5">
          <Moon3D angle={tonight.angle} size={48} fallback={<MoonGlyph angle={tonight.angle} size={30} />} />
          <div>
            <p className="section-label">Tonight</p>
            <p className="text-sm text-foreground/80">
              {tonight.phaseName} · {Math.round(tonight.illumination * 100)}% lit · Sun in {sunSign(now)}
            </p>
          </div>
        </div>
        <p className="text-sm text-foreground/55 italic flex-1 min-w-[12rem]">&ldquo;{c.timing}&rdquo;</p>
      </div>

      {skyNow && (
        <div className="space-y-2">
          <p className="section-label">
            The cycles now, for {skyNow.for}
            {plan.planetVia && ` (through ${plan.planetVia})`}
          </p>
          <CycleChips a={skyNow} />
        </div>
      )}

      {suited.length > 0 && (
        <div className="space-y-1">
          <p className="section-label">The Moon’s mansions for this work</p>
          <p className="text-sm text-foreground/70 leading-relaxed">
            In Jyotish this is {plan.natures.map((n) => NATURES[n].name.toLowerCase()).join(' and ')} work —{' '}
            {plan.natures.map((n) => NATURES[n].suits).join('; ')}. Begin it with the Moon in{' '}
            {suited.map((n, i) => (
              <span key={n.id}>
                {i > 0 && (i === suited.length - 1 ? ' or ' : ', ')}
                <Link href={`/sidereal/?nakshatra=${n.id}`} className="text-gold hover:underline">
                  {n.name}
                </Link>
                {plan.ownNakshatras.includes(n.id) && (
                  <span className="text-foreground/50">
                    {' '}
                    ({plan.hinduDeity ? `${plan.hinduDeity}’s` : `mansion of ${n.deity.split(',')[0]}`})
                  </span>
                )}
              </span>
            ))}
            .
          </p>
          {nextSuited && (
            <p className="text-xs text-foreground/55">
              Next: the Moon in {nextSuited.nakshatra.name}{' '}
              {nextSuited.start <= now ? 'now' : `from ${formatDay(nextSuited.start, now)}, ${formatTime(nextSuited.start)}`}, until{' '}
              {formatDay(nextSuited.end, now)}, {formatTime(nextSuited.end)}.
            </p>
          )}
        </div>
      )}

      <NatalNote chart={chart} intentId={c.intentId} deity={plan.hinduDeity} now={now} />

      {listed.length > 0 ? (
        <ol className="list-none">
          {listed.map((s, i) => (
            <Suggestion
              key={s.date.getTime()}
              s={s}
              now={now}
              hours={hoursByDay?.[i]}
              planets={plan.hourPlanets}
              cycles={best && s.date.getTime() === best.date.getTime() ? best.alignment : cyclesFor(s)}
              highlight={best && s.date.getTime() === best.date.getTime() ? 'Most aligned in the next six months' : undefined}
              panchang={panchangs[i]}
              own={plan.ownNakshatras}
            />
          ))}
        </ol>
      ) : (
        <p className="text-sm text-foreground/60">No date in the next six months meets these conditions.</p>
      )}

      {plan.timeOfDay && <p className="text-sm text-foreground/60">{TIME_OF_DAY_NOTE[plan.timeOfDay]}</p>}

      <LocationControls
        location={location}
        purpose={plan.hinduDeity ? (plan.hourPlanets.length > 0 ? 'both' : 'festivals') : plan.hourPlanets.length > 0 ? 'hours' : 'panchang'}
      />

      {c.eleke && (
        <p className="text-xs text-foreground/50 italic leading-relaxed">
          Lucumí practice times a working by the Orisha&apos;s day; planetary hours and the void-of-course moon
          belong to Western astrology and are not part of the tradition, so neither is given here.
        </p>
      )}

      <p className="text-xs text-foreground/40">
        Moon phases and solstices computed with astronomy-engine for your time zone ({zone}). The moon is judged
        at {plan.timeOfDay ?? '9 pm'} on each day.
        {plan.hinduDeity &&
          ` ${plan.hinduDeity}’s festivals follow the Panchang, as in the Almanac: each is kept on the day its tithi (lunar day) holds at its appointed hour, reckoned from ${location ? 'sunrise at your location' : 'a 6 am sunrise until you share a location'}, so dates can differ by a day from those published for India.`}
        {plan.hinduDeity &&
          ` The most aligned date is the day in the next six months on which most of ${plan.hinduDeity}’s observances meet: their weekday, a tithi sacred to them each month, and their festivals.`}
        {plan.branches.length > 0 &&
          ' The most aligned date is the animal’s day in the next six months that the Five Phases favour most: its heavenly stem the same element as the animal or feeding it, in a solar-term month and a year of the animal, its trine or its secret friend rather than its clash.'}
        {plan.planet &&
          ` Each cycle has a ruling planet — the hour and the day in the Chaldean order, the Moon's and the Sun's signs by their traditional rulers — and a working stands in harmony when they are ruled by its planet${plan.planetVia ? ` (${plan.planetVia} works through ${plan.planet}, the old ruler of its sign)` : ''}, and when that planet is strong in its own sign or exaltation and moving direct. The most aligned date is the day in the next six months, of those meeting the working's own conditions, where most cycles agree.`}
        {` The Moon’s nakshatra is read in the sidereal zodiac (Lahiri ayanamsa), as Jyotish does: a mansion whose deity is the power this work calls on, or whose nature suits it, stands in harmony; a fierce or sharp mansion stands against gentle work, as the muhurta texts teach. Rahu Kalam — one eighth of each day, reckoned from ${location ? 'your' : 'a 6 am'} sunrise — is held unfit for beginning anything.`}
        {plan.observesVoidMoon &&
          ' Days when the moon is void of course at that time are passed over, since a working begun then is held not to come to fruition — except fixed holy days, which can’t move.'}
      </p>
    </div>
  );
}
