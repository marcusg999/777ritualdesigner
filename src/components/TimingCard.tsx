'use client';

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

function Suggestion({
  s,
  now,
  hours,
  planets,
  cycles,
  highlight,
}: {
  s: DateSuggestion;
  now: Date;
  hours: PlanetaryHour[] | null | undefined;
  planets: Planet[];
  cycles?: Alignment;
  highlight?: string;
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

  const plan = useMemo(() => parseTiming(c), [c]);
  // A location sets the sunrise from which Hindu festival days are reckoned.
  const place = plan.hinduDeity ? location : null;
  const suggestions = useMemo(() => suggestDates(plan, now, { place }), [plan, now, place]);
  const tonight = useMemo(() => moonInfo(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21)), [now]);

  // The cycles — hour, day, the Moon's sign and phase, the Sun's sign and the
  // planet's own condition — judged at each day's working time.
  const cyclesFor = (s: DateSuggestion) => alignmentFor(plan, s.date, place, s.festival);
  const best = useMemo(() => mostAlignedDate(plan, now, { place }), [plan, now, place]);
  const skyNow = useMemo(
    () => alignmentNow(plan, now, plan.hinduDeity ? place : location),
    [plan, now, place, location]
  );
  // The most aligned date leads the list, unless it is already one of the next dates.
  const listed = useMemo(
    () => (best && !suggestions.some((s) => s.date.getTime() === best.date.getTime()) ? [best, ...suggestions] : suggestions),
    [best, suggestions]
  );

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
            />
          ))}
        </ol>
      ) : (
        <p className="text-sm text-foreground/60">No date in the next six months meets these conditions.</p>
      )}

      {plan.timeOfDay && <p className="text-sm text-foreground/60">{TIME_OF_DAY_NOTE[plan.timeOfDay]}</p>}

      {(plan.hourPlanets.length > 0 || plan.hinduDeity) && (
        <LocationControls
          location={location}
          purpose={plan.hinduDeity ? (plan.hourPlanets.length > 0 ? 'both' : 'festivals') : 'hours'}
        />
      )}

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
        {plan.observesVoidMoon &&
          ' Days when the moon is void of course at that time are passed over, since a working begun then is held not to come to fruition — except fixed holy days, which can’t move.'}
      </p>
    </div>
  );
}
