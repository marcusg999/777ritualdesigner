'use client';

import Link from 'next/link';
import { useMemo, useState, useSyncExternalStore } from 'react';
import {
  monthAlmanac,
  monthName,
  type AlmanacDay,
  type AlmanacEvent,
  type AlmanacEventKind,
} from '@/lib/almanac';
import { WEEKDAYS, localDay, ordinal, planetaryHours, sunSign } from '@/lib/timing';
import { getLocationSnapshot, getServerLocation, subscribeLocation, type SavedLocation } from '@/lib/location';
import { tithiName } from '@/lib/panchang';
import { SIGN_RULER } from '@/lib/cycles';
import type { Correspondence, Entity } from '@/lib/types';
import ifaData from '@/data/correspondences_ifa_yoruba.json';
import entitiesData from '@/data/entities.json';
import { formatTime, LocationControls, MoonGlyph, timeOn, voidOnDay } from './Sky';
import Moon3D from './three/Moon3D';
import Heavens3D from './three/Heavens3D';
import { skyPositions } from '@/lib/cycles';
import { NAKSHATRAS, NATURES, grahaInfo, panchangOn, type Panchang, type Window } from '@/lib/jyotish';
import { birthChart, dashaAt, taraOf, type BirthChart } from '@/lib/birthchart';
import { getBirthSnapshot, getServerBirth, subscribeBirth } from '@/lib/birth';
import { gochara, personalDays, shaniTransit, type PersonalDay } from '@/lib/natalDays';

type Category = 'moon' | 'sky' | 'holy';

const CATEGORY: Record<AlmanacEventKind, Category> = {
  phase: 'moon',
  'moon-sign': 'moon',
  void: 'moon',
  season: 'sky',
  'sun-sign': 'sky',
  eclipse: 'sky',
  station: 'sky',
  sabbat: 'holy',
  'holy-day': 'holy',
};

const CATEGORY_COLOR: Record<Category, string> = {
  moon: 'var(--gold)',
  sky: 'var(--amethyst)',
  holy: 'var(--holy)',
};

const CATEGORY_LABEL: Record<Category, string> = {
  moon: 'Moon',
  sky: 'Sun & planets',
  holy: 'Holy days & sabbats',
};

// Orishas honored on each weekday in Lucumí practice, from their records.
const ENTITY_NAMES = new Map((entitiesData as Entity[]).map((e) => [e.id, e.name]));
const ORISHA_WEEKDAYS = (ifaData as Correspondence[])
  .filter((c) => c.eleke && c.day && c.entityId)
  .map((c) => ({ day: c.day!, name: ENTITY_NAMES.get(c.entityId!) ?? c.entityId! }));

const ritualHref = (query: string) => `/?q=${encodeURIComponent(query)}`;

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}



function Dot({ category }: { category: Category }) {
  return <span className="inline-block w-1.5 h-1.5 rounded-full shrink-0" style={{ background: CATEGORY_COLOR[category] }} />;
}

/** Short cell label: the most notable events first. */
function cellEvents(day: AlmanacDay): AlmanacEvent[] {
  const rank: Record<AlmanacEventKind, number> = {
    eclipse: 0, season: 1, sabbat: 2, phase: 3, station: 4, 'holy-day': 5, 'sun-sign': 6, 'moon-sign': 7, void: 8,
  };
  return [...day.events].sort((a, b) => rank[a.kind] - rank[b.kind]);
}

const YOU_COLOR = 'var(--gold)';

/** A ring, for the practitioner's own days. */
function YouDot() {
  return <span className="inline-block w-1.5 h-1.5 rounded-full shrink-0" style={{ border: `1px solid ${YOU_COLOR}` }} />;
}

const VERDICT = {
  good: { mark: '✦', color: 'var(--gold)', label: 'good for you to begin' },
  poor: { mark: '✕', color: 'var(--caution-title)', label: 'poor for you to begin' },
  mixed: { mark: '', color: '', label: 'mixed for you' },
};

function DayCell({
  day,
  selected,
  isToday,
  onSelect,
  you,
}: {
  day: AlmanacDay;
  selected: boolean;
  isToday: boolean;
  onSelect: () => void;
  you?: PersonalDay;
}) {
  const events = cellEvents(day);
  const categories = [...new Set(events.map((e) => CATEGORY[e.kind]))];
  const mine = you?.events ?? [];
  const verdict = you ? VERDICT[you.verdict] : undefined;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${day.date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}: ${day.moon.phaseName}, moon in ${day.moonSign}${verdict ? `, ${verdict.label}` : ''}${[...mine, ...events].length ? `, ${[...mine, ...events].map((e) => e.title).join(', ')}` : ''}`}
      className="text-left rounded-md p-1.5 sm:p-2 min-h-[4.25rem] sm:min-h-[6.5rem] flex flex-col gap-1 transition-colors"
      style={{
        border: `1px solid ${selected ? 'var(--gold)' : 'var(--card-border)'}`,
        background: selected ? 'color-mix(in srgb, var(--gold) 10%, transparent)' : 'color-mix(in srgb, var(--surface) 55%, transparent)',
      }}
    >
      <div className="flex items-center justify-between gap-1">
        <span
          className={`text-sm font-display leading-none ${isToday ? 'text-gold font-bold' : 'text-foreground/80'}`}
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {day.date.getDate()}
          {verdict?.mark && (
            <span aria-hidden="true" className="text-[0.6rem] ml-0.5 align-top font-normal" style={{ color: verdict.color }}>
              {verdict.mark}
            </span>
          )}
        </span>
        <MoonGlyph angle={day.moon.angle} size={14} />
      </div>
      {/* Phones: one dot per category. Wider screens: the events themselves. */}
      <div className="flex gap-1 sm:hidden">
        {mine.length > 0 && <YouDot />}
        {categories.map((c) => (
          <Dot key={c} category={c} />
        ))}
      </div>
      <ul className="hidden sm:block space-y-0.5 list-none">
        {mine.map((e) => (
          <li key={e.kind} className="flex items-center gap-1 min-w-0">
            <YouDot />
            <span className="text-[0.68rem] leading-tight text-gold/90 truncate">{e.title}</span>
          </li>
        ))}
        {events.slice(0, Math.max(0, 3 - mine.length)).map((e, i) => (
          <li key={i} className="flex items-center gap-1 min-w-0">
            <Dot category={CATEGORY[e.kind]} />
            <span className="text-[0.68rem] leading-tight text-foreground/70 truncate">{e.title}</span>
          </li>
        ))}
        {events.length > 3 - mine.length && events.length > 0 && (
          <li className="text-[0.62rem] text-foreground/40 pl-2.5">+{events.length - Math.max(0, 3 - mine.length)} more</li>
        )}
      </ul>
    </button>
  );
}

function EventRow({ event, day }: { event: AlmanacEvent; day: Date }) {
  return (
    <li className="py-2.5 flex items-start gap-3" style={{ borderTop: '1px solid var(--hairline)' }}>
      <span className="flex items-center h-5">
        <Dot category={CATEGORY[event.kind]} />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-foreground/90">
          {event.title}
          {event.time && (
            <span className="text-foreground/50">
              {' · '}
              {timeOn(event.time, day)}
              {event.end && ` – ${timeOn(event.end, day)}`}
            </span>
          )}
        </p>
        {event.detail && <p className="text-xs text-foreground/55 mt-0.5">{event.detail}</p>}
      </div>
      {event.query && (
        <Link href={ritualHref(event.query)} className="text-xs text-gold hover:underline whitespace-nowrap mt-0.5">
          Open ritual →
        </Link>
      )}
    </li>
  );
}

const span = (w: Window, day: Date) => `${timeOn(w.start, day)} – ${timeOn(w.end, day)}`;

/** The day's five limbs, read at sunrise, with the hours to seek and to avoid. */
function PanchangPanel({ p, day }: { p: Panchang; day: Date }) {
  const n = p.nakshatra.nakshatra;
  const lord = grahaInfo(p.vara.lord);
  const row = (label: string, body: React.ReactNode) => (
    <div className="flex gap-3 py-1.5" style={{ borderTop: '1px solid var(--hairline)' }}>
      <dt className="w-24 shrink-0 eyebrow text-foreground/45 pt-0.5">{label}</dt>
      <dd className="text-sm text-foreground/80 min-w-0">{body}</dd>
    </div>
  );
  return (
    <div className="space-y-2">
      <p className="section-label">Panchang · the five limbs at sunrise</p>
      <dl className="grid sm:grid-cols-2 gap-x-6">
        <div>
          {row(
            'Vara',
            <>
              {p.vara.name} · ruled by{' '}
              <Link href={`/library/?entity=${lord.entityId}`} className="text-gold hover:underline">
                {lord.sanskrit}
              </Link>
            </>
          )}
          {row('Tithi', <>{tithiName(p.tithi.number)} <span className="text-foreground/50">until {timeOn(p.tithi.ends, day)}</span></>)}
          {row(
            'Nakshatra',
            <>
              <Link href={`/sidereal/?nakshatra=${n.id}`} className="text-gold hover:underline">
                {n.name}
              </Link>
              , pada {p.nakshatra.pada} <span className="text-foreground/50">until {timeOn(p.nakshatra.ends, day)}</span>
              <span className="block text-xs text-foreground/55">
                {NATURES[n.nature].name} — for {NATURES[n.nature].suits}. Its deity: {n.deity}.
              </span>
            </>
          )}
          {row(
            'Yoga',
            <>
              {p.yoga.name} <span className="text-foreground/50">({p.yoga.meaning})</span>
              {p.yoga.inauspicious && <span style={{ color: 'var(--caution-title)' }}> · unfavourable</span>}{' '}
              <span className="text-foreground/50">until {timeOn(p.yoga.ends, day)}</span>
            </>
          )}
          {row(
            'Karana',
            <>
              {p.karana.name}
              {p.karana.inauspicious && <span style={{ color: 'var(--caution-title)' }}> (Bhadra) · avoid new work</span>}{' '}
              <span className="text-foreground/50">until {timeOn(p.karana.ends, day)}</span>
            </>
          )}
        </div>
        <div>
          {row(
            'Sidereal',
            <>
              Moon in{' '}
              <Link href={`/sidereal/?rashi=${p.moonRashi.id}`} className="text-gold hover:underline">
                {p.moonRashi.name}
              </Link>{' '}
              · Sun in{' '}
              <Link href={`/sidereal/?rashi=${p.sunRashi.id}`} className="text-gold hover:underline">
                {p.sunRashi.name}
              </Link>
            </>
          )}
          {row('Sun', <>rises {formatTime(p.sunrise)} · sets {formatTime(p.sunset)}</>)}
          {row(
            'Auspicious',
            <>
              Brahma muhurta {span(p.brahmaMuhurta, day)}
              <span className="block">Abhijit muhurta {span(p.abhijit, day)}</span>
            </>
          )}
          {row(
            'Avoid',
            <span style={{ color: 'var(--caution-title)' }}>
              Rahu Kalam {span(p.rahuKalam, day)}
              <span className="block">Yamaganda {span(p.yamaganda, day)}</span>
              <span className="block">Gulika {span(p.gulika, day)}</span>
            </span>
          )}
        </div>
      </dl>
    </div>
  );
}

const ORD = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

/** The day read from the practitioner's own birth chart. */
function ForYou({ chart, you, p, day }: { chart: BirthChart | null; you?: PersonalDay; p: Panchang; day: Date }) {
  const noon = useMemo(() => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12), [day]);
  const transits = useMemo(() => (chart ? gochara(chart, noon) : []), [chart, noon]);
  if (!chart || !you) {
    return (
      <p className="text-sm text-foreground/60">
        <span className="text-gold">✦</span>{' '}
        <Link href="/sidereal/#birth-chart" className="text-gold hover:underline">
          Add your birth chart
        </Link>{' '}
        and the Almanac will mark the days good and poor for you, your birth-star days and birthdays, and where the
        grahas pass in your chart.
      </p>
    );
  }
  const { tara, chandra } = you;
  const moonText =
    chandra.house === 8
      ? '8th from your birth Moon (Chandrashtama), shunned for any beginning'
      : `${ORD(chandra.house)} from your birth Moon, ${chandra.good ? 'strong' : 'weak'} by Chandra Bala`;
  const opening =
    you.verdict === 'good'
      ? 'A good day for you to begin'
      : you.verdict === 'poor'
        ? 'Not a day for you to begin new work'
        : 'A mixed day for you';
  // The nakshatra may change before the next sunrise, and with it the tara.
  const nextSunrise = new Date(p.sunrise.getTime() + 86_400_000);
  const nextTara =
    p.nakshatra.ends < nextSunrise
      ? taraOf(chart.moon.nakshatra.index, (p.nakshatra.nakshatra.index + 1) % 27)
      : undefined;
  const dasha = dashaAt(chart.moon.lon, chart.moment, noon);
  const shani = shaniTransit(transits);
  return (
    <div className="space-y-3 rounded-md p-4" style={{ border: '1px solid var(--card-border)', background: 'color-mix(in srgb, var(--gold) 5%, transparent)' }}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="section-label">For you</p>
        <Link href="/sidereal/#birth-chart" className="eyebrow text-foreground/45 hover:text-gold">
          Your birth chart →
        </Link>
      </div>
      <p className="text-sm text-foreground/80 leading-relaxed">
        <span style={{ color: you.verdict === 'good' ? 'var(--gold)' : you.verdict === 'poor' ? 'var(--caution-title)' : undefined }}>
          {opening}
        </span>
        : at sunrise the Moon is in your {tara.name} tara ({tara.meaning}) and {moonText}.
        {nextTara && nextTara.name !== tara.name && (
          <>
            {' '}
            From {timeOn(p.nakshatra.ends, day)} it enters {NAKSHATRAS[(p.nakshatra.nakshatra.index + 1) % 27].name}, your{' '}
            {nextTara.name} tara ({nextTara.meaning.split(' — ')[0]})
            {you.verdict === 'good' && nextTara.good === false ? ', so begin before then' : ''}
            {you.verdict !== 'good' && nextTara.good === true && chandra.good ? ', which favours what is begun after it' : ''}.
          </>
        )}
      </p>
      {you.events.map((e) => (
        <p key={e.kind} className="text-sm text-foreground/80 leading-relaxed">
          <span className="text-gold">{e.title}.</span> {e.detail}
        </p>
      ))}
      {dasha && (
        <p className="text-sm text-foreground/70">
          Your period: <span className="text-gold">{grahaInfo(dasha.maha.lord).sanskrit}</span>, sub-period of{' '}
          <span className="text-gold">{grahaInfo(dasha.antar.lord).sanskrit}</span>, until{' '}
          {dasha.antar.end.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}.
        </p>
      )}
      <div className="space-y-1.5">
        <p className="eyebrow text-foreground/50">The grahas from your Moon (gochara)</p>
        <div className="flex flex-wrap gap-1.5">
          {transits.map((t) => (
            <span
              key={t.graha}
              className="tag"
              title={t.good ? 'A favourable house for its transit' : 'Not among its favourable houses'}
              style={t.good ? { color: 'var(--gold)', borderColor: 'color-mix(in srgb, var(--gold) 45%, transparent)' } : { opacity: 0.7 }}
            >
              {grahaInfo(t.graha).glyph} {grahaInfo(t.graha).sanskrit} {ORD(t.house)}
              {t.good ? ' ✓' : ''}
            </span>
          ))}
        </div>
        {shani && <p className="text-xs text-foreground/60">{shani}.</p>}
      </div>
    </div>
  );
}

function DayDetail({
  day,
  today,
  location,
  chart,
  you,
}: {
  day: AlmanacDay;
  today: Date;
  location: SavedLocation | null;
  chart: BirthChart | null;
  you?: PersonalDay;
}) {
  const hours = useMemo(
    () => (location ? planetaryHours(day.date, location.lat, location.lon) : undefined),
    [day.date, location]
  );
  const weekday = WEEKDAYS[day.date.getDay()];
  const orishas = ORISHA_WEEKDAYS.filter((o) => o.day === weekday);
  const now = new Date();
  const noon = new Date(day.date.getFullYear(), day.date.getMonth(), day.date.getDate(), 12);
  const evening = useMemo(
    () => new Date(day.date.getFullYear(), day.date.getMonth(), day.date.getDate(), 21),
    [day.date]
  );
  const sky = useMemo(() => skyPositions(evening), [evening]);
  const panchang = useMemo(() => panchangOn(day.date, location), [day.date, location]);

  return (
    <div className="card space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-display text-gold font-semibold">
          {day.date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </h3>
        {sameDay(day.date, today) && <span className="eyebrow text-foreground/40">Today</span>}
      </div>

      <div className="space-y-2">
        <p className="section-label">The heavens at 9 pm</p>
        <Heavens3D
          positions={sky}
          at={evening}
          caption="The twelve signs around the Earth — turned and tilted as it is that evening, its sunlit side toward the Sun — and each planet on its sphere in the old order — Moon, Mercury, Venus, Sun, Mars, Jupiter, Saturn — at its true place in the zodiac. Drag to turn the heavens."
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="flex items-center gap-3">
          <Moon3D angle={day.moon.angle} size={64} fallback={<MoonGlyph angle={day.moon.angle} size={40} />} />
          <div>
            <p className="section-label">Moon</p>
            <p className="text-sm text-foreground/80">
              {day.moon.phaseName} · {Math.round(day.moon.illumination * 100)}% lit
            </p>
            <p className="text-sm text-foreground/80">
              in {day.moonSign} · ruled by {SIGN_RULER[day.moonSign]}
            </p>
            {day.voids.map((v) => (
              <p key={v.start.getTime()} className="text-sm text-foreground/60">
                Void of course {voidOnDay(v, day.date)}
              </p>
            ))}
          </div>
        </div>
        <div>
          <p className="section-label">Day</p>
          <p className="text-sm text-foreground/80">
            {weekday}, ruled by {day.ruler}
          </p>
          <p className="text-sm text-foreground/80">
            Sun in {sunSign(noon)} · ruled by {SIGN_RULER[sunSign(noon)]}
          </p>
          <p className="text-sm text-foreground/80">
            {day.retrograde.length > 0 ? `Retrograde: ${day.retrograde.join(', ')}` : 'No planet retrograde'}
          </p>
        </div>
        <div>
          <p className="section-label">Lunar month</p>
          <p className="text-sm text-foreground/80">
            {day.lunarDay ? `${ordinal(day.lunarDay)} day (Athenian reckoning)` : '—'}
          </p>
          <p className="text-sm text-foreground/80">Tithi {tithiName(day.tithi)} at sunrise</p>
          <p className="text-sm text-foreground/80">
            Day of the {day.cycleDay.animal} · {day.cycleDay.name}
          </p>
        </div>
      </div>

      <ForYou chart={chart} you={you} p={panchang} day={day.date} />

      <PanchangPanel p={panchang} day={day.date} />

      {day.events.length > 0 ? (
        <ul className="list-none">
          {day.events.map((e, i) => (
            <EventRow key={i} event={e} day={day.date} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-foreground/50 italic">No phase, ingress, station or holy day falls on this day.</p>
      )}

      {orishas.length > 0 && (
        <div>
          <p className="section-label mb-1.5">Honored on {weekday}s (Lucumí)</p>
          <div className="flex flex-wrap gap-1.5">
            {orishas.map((o) => (
              <Link key={o.name} href={ritualHref(o.name)} className="tag hover:text-gold">
                {o.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <p className="section-label">Planetary hours</p>
        {hours && (
          <ol className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 list-none">
            {hours.map((h) => {
              const current = now >= h.start && now < h.end;
              const isVoid = day.voids.some((v) => v.start < h.end && v.end > h.start);
              return (
                <li
                  key={h.index}
                  className={`text-xs flex justify-between gap-2 ${current ? 'text-gold font-semibold' : 'text-foreground/70'}`}
                >
                  <span>
                    {h.planet}
                    {h.night ? ' ☾' : ''}
                    {isVoid && (
                      <abbr title="The moon is void of course during this hour" className="text-foreground/40 no-underline">
                        {' '}
                        v/c
                      </abbr>
                    )}
                  </span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{formatTime(h.start)}</span>
                </li>
              );
            })}
          </ol>
        )}
        {hours === null && (
          <p className="text-xs text-foreground/50 italic">The sun doesn&apos;t both rise and set here on this day.</p>
        )}
        <LocationControls location={location} purpose="both" />
      </div>
    </div>
  );
}

export default function AlmanacView() {
  const [today] = useState(() => localDay(new Date()));
  const [cursor, setCursor] = useState(() => ({ year: today.getFullYear(), month: today.getMonth() }));
  const [selected, setSelected] = useState<Date>(today);
  const location = useSyncExternalStore(subscribeLocation, getLocationSnapshot, getServerLocation);

  const days = useMemo(() => monthAlmanac(cursor.year, cursor.month, location), [cursor, location]);
  const birth = useSyncExternalStore(subscribeBirth, getBirthSnapshot, getServerBirth);
  const chart = useMemo(() => (birth ? birthChart(birth) : null), [birth]);
  const yours = useMemo(
    () => (chart ? personalDays(chart, days.map((d) => d.date), location) : null),
    [chart, days, location]
  );
  const selectedIndex = Math.max(0, days.findIndex((d) => sameDay(d.date, selected)));
  const selectedDay = days[selectedIndex];
  const leading = days[0].date.getDay();

  const go = (delta: number) => {
    const d = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
    setSelected(d);
  };
  const goToday = () => {
    setCursor({ year: today.getFullYear(), month: today.getMonth() });
    setSelected(today);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => go(-1)} className="btn-ghost px-3 py-1.5" aria-label="Previous month">
            ‹
          </button>
          <h2 className="text-2xl font-display text-gold font-semibold min-w-[11rem] text-center">
            {monthName(cursor.month)} {cursor.year}
          </h2>
          <button type="button" onClick={() => go(1)} className="btn-ghost px-3 py-1.5" aria-label="Next month">
            ›
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
            <span key={c} className="flex items-center gap-1.5 text-xs text-foreground/60">
              <Dot category={c} /> {CATEGORY_LABEL[c]}
            </span>
          ))}
          {chart && (
            <span className="flex items-center gap-1.5 text-xs text-foreground/60">
              <YouDot /> Your days · <span style={{ color: VERDICT.good.color }}>{VERDICT.good.mark}</span> good,{' '}
              <span style={{ color: VERDICT.poor.color }}>{VERDICT.poor.mark}</span> poor for you
            </span>
          )}
          <button type="button" onClick={goToday} className="btn-ghost px-3 py-1.5 text-sm">
            Today
          </button>
        </div>
      </div>

      <div>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mb-1.5">
          {WEEKDAYS.map((w) => (
            <div key={w} className="eyebrow text-foreground/40 text-center">
              <span className="sm:hidden">{w.slice(0, 1)}</span>
              <span className="hidden sm:inline">{w.slice(0, 3)}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {Array.from({ length: leading }, (_, i) => (
            <div key={`blank-${i}`} aria-hidden="true" />
          ))}
          {days.map((day, i) => (
            <DayCell
              key={day.date.getTime()}
              day={day}
              selected={sameDay(day.date, selectedDay.date)}
              isToday={sameDay(day.date, today)}
              onSelect={() => setSelected(day.date)}
              you={yours?.[i]}
            />
          ))}
        </div>
      </div>

      <DayDetail day={selectedDay} today={today} location={location} chart={chart} you={yours?.[selectedIndex]} />

      <div className="text-xs text-foreground/45 space-y-1.5 leading-relaxed">
        <p>
          Times are in your time zone ({Intl.DateTimeFormat().resolvedOptions().timeZone}); the moon&apos;s phase and
          sign are shown as at 9 pm. Computed with astronomy-engine.
        </p>
        <p>
          Sabbat names follow the Northern Hemisphere Wheel of the Year — south of the equator they are traditionally
          reversed. Solar eclipses are visible only along their path.
        </p>
        <p>
          The moon is void of course (v/c) from its last major aspect in a sign — a conjunction, sextile, square, trine
          or opposition to the Sun or a planet, Mercury through Pluto — until it enters the next sign. Tradition holds
          it a poor time to begin new workings; it suits rest, reflection and finishing what is already under way.
          Traditional astrologers count the seven classical planets only, so their void periods can start earlier.
        </p>
        <p>
          Greek holy days follow the Athenian lunar month, counted from the noumenia (the day after the new moon). The
          Athenian year begins at the first noumenia after the summer solstice, so the Panathenaia, the Eleusinian
          Mysteries and the Anthesteria move with the moon; the Babylonian Akitu begins at the first crescent after
          the spring equinox. Easter is reckoned by the Gregorian computus and Pascha by the Julian, and Lent,
          Pentecost and Maslenitsa hang on them. The Icelandic months begin on their weekdays. Roman festivals keep
          their dates in our calendar; Kupala Night keeps the old Julian date. Festivals of several days are listed
          on the day they begin.
        </p>
        <p>
          Hindu festivals follow the lunisolar Panchang: each is kept on the day its tithi (lunar day) is in force at
          its appointed time — Diwali in the evening twilight, Maha Shivaratri at midnight, Ganesh Chaturthi at
          midday — and the times shown are those windows. Lunar months run new moon to new moon (amanta), named by
          the sidereal sankranti with the Lahiri ayanamsa. Days are reckoned from sunrise{' '}
          {location
            ? 'at your location, as a local panchang does, so dates can differ by a day from those published for India.'
            : 'taken as 6 am until you share a location (under Planetary hours); dates can differ by a day from those published for India.'}{' '}
          Regional calendars (and the purnimanta months of North India) name some months differently.
        </p>
        {chart && (
          <p>
            Your days are read from the birth chart saved on the Sidereal tab. A day is good for you to begin when,
            at sunrise, the Moon’s nakshatra is a favourable tara counted from your birth star (Sampat, Kshema,
            Sadhana, Mitra or Parama Mitra) and its sign is strong by Chandra Bala (the 1st, 3rd, 6th, 7th, 10th or
            11th from your birth Moon); poor when the tara is Vipat, Pratyari or Naidhana, or the Moon is 8th from
            yours. Your birth-star days come each month; your Vedic birthday is the one in the solar month of your
            birth (if the Moon reaches your birth star twice that month, traditions differ on which to keep). The
            gochara marks each graha’s sign counted from your birth Moon as favourable or not, after the
            Phaladeepika, without the refinement of vedha (obstruction).
          </p>
        )}
        <p>
          The Panchang gives the five limbs of the day as they stand at sunrise: the weekday (vara) and its graha;
          the tithi; the Moon’s nakshatra, one of twenty-seven mansions of 13°20′ in the sidereal zodiac, each with
          its deity and its nature; the yoga, from the sum of the Sun’s and Moon’s longitudes; and the karana, half a
          tithi. Rahu Kalam, Yamaganda and Gulika are eighths of the daylight held unfit for beginning new work;
          Brahma muhurta before dawn and Abhijit at midday are held auspicious. Positions are sidereal, with the
          Lahiri ayanamsa — see the Sidereal tab.
        </p>
      </div>
    </div>
  );
}
