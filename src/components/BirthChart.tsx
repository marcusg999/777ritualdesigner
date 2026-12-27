'use client';

import Link from 'next/link';
import { useMemo, useState, useSyncExternalStore, type FormEvent } from 'react';
import {
  BHAVAS,
  antardashas,
  birthChart,
  chandraBala,
  dashaAt,
  houseFrom,
  isValidBirth,
  lordOfHouse,
  mahadashas,
  rashiOfHouse,
  taraOf,
  weakGrahas,
  type BirthChart as Chart,
  type BirthData,
  type ChartGraha,
} from '@/lib/birthchart';
import { getBirthSnapshot, getServerBirth, setBirth, subscribeBirth } from '@/lib/birth';
import { getLocationSnapshot, getServerLocation, subscribeLocation } from '@/lib/location';
import { NATURES, RASHIS, grahaInfo, nakshatraAt, rashiOf, siderealLongitude, type Graha, type Rashi } from '@/lib/jyotish';
import { sunriseOn } from '@/lib/panchang';
import { localDay, sunSign } from '@/lib/timing';
import intentsData from '@/data/intents.json';
import type { Intent } from '@/lib/types';

const intents = new Map((intentsData as Intent[]).map((i) => [i.id, i]));
const ritualHref = (query: string) => `/?q=${encodeURIComponent(query)}`;
const libraryHref = (entityId: string) => `/library/?entity=${encodeURIComponent(entityId)}`;
const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
const dm = (deg: number) => {
  const d = Math.floor(deg);
  return `${d}°${String(Math.floor((deg - d) * 60)).padStart(2, '0')}′`;
};
const fmtDate = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const SHORT: Record<Graha, string> = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };

/** Birthplaces to choose from; any other place can be given by its coordinates. */
const CITIES: Array<[string, number, number, string]> = [
  ['Delhi', 28.61, 77.21, 'Asia/Kolkata'],
  ['Mumbai', 19.08, 72.88, 'Asia/Kolkata'],
  ['Kolkata', 22.57, 88.36, 'Asia/Kolkata'],
  ['Chennai', 13.08, 80.27, 'Asia/Kolkata'],
  ['Bengaluru', 12.97, 77.59, 'Asia/Kolkata'],
  ['Hyderabad', 17.39, 78.49, 'Asia/Kolkata'],
  ['Varanasi', 25.32, 82.97, 'Asia/Kolkata'],
  ['Kathmandu', 27.72, 85.32, 'Asia/Kathmandu'],
  ['Colombo', 6.93, 79.86, 'Asia/Colombo'],
  ['Dhaka', 23.81, 90.41, 'Asia/Dhaka'],
  ['Karachi', 24.86, 67.0, 'Asia/Karachi'],
  ['Singapore', 1.35, 103.82, 'Asia/Singapore'],
  ['Bangkok', 13.76, 100.5, 'Asia/Bangkok'],
  ['Beijing', 39.9, 116.41, 'Asia/Shanghai'],
  ['Hong Kong', 22.32, 114.17, 'Asia/Hong_Kong'],
  ['Tokyo', 35.68, 139.69, 'Asia/Tokyo'],
  ['Manila', 14.6, 120.98, 'Asia/Manila'],
  ['Sydney', -33.87, 151.21, 'Australia/Sydney'],
  ['Dubai', 25.2, 55.27, 'Asia/Dubai'],
  ['Cairo', 30.04, 31.24, 'Africa/Cairo'],
  ['Lagos', 6.52, 3.38, 'Africa/Lagos'],
  ['Ibadan', 7.38, 3.94, 'Africa/Lagos'],
  ['Accra', 5.6, -0.19, 'Africa/Accra'],
  ['Nairobi', -1.29, 36.82, 'Africa/Nairobi'],
  ['Johannesburg', -26.2, 28.05, 'Africa/Johannesburg'],
  ['London', 51.51, -0.13, 'Europe/London'],
  ['Paris', 48.86, 2.35, 'Europe/Paris'],
  ['Berlin', 52.52, 13.4, 'Europe/Berlin'],
  ['Rome', 41.9, 12.5, 'Europe/Rome'],
  ['Madrid', 40.42, -3.7, 'Europe/Madrid'],
  ['Athens', 37.98, 23.73, 'Europe/Athens'],
  ['Moscow', 55.76, 37.62, 'Europe/Moscow'],
  ['New York', 40.71, -74.01, 'America/New_York'],
  ['Philadelphia', 39.95, -75.17, 'America/New_York'],
  ['Atlanta', 33.75, -84.39, 'America/New_York'],
  ['Miami', 25.76, -80.19, 'America/New_York'],
  ['Detroit', 42.33, -83.05, 'America/Detroit'],
  ['Chicago', 41.88, -87.63, 'America/Chicago'],
  ['Houston', 29.76, -95.37, 'America/Chicago'],
  ['New Orleans', 29.95, -90.07, 'America/Chicago'],
  ['Denver', 39.74, -104.99, 'America/Denver'],
  ['Los Angeles', 34.05, -118.24, 'America/Los_Angeles'],
  ['Oakland', 37.8, -122.27, 'America/Los_Angeles'],
  ['Sacramento', 38.58, -121.49, 'America/Los_Angeles'],
  ['Seattle', 47.61, -122.33, 'America/Los_Angeles'],
  ['Toronto', 43.65, -79.38, 'America/Toronto'],
  ['Mexico City', 19.43, -99.13, 'America/Mexico_City'],
  ['Havana', 23.11, -82.37, 'America/Havana'],
  ['Kingston', 17.97, -76.79, 'America/Jamaica'],
  ['Port-au-Prince', 18.59, -72.31, 'America/Port-au-Prince'],
  ['San Juan', 18.47, -66.11, 'America/Puerto_Rico'],
  ['Salvador da Bahia', -12.97, -38.5, 'America/Bahia'],
  ['Rio de Janeiro', -22.91, -43.17, 'America/Sao_Paulo'],
  ['Buenos Aires', -34.6, -58.38, 'America/Argentina/Buenos_Aires'],
];

const ZONES: string[] = (() => {
  try {
    return Intl.supportedValuesOf('timeZone');
  } catch {
    return [...new Set(CITIES.map((c) => c[3]))].sort();
  }
})();

// ─── The form ───────────────────────────────────────────────────────────────

function BirthForm({ initial, onDone }: { initial: BirthData | null; onDone: () => void }) {
  const here = useSyncExternalStore(subscribeLocation, getLocationSnapshot, getServerLocation);
  const [date, setDate] = useState(initial?.date ?? '');
  const [time, setTime] = useState(initial?.time ?? '');
  const [unknown, setUnknown] = useState(initial ? initial.time === null : false);
  const [place, setPlace] = useState(initial?.place ?? '');
  const [lat, setLat] = useState(initial ? String(initial.lat) : '');
  const [lon, setLon] = useState(initial ? String(initial.lon) : '');
  const [tz, setTz] = useState(initial?.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [error, setError] = useState('');

  const pickCity = (name: string) => {
    setPlace(name);
    const c = CITIES.find((x) => x[0] === name);
    if (c) {
      setLat(String(c[1]));
      setLon(String(c[2]));
      setTz(c[3]);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const b: BirthData = {
      date,
      time: unknown ? null : time,
      lat: Number(lat),
      lon: Number(lon),
      tz,
      ...(place.trim() ? { place: place.trim() } : {}),
    };
    if (!date || (!unknown && !time) || lat === '' || lon === '') {
      setError('Give the date, the time (or tick “time not known”) and the place.');
      return;
    }
    if (!isValidBirth(b)) {
      setError('The latitude must lie between −66° and 66° (the rising sign is ill-defined nearer the poles), the longitude between −180° and 180°.');
      return;
    }
    if (!setBirth(b)) setError('This browser won’t store it, so it will be forgotten when you leave.');
    onDone();
  };

  const field = 'w-full rounded-md px-3 py-2 text-sm bg-transparent border focus:outline-none focus:border-gold';
  const border = { borderColor: 'var(--card-border)' };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Date of birth</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} style={border} required />
        </label>
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Time of birth (local)</span>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className={field}
            style={border}
            disabled={unknown}
          />
          <span className="flex items-center gap-2 text-xs text-foreground/60 pt-1">
            <input type="checkbox" checked={unknown} onChange={(e) => setUnknown(e.target.checked)} />
            Time not known — read the chart from the Moon
          </span>
        </label>
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Place of birth</span>
          <input
            list="birth-cities"
            value={place}
            onChange={(e) => pickCity(e.target.value)}
            placeholder="Choose a city, or name it and give coordinates"
            className={field}
            style={border}
          />
          <datalist id="birth-cities">
            {CITIES.map((c) => (
              <option key={c[0]} value={c[0]} />
            ))}
          </datalist>
          {here && (
            <button
              type="button"
              className="text-xs text-gold hover:underline"
              onClick={() => {
                setLat(String(here.lat));
                setLon(String(here.lon));
                setTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
                setPlace('Where I am now');
              }}
            >
              Use my saved location
            </button>
          )}
        </label>
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Time zone of the birthplace</span>
          <select value={tz} onChange={(e) => setTz(e.target.value)} className={field} style={border}>
            {(ZONES.includes(tz) ? ZONES : [tz, ...ZONES]).map((z) => (
              <option key={z} value={z} className="bg-[var(--background)]">
                {z.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Latitude (north +)</span>
          <input inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} className={field} style={border} />
        </label>
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Longitude (east +)</span>
          <input inputMode="decimal" value={lon} onChange={(e) => setLon(e.target.value)} className={field} style={border} />
        </label>
      </div>
      {error && <p className="text-sm" style={{ color: 'var(--caution-title)' }}>{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-gold px-5 py-2 rounded-md text-sm">
          Cast the chart
        </button>
        {initial && (
          <button type="button" onClick={onDone} className="text-sm text-foreground/60 hover:text-foreground">
            Cancel
          </button>
        )}
      </div>
      <p className="text-xs text-foreground/45">
        Your birth data stays in this browser: it is never sent anywhere. The clock time is read in the birthplace’s
        time zone, with the daylight saving then in force.
      </p>
    </form>
  );
}

// ─── The diagrams ───────────────────────────────────────────────────────────

type Style = 'north' | 'south';

/** The grahas (and the lagna) in each sign of a chart. */
function bySign(chart: Chart, d9: boolean): Map<number, string[]> {
  const m = new Map<number, string[]>();
  const add = (r: Rashi, s: string) => m.set(r.index, [...(m.get(r.index) ?? []), s]);
  for (const g of chart.grahas) add(d9 ? g.navamsa : g.rashi, `${SHORT[g.graha]}${g.retrograde && g.graha !== 'Rahu' && g.graha !== 'Ketu' ? 'ᴿ' : ''}`);
  return m;
}

// The South Indian chart: the signs keep their places, Pisces at the top left, running clockwise.
const SOUTH: Array<[number, number]> = [
  [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0],
];

// The North Indian chart: the houses keep their places, the first at the top, running counter-clockwise.
const NORTH: Array<Array<[number, number]>> = [
  [[200, 0], [300, 100], [200, 200], [100, 100]],
  [[0, 0], [200, 0], [100, 100]],
  [[0, 0], [100, 100], [0, 200]],
  [[0, 200], [100, 100], [200, 200], [100, 300]],
  [[0, 200], [100, 300], [0, 400]],
  [[0, 400], [100, 300], [200, 400]],
  [[200, 400], [100, 300], [200, 200], [300, 300]],
  [[200, 400], [300, 300], [400, 400]],
  [[400, 400], [300, 300], [400, 200]],
  [[400, 200], [300, 300], [200, 200], [300, 100]],
  [[400, 200], [300, 100], [400, 0]],
  [[400, 0], [300, 100], [200, 0]],
];
const centroid = (pts: Array<[number, number]>) => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
];

function ChartDiagram({
  chart,
  style,
  d9,
  selected,
  onSelect,
}: {
  chart: Chart;
  style: Style;
  d9: boolean;
  selected: number;
  onSelect: (house: number) => void;
}) {
  const first = d9 ? (chart.lagna?.navamsa ?? chart.moon.navamsa) : chart.first;
  const occupants = bySign(chart, d9);
  const asc = chart.lagna ? 'Asc' : 'Mo';
  const stroke = 'var(--gold)';
  const cell = (house: number, children: React.ReactNode, key: string | number) => (
    <g
      key={key}
      role="button"
      tabIndex={0}
      aria-label={`${ordinal(house)} house, ${rashiOfHouse(first, house).name}`}
      aria-pressed={selected === house}
      onClick={() => onSelect(house)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(house);
        }
      }}
      className="cursor-pointer focus:outline-none"
    >
      {children}
    </g>
  );
  const names = (r: Rashi, x: number, y: number, size = 12) =>
    (occupants.get(r.index) ?? []).map((s, i, all) => (
      <text key={s} x={x} y={y + (i - (all.length - 1) / 2) * (size + 2)} textAnchor="middle" fontSize={size} fill="var(--foreground)">
        {s}
      </text>
    ));

  if (style === 'south') {
    return (
      <svg viewBox="0 0 400 400" className="w-full h-auto" role="group" aria-label="Birth chart, South Indian style">
        {SOUTH.map(([cx, cy], i) => {
          const r = RASHIS[i];
          const house = houseFrom(first, r);
          const x = cx * 100;
          const y = cy * 100;
          const sel = selected === house;
          return cell(
            house,
            <>
              <rect x={x} y={y} width={100} height={100} fill="var(--gold)" fillOpacity={sel ? 0.18 : house === 1 ? 0.08 : 0.02} stroke={stroke} strokeOpacity={0.5} />
              {house === 1 && <line x1={x} y1={y + 22} x2={x + 22} y2={y} stroke={stroke} strokeOpacity={0.8} />}
              <text x={x + 95} y={y + 13} textAnchor="end" fontSize={9} fill="var(--foreground)" opacity={0.5}>
                {r.name}
              </text>
              {house === 1 && (
                <text x={x + 6} y={y + 92} fontSize={9} fill="var(--gold)">
                  {asc}
                </text>
              )}
              {names(r, x + 50, y + 55)}
            </>,
            r.id
          );
        })}
        <text x={200} y={192} textAnchor="middle" fontSize={15} fill="var(--gold)" className="font-display">
          {d9 ? 'Navamsa' : 'Rasi'}
        </text>
        <text x={200} y={214} textAnchor="middle" fontSize={10} fill="var(--foreground)" opacity={0.55}>
          {d9 ? 'D9 · the ninth parts' : 'D1 · the birth chart'}
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="-2 -2 404 404" className="w-full h-auto" role="group" aria-label="Birth chart, North Indian style">
      {NORTH.map((pts, i) => {
        const house = i + 1;
        const r = rashiOfHouse(first, house);
        const [x, y] = centroid(pts);
        const sel = selected === house;
        // The sign's number sits by the house's innermost corner, as the chart is drawn by hand.
        const inner = pts.reduce((a, p) => (Math.hypot(p[0] - 200, p[1] - 200) < Math.hypot(a[0] - 200, a[1] - 200) ? p : a));
        const nx = x + (inner[0] - x) * 0.6;
        const ny = y + (inner[1] - y) * 0.6;
        return cell(
          house,
          <>
            <polygon
              points={pts.map((p) => p.join(',')).join(' ')}
              fill="var(--gold)"
              fillOpacity={sel ? 0.18 : house === 1 ? 0.08 : 0.02}
              stroke={stroke}
              strokeOpacity={0.5}
            />
            <text x={nx} y={ny + 3} textAnchor="middle" fontSize={9} fill="var(--gold)" opacity={0.8}>
              {r.index + 1}
            </text>
            {house === 1 && (
              <text x={200} y={30} textAnchor="middle" fontSize={9} fill="var(--gold)">
                {asc}
              </text>
            )}
            {names(r, x, y, [1, 4, 7, 10].includes(house) ? 12 : 10)}
          </>,
          house
        );
      })}
    </svg>
  );
}

// ─── The reading ────────────────────────────────────────────────────────────

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-2" style={{ borderTop: '1px solid var(--hairline)' }}>
      <p className="eyebrow text-foreground/45">{label}</p>
      <div className="text-sm text-foreground/85 mt-0.5">{children}</div>
    </div>
  );
}

const GrahaName = ({ g }: { g: Graha }) => (
  <Link href={libraryHref(grahaInfo(g).entityId)} className="text-gold hover:underline">
    {grahaInfo(g).sanskrit}
  </Link>
);

function HousePanel({ chart, n }: { chart: Chart; n: number }) {
  const bhava = BHAVAS[n - 1];
  const r = rashiOfHouse(chart.first, n);
  const lord = lordOfHouse(chart, n);
  const natal = chart.grahas.find((g) => g.graha === lord)!;
  const here = chart.grahas.filter((g) => g.house === n);
  const works = bhava.intents.map((id) => intents.get(id)).filter((i): i is Intent => !!i);
  return (
    <div className="space-y-3">
      <p className="text-foreground/80 leading-relaxed">
        <span className="text-gold font-display text-lg">
          {ordinal(n)} house · {bhava.sanskrit}
        </span>{' '}
        — {bhava.governs}.
      </p>
      <p className="text-sm text-foreground/75 leading-relaxed">
        In your chart it is{' '}
        <Link href={`/sidereal/?rashi=${r.id}`} className="text-gold hover:underline">
          {r.name}
        </Link>
        , ruled by <GrahaName g={lord} />, who stands in your {ordinal(natal.house)} house, in {natal.rashi.name}
        {natal.dignity ? ` — ${natal.dignity}` : ''}.{' '}
        {here.length > 0 ? (
          <>
            Here at birth:{' '}
            {here.map((g, i) => (
              <span key={g.graha}>
                {i > 0 && ', '}
                <GrahaName g={g.graha} />
              </span>
            ))}
            .
          </>
        ) : (
          'No graha stood here at birth.'
        )}{' '}
        A working for these matters goes best with its lord honoured: {grahaInfo(lord).sanskrit}’s day, gem and mantra
        are in the Library.
      </p>
      {works.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {works.map((i) => (
            <Link key={i.id} href={ritualHref(i.label)} className="tag hover:text-gold">
              {i.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Reading({ chart, birth }: { chart: Chart; birth: BirthData }) {
  const [style, setStyle] = useState<Style>('north');
  const [d9, setD9] = useState(false);
  const [house, setHouse] = useState(1);
  const [now] = useState(() => new Date());
  const here = useSyncExternalStore(subscribeLocation, getLocationSnapshot, getServerLocation);

  const moon = chart.moon;
  const sun = chart.grahas.find((g) => g.graha === 'Sun')!;
  const dasha = useMemo(() => dashaAt(moon.lon, chart.moment, now), [moon.lon, chart.moment, now]);
  const periods = useMemo(() => mahadashas(moon.lon, chart.moment), [moon.lon, chart.moment]);
  const weak = weakGrahas(chart);
  // The days ahead, by the Moon's nakshatra at sunrise counted from the birth nakshatra.
  const days = useMemo(() => {
    const start = localDay(now);
    return Array.from({ length: 10 }, (_, i) => {
      const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const at = sunriseOn(day, here);
      const n = nakshatraAt(at);
      return {
        day,
        n,
        tara: taraOf(moon.nakshatra.index, n.index),
        bala: chandraBala(moon.rashi.index, rashiOf(siderealLongitude('Moon', at)).index),
      };
    });
  }, [now, here, moon.nakshatra.index, moon.rashi.index]);
  const today = days[0];

  const toggle = (on: boolean, label: string, go: () => void) => (
    <button
      type="button"
      aria-pressed={on}
      onClick={go}
      className={`px-3 py-1 rounded-md text-xs eyebrow transition-colors ${on ? 'text-gold' : 'text-foreground/50 hover:text-foreground'}`}
      style={on ? { background: 'color-mix(in srgb, var(--gold) 12%, transparent)' } : undefined}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] gap-6">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            <div className="flex gap-1" role="group" aria-label="Chart style">
              {toggle(style === 'north', 'North', () => setStyle('north'))}
              {toggle(style === 'south', 'South', () => setStyle('south'))}
            </div>
            <div className="flex gap-1" role="group" aria-label="Chart">
              {toggle(!d9, 'Rasi', () => setD9(false))}
              {toggle(d9, 'Navamsa', () => setD9(true))}
            </div>
          </div>
          <ChartDiagram chart={chart} style={style} d9={d9} selected={house} onSelect={setHouse} />
          <p className="text-xs text-foreground/45 text-center">
            Choose a house · Su Sun, Mo Moon, Ma Mars, Me Mercury, Ju Jupiter, Ve Venus, Sa Saturn, Ra Rahu, Ke Ketu · ᴿ
            retrograde
          </p>
        </div>
        <div className="space-y-4 min-w-0">
          <div className="grid sm:grid-cols-2 gap-x-6">
            <Fact label="Lagna · the rising sign">
              {chart.lagna ? (
                <>
                  <Link href={`/sidereal/?rashi=${chart.lagna.rashi.id}`} className="text-gold hover:underline">
                    {chart.lagna.rashi.name}
                  </Link>{' '}
                  {dm(chart.lagna.degree)} · {chart.lagna.nakshatra.name} pada {chart.lagna.pada} · lord{' '}
                  <GrahaName g={chart.lagna.rashi.lord} />
                </>
              ) : (
                <span className="text-foreground/60">Unknown without a birth time — houses are counted from the Moon.</span>
              )}
            </Fact>
            <Fact label="Janma rashi · the Moon’s sign">
              <Link href={`/sidereal/?rashi=${moon.rashi.id}`} className="text-gold hover:underline">
                {moon.rashi.name}
              </Link>{' '}
              {dm(moon.degree)} · lord <GrahaName g={moon.rashi.lord} />
            </Fact>
            <Fact label="Janma nakshatra · your birth star">
              <Link href={`/sidereal/?nakshatra=${moon.nakshatra.id}`} className="text-gold hover:underline">
                {moon.nakshatra.name}
              </Link>{' '}
              pada {moon.pada} · {moon.nakshatra.deity.split(',')[0]} · {NATURES[moon.nakshatra.nature].name.toLowerCase()}
              {chart.moonUncertain && (
                <span className="block text-xs" style={{ color: 'var(--caution-title)' }}>
                  The Moon changed nakshatra on this day: without the birth time this may be the one before or after.
                </span>
              )}
            </Fact>
            <Fact label="The Sun, two ways">
              <Link href={`/sidereal/?rashi=${sun.rashi.id}`} className="text-gold hover:underline">
                {sun.rashi.name}
              </Link>{' '}
              among the stars; {sunSign(chart.moment)} in Western (tropical) astrology
            </Fact>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left eyebrow text-foreground/45">
                  <th className="py-1 pr-3 font-normal">Graha</th>
                  <th className="py-1 pr-3 font-normal">Sign</th>
                  <th className="py-1 pr-3 font-normal">House</th>
                  <th className="py-1 pr-3 font-normal">Nakshatra</th>
                  <th className="py-1 font-normal">Navamsa</th>
                </tr>
              </thead>
              <tbody>
                {chart.grahas.map((g: ChartGraha) => (
                  <tr key={g.graha} style={{ borderTop: '1px solid var(--hairline)' }}>
                    <td className="py-1 pr-3 whitespace-nowrap">
                      <span className="text-gold mr-1.5">{grahaInfo(g.graha).glyph}</span>
                      <GrahaName g={g.graha} />
                    </td>
                    <td className="py-1 pr-3 whitespace-nowrap text-foreground/80">
                      {g.rashi.name} {dm(g.degree)}
                      {g.retrograde && g.graha !== 'Rahu' && g.graha !== 'Ketu' ? ' ℞' : ''}
                      {g.dignity && <span className="text-foreground/50"> · {g.dignity}</span>}
                    </td>
                    <td className="py-1 pr-3 text-foreground/80">{g.house}</td>
                    <td className="py-1 pr-3 whitespace-nowrap text-foreground/80">
                      {g.nakshatra.name} {g.pada}
                    </td>
                    <td className="py-1 text-foreground/80">{g.navamsa.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="space-y-3 min-w-0">
          <h3 className="section-label">The houses · what you would work on</h3>
          <div className="flex flex-wrap gap-1.5">
            {BHAVAS.map((b) => (
              <button
                key={b.n}
                type="button"
                aria-pressed={house === b.n}
                onClick={() => setHouse(b.n)}
                className={`tag ${house === b.n ? 'text-gold' : 'hover:text-gold'}`}
              >
                {b.n} · {b.sanskrit}
              </button>
            ))}
          </div>
          <HousePanel chart={chart} n={house} />
        </section>

        <section className="space-y-3">
          <h3 className="section-label">Vimshottari dasha · the periods of your life</h3>
          {dasha && (
            <p className="text-sm text-foreground/80 leading-relaxed">
              You are in the great period of <GrahaName g={dasha.maha.lord} /> ({fmtDate(dasha.maha.start)} –{' '}
              {fmtDate(dasha.maha.end)}), in its sub-period of <GrahaName g={dasha.antar.lord} /> until{' '}
              {fmtDate(dasha.antar.end)}. The tradition advises honouring the lords of the running periods: a working
              with{' '}
              <Link href={ritualHref(grahaInfo(dasha.maha.lord).sanskrit)} className="text-gold hover:underline">
                {grahaInfo(dasha.maha.lord).sanskrit}
              </Link>
              {dasha.antar.lord !== dasha.maha.lord && (
                <>
                  {' '}
                  or{' '}
                  <Link href={ritualHref(grahaInfo(dasha.antar.lord).sanskrit)} className="text-gold hover:underline">
                    {grahaInfo(dasha.antar.lord).sanskrit}
                  </Link>
                </>
              )}{' '}
              moves with the current of these years.
            </p>
          )}
          <ol className="text-sm space-y-0.5">
            {periods.map((p) => {
              const on = dasha?.maha.lord === p.lord && dasha.maha.start.getTime() === p.start.getTime();
              return (
                <li key={p.lord} className={`flex gap-3 ${on ? 'text-gold' : 'text-foreground/70'}`}>
                  <span className="w-24">{grahaInfo(p.lord).sanskrit}</span>
                  <span>
                    {p.start.getFullYear()} – {p.end.getFullYear()}
                  </span>
                  {on && <span className="eyebrow">now</span>}
                </li>
              );
            })}
          </ol>
          {dasha && (
            <details className="text-sm text-foreground/70">
              <summary className="cursor-pointer text-foreground/60">Sub-periods of {grahaInfo(dasha.maha.lord).sanskrit}</summary>
              <ol className="mt-1 space-y-0.5">
                {antardashas(dasha.maha).map((p) => (
                  <li key={p.lord} className={dasha.antar.lord === p.lord ? 'text-gold' : ''}>
                    {grahaInfo(p.lord).sanskrit} · {fmtDate(p.start)} – {fmtDate(p.end)}
                  </li>
                ))}
              </ol>
            </details>
          )}
        </section>
      </div>

      <section className="space-y-3">
        <h3 className="section-label">Your days · Tara Bala and Chandra Bala</h3>
        <p className="text-sm text-foreground/75 leading-relaxed">
          Today the Moon is in {today.n.name}, your <span className="text-gold">{today.tara.name}</span> tara —{' '}
          {today.tara.meaning} — and in your {ordinal(today.bala.house)} sign from your birth Moon
          {today.bala.good ? ', where she is strong for you' : ', where she is weak for you'}. Begin personal work on a day
          strong in both; the Generator now weighs your tara in every date it suggests.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {days.map((d) => (
            <div
              key={d.day.getTime()}
              className="rounded-md px-2.5 py-2 text-xs"
              style={{
                border: '1px solid var(--card-border)',
                background:
                  d.tara.good && d.bala.good
                    ? 'color-mix(in srgb, var(--gold) 12%, transparent)'
                    : d.tara.good === false
                      ? 'color-mix(in srgb, var(--caution-title) 8%, transparent)'
                      : undefined,
              }}
            >
              <p className="text-foreground/85">{d.day.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
              <p className="text-foreground/60">{d.n.name}</p>
              <p className={d.tara.good ? 'text-gold' : d.tara.good === false ? '' : 'text-foreground/70'} style={d.tara.good === false ? { color: 'var(--caution-title)' } : undefined}>
                {d.tara.name}
                {d.bala.good ? ' · Moon strong' : ''}
              </p>
            </div>
          ))}
        </div>
        <p className="text-xs text-foreground/45">
          Read at sunrise {here ? 'at your saved location' : '(6 am until you share a location)'}. Gold: a favourable tara
          and a strong Moon together.
        </p>
      </section>

      {weak.length > 0 && (
        <section className="space-y-2">
          <h3 className="section-label">Grahas to strengthen</h3>
          <p className="text-sm text-foreground/75 leading-relaxed">
            {weak.map((g, i) => (
              <span key={g.graha}>
                {i > 0 && ' '}
                <GrahaName g={g.graha} /> was debilitated in {g.rashi.name}, your {ordinal(g.house)} house ({BHAVAS[g.house - 1].governs.split(',')[0]}).
              </span>
            ))}{' '}
            The remedial tradition propitiates such a graha on its weekday — its mantra, grain, cloth and lamp — rather
            than wearing its gem, which is held to strengthen whatever the graha does, for good or ill.
          </p>
        </section>
      )}

      <p className="text-xs text-foreground/45">
        {birth.place ? `${birth.place} · ` : ''}
        {birth.lat.toFixed(2)}°, {birth.lon.toFixed(2)}° · {birth.date}
        {birth.time ? ` ${birth.time}` : ', time unknown'} ({birth.tz.replace(/_/g, ' ')})
      </p>
    </div>
  );
}

// ─── The section ────────────────────────────────────────────────────────────

export default function BirthChart() {
  const birth = useSyncExternalStore(subscribeBirth, getBirthSnapshot, getServerBirth);
  const [editing, setEditing] = useState(false);
  const chart = useMemo(() => (birth ? birthChart(birth) : null), [birth]);

  return (
    <section id="birth-chart" className="card p-5 sm:p-8 space-y-6 scroll-mt-20">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="eyebrow text-gold/70">Janma kundali</p>
          <h2 className="display-title text-3xl mt-1">
            <span className="gilt">Your birth chart</span>
          </h2>
          <p className="text-foreground/60 mt-2 max-w-2xl">
            The sky of the moment you were born, in the sidereal zodiac: your rising sign, your birth star, the houses
            that govern each part of life and the periods you are passing through — so that each working can be timed
            to you, and aimed at the graha that rules what you seek.
          </p>
        </div>
        {birth && !editing && (
          <div className="flex gap-3 text-sm">
            <button type="button" className="text-gold hover:underline" onClick={() => setEditing(true)}>
              Change
            </button>
            <button type="button" className="text-foreground/55 hover:text-foreground" onClick={() => setBirth(null)}>
              Forget
            </button>
          </div>
        )}
      </header>
      {!birth || editing ? (
        <BirthForm initial={birth} onDone={() => setEditing(false)} />
      ) : (
        chart && <Reading chart={chart} birth={birth} />
      )}
    </section>
  );
}
