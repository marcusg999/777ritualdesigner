'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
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
  TARAS,
  taraOf,
  weakGrahas,
  type BirthChart as Chart,
  type BirthData,
  type ChartGraha,
} from '@/lib/birthchart';
import { getBirthSnapshot, getServerBirth, setBirth, subscribeBirth } from '@/lib/birth';
import { natureOf } from '@/lib/nature';
import { chartLink, chartQuery, readSharedChart, type SharedChart } from '@/lib/share';
import { getLocationSnapshot, getServerLocation, subscribeLocation } from '@/lib/location';
import { NAKSHATRAS, NATURES, RASHIS, grahaInfo, nakshatraAt, rashiOf, siderealLongitude, type Graha, type Rashi } from '@/lib/jyotish';
import { ayanamsa, sunriseOn } from '@/lib/panchang';
import { localDay, sunSign } from '@/lib/timing';
import {
  COMMON_ZONES,
  PLACES,
  findPlace,
  geocode,
  coordinateProblem,
  dateProblem,
  parseAngle,
  parseCoordinates,
  placeLabel,
  searchPlaces,
  zoneLabel,
  type Place,
} from '@/lib/places';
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

const ZONES: string[] = (() => {
  try {
    return Intl.supportedValuesOf('timeZone');
  } catch {
    return [...new Set(PLACES.map((p) => p.tz))].sort();
  }
})();
const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const round = (n: number, places = 2) => Math.round(n * 10 ** places) / 10 ** places;

type Lookup = { state: 'idle' } | { state: 'loading' } | { state: 'done'; places: Place[] } | { state: 'error' };

function BirthForm({ initial, onDone }: { initial: BirthData | null; onDone: () => void }) {
  const here = useSyncExternalStore(subscribeLocation, getLocationSnapshot, getServerLocation);
  const [date, setDate] = useState(initial?.date ?? '');
  const [time, setTime] = useState(initial?.time ?? '');
  const [unknown, setUnknown] = useState(initial ? initial.time === null : false);
  const [place, setPlace] = useState(initial?.place ?? '');
  // The place last chosen from a list; while the box still shows it, no suggestions are offered.
  const [chosen, setChosen] = useState<string | null>(initial?.place ?? null);
  // The place itself, while the box still names it: its coordinates stand behind the boxes below.
  const [picked, setPicked] = useState<Place | null>(() => (initial?.place ? (findPlace(initial.place) ?? null) : null));
  const [lat, setLat] = useState(initial ? String(initial.lat) : '');
  const [lon, setLon] = useState(initial ? String(initial.lon) : '');
  const [tz, setTz] = useState(initial?.tz ?? deviceZone());
  const [error, setError] = useState('');
  const [lookup, setLookup] = useState<Lookup>({ state: 'idle' });
  const [locating, setLocating] = useState('');

  const typing = place.trim().length >= 2 && chosen !== place;
  const suggestions = useMemo(() => (typing ? searchPlaces(place, 6) : []), [typing, place]);

  const choose = (p: Place) => {
    const label = placeLabel(p);
    setPlace(label);
    setChosen(label);
    setPicked(p);
    setLat(String(p.lat));
    setLon(String(p.lon));
    setTz(p.tz);
    setLookup({ state: 'idle' });
    setError('');
  };

  const onPlace = (v: string) => {
    setPlace(v);
    setPicked(null);
    setLookup({ state: 'idle' });
    const exact = findPlace(v);
    if (exact) choose(exact);
  };

  const searchWorld = async () => {
    setLookup({ state: 'loading' });
    try {
      setLookup({ state: 'done', places: await geocode(place) });
    } catch {
      setLookup({ state: 'error' });
    }
  };

  const useDevice = () => {
    if (!('geolocation' in navigator)) {
      setLocating('This browser cannot share its location.');
      return;
    }
    setLocating('Finding where this device is…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(String(round(pos.coords.latitude)));
        setLon(String(round(pos.coords.longitude)));
        setTz(deviceZone());
        setPlace('Where I am now');
        setChosen('Where I am now');
        setPicked(null);
        setLocating('');
      },
      () => setLocating('The location was not shared. Search for the place instead, or enter its coordinates.'),
      { timeout: 15000, maximumAge: 600000 }
    );
  };

  // A pasted pair ("39.10, -94.58" or "39°05′59″N 94°34′42″W") fills both boxes.
  const onCoordinate = (set: (v: string) => void, v: string) => {
    const pair = parseCoordinates(v);
    if (pair) {
      setLat(String(round(pair.lat, 4)));
      setLon(String(round(pair.lon, 4)));
    } else set(v);
  };

  const usePicked = () => {
    if (!picked) return;
    setLat(String(picked.lat));
    setLon(String(picked.lon));
    setError('');
  };

  const dateWrong = dateProblem(date);
  const latProblem = coordinateProblem('lat', lat);
  const lonProblem = coordinateProblem('lon', lon);
  // Typed coordinates more than half a degree (~50 km) from the chosen place: worth a word, in case of a slip.
  const drift = (() => {
    if (!picked || latProblem || lonProblem) return false;
    const la = parseAngle(lat);
    const lo = parseAngle(lon);
    return la !== undefined && lo !== undefined && (Math.abs(la - picked.lat) > 0.5 || Math.abs(lo - picked.lon) > 0.5);
  })();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    let la = parseAngle(lat);
    let lo = parseAngle(lon);
    if (!date || (!unknown && !time)) {
      setError('Give the date and the time of birth, or tick “time not known”.');
      return;
    }
    if (dateWrong) {
      setError(dateWrong);
      return;
    }
    // A chosen place answers for coordinates that are missing or impossible.
    if (picked && (la === undefined || lo === undefined || latProblem || lonProblem) && Math.abs(picked.lat) <= 66) {
      la = picked.lat;
      lo = picked.lon;
      setLat(String(la));
      setLon(String(lo));
    } else if (la === undefined || lo === undefined) {
      setError(
        latProblem ?? lonProblem ?? 'Choose the birthplace from the list, search for it, or enter its latitude and longitude.'
      );
      return;
    }
    const b: BirthData = { date, time: unknown ? null : time, lat: la, lon: lo, tz, ...(place.trim() ? { place: place.trim() } : {}) };
    if (!isValidBirth(b)) {
      setError(
        coordinateProblem('lat', String(la)) ??
          coordinateProblem('lon', String(lo)) ??
          'Check the date and time of birth: one of them isn’t a real day or hour.'
      );
      return;
    }
    if (!setBirth(b)) setError('This browser won’t store it, so it will be forgotten when you leave.');
    onDone();
  };

  const field = 'w-full rounded-md px-3 py-2 text-sm bg-transparent border focus:outline-none focus:border-gold';
  const border = { borderColor: 'var(--card-border)' };
  const option = (p: Place, i: number) => (
    <li key={`${placeLabel(p)}-${i}`}>
      <button
        type="button"
        onClick={() => choose(p)}
        className="w-full text-left px-3 py-1.5 text-sm hover:bg-[color-mix(in_srgb,var(--gold)_10%,transparent)]"
      >
        <span className="text-foreground/90">{p.name}</span>
        <span className="text-foreground/50">, {p.region}</span>
        <span className="block text-xs text-foreground/40">
          {p.lat.toFixed(2)}°, {p.lon.toFixed(2)}° · {zoneLabel(p.tz).split(' — ')[0]}
        </span>
      </button>
    </li>
  );

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Date of birth</span>
          <input
            type="date"
            value={date}
            min="1800-01-01"
            max="2100-12-31"
            onChange={(e) => {
              setDate(e.target.value);
              setError('');
            }}
            className={field}
            style={dateWrong ? { borderColor: 'var(--caution-border)' } : border}
            aria-invalid={!!dateWrong}
            required
          />
          {dateWrong && <span className="block text-xs pt-1" style={{ color: 'var(--caution-title)' }}>{dateWrong}</span>}
        </label>
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Time of birth (clock time where you were born)</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} style={border} disabled={unknown} />
          <span className="flex items-center gap-2 text-xs text-foreground/60 pt-1">
            <input type="checkbox" checked={unknown} onChange={(e) => setUnknown(e.target.checked)} />
            Time not known — read the chart from the Moon
          </span>
        </label>
      </div>

      <div className="space-y-2">
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Place of birth</span>
          <input
            value={place}
            onChange={(e) => onPlace(e.target.value)}
            placeholder="Start typing a city — e.g. Kansas City, Missouri"
            className={field}
            style={border}
            autoComplete="off"
            role="combobox"
            aria-expanded={suggestions.length > 0}
            aria-controls="birthplace-options"
          />
        </label>
        {typing && (
          <div className="rounded-md overflow-hidden" style={{ border: '1px solid var(--card-border)' }}>
            {suggestions.length > 0 && (
              <ul id="birthplace-options" className="list-none max-h-72 overflow-y-auto">
                {suggestions.map(option)}
              </ul>
            )}
            <div className="px-3 py-2 text-xs text-foreground/60" style={suggestions.length ? { borderTop: '1px solid var(--hairline)' } : undefined}>
              {suggestions.length === 0 ? 'Not in the list here. ' : 'Not the right place? '}
              <button type="button" onClick={searchWorld} className="text-gold hover:underline" disabled={lookup.state === 'loading'}>
                {lookup.state === 'loading' ? 'Searching…' : `Search the world for “${place.split(',')[0].trim()}”`}
              </button>{' '}
              <span className="text-foreground/40">(sends only the name to the free Open-Meteo place search)</span>
            </div>
            {lookup.state === 'done' &&
              (lookup.places.length > 0 ? (
                <ul className="list-none max-h-72 overflow-y-auto" style={{ borderTop: '1px solid var(--hairline)' }}>
                  {lookup.places.map(option)}
                </ul>
              ) : (
                <p className="px-3 py-2 text-xs text-foreground/60" style={{ borderTop: '1px solid var(--hairline)' }}>
                  No place of that name was found. Try the nearest town, or enter the coordinates below.
                </p>
              ))}
            {lookup.state === 'error' && (
              <p className="px-3 py-2 text-xs" style={{ color: 'var(--caution-title)', borderTop: '1px solid var(--hairline)' }}>
                The place search could not be reached. Choose from the list, use this device’s location, or enter the
                coordinates below.
              </p>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <button type="button" className="text-gold hover:underline" onClick={useDevice}>
            Born where you are now? Use this device’s location
          </button>
          {here && (
            <button
              type="button"
              className="text-gold hover:underline"
              onClick={() => {
                setLat(String(here.lat));
                setLon(String(here.lon));
                setTz(deviceZone());
                setPlace('My saved location');
                setChosen('My saved location');
                setPicked(null);
              }}
            >
              Use my saved location
            </button>
          )}
        </div>
        {locating && <p className="text-xs text-foreground/60">{locating}</p>}
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Latitude (north +, south −)</span>
          <input
            inputMode="decimal"
            value={lat}
            onChange={(e) => onCoordinate(setLat, e.target.value)}
            placeholder="39.10"
            className={field}
            style={latProblem ? { borderColor: 'var(--caution-border)' } : border}
            aria-invalid={!!latProblem}
          />
          {latProblem && <span className="block text-xs pt-1" style={{ color: 'var(--caution-title)' }}>{latProblem}</span>}
        </label>
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Longitude (east +, west −)</span>
          <input
            inputMode="decimal"
            value={lon}
            onChange={(e) => onCoordinate(setLon, e.target.value)}
            placeholder="-94.58"
            className={field}
            style={lonProblem ? { borderColor: 'var(--caution-border)' } : border}
            aria-invalid={!!lonProblem}
          />
          {lonProblem && <span className="block text-xs pt-1" style={{ color: 'var(--caution-title)' }}>{lonProblem}</span>}
        </label>
        <label className="space-y-1 block">
          <span className="eyebrow text-foreground/50">Time zone of the birthplace</span>
          <select value={tz} onChange={(e) => setTz(e.target.value)} className={field} style={border}>
            <optgroup label="Common time zones">
              {COMMON_ZONES.map(([z, label]) => (
                <option key={z} value={z} className="bg-[var(--background)]">
                  {label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Every time zone, by region and city">
              {(ZONES.includes(tz) ? ZONES : [tz, ...ZONES]).map((z) => (
                <option key={z} value={z} className="bg-[var(--background)]">
                  {z.replace(/_/g, ' ')}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      </div>
      {picked && (latProblem || lonProblem || drift) && (
        <p className="text-xs text-foreground/70">
          {latProblem || lonProblem
            ? `${picked.name}’s own coordinates will be used: ${picked.lat}, ${picked.lon}. `
            : `These coordinates are some way from ${picked.name} (${picked.lat}, ${picked.lon}) — fine if you were born nearby, not in the city itself. `}
          <button type="button" className="text-gold hover:underline" onClick={usePicked}>
            Use {picked.name}’s coordinates
          </button>
        </p>
      )}
      <p className="text-xs text-foreground/50 leading-relaxed">
        Choosing a place fills in its coordinates and time zone. Don’t know them? Search for the place above, or find it
        on Wikipedia — its coordinates are at the top right of the article — and paste them into either box, in any
        form (39°05′59″N 94°34′42″W, or 39.0997, -94.5786). The time zone is the region’s: Kansas City is US Central
        (America/Chicago); the daylight saving then in force is applied by itself.
      </p>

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
        Your birth data stays in this browser and is never sent anywhere; searching the world sends only the place
        name you typed.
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

/** The personality the chart shows: rising sign, Moon sign, birth star, the balance of elements, the first house. */
function NatureText({ chart, print = false }: { chart: Chart; print?: boolean }) {
  const n = useMemo(() => natureOf(chart), [chart]);
  const label = (t: string) => (print ? <strong>{t}. </strong> : <span className="text-gold">{t}. </span>);
  const name = (g: Graha) => grahaInfo(g).sanskrit;
  const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
  return (
    <>
      {n.lagna && (
        <p>
          {label(`Rising sign · ${n.lagna.rashi.name} (${n.lagna.rashi.western})`)}
          The body, the manner and how you meet the world: {n.lagna.gifts}. Its shadow: {n.lagna.shadow}.
        </p>
      )}
      <p>
        {label(`Moon sign · ${n.moon.rashi.name} (${n.moon.rashi.western})`)}
        The heart and mind, the inner life that Jyotish weighs above all: {n.moon.gifts}. Its shadow: {n.moon.shadow}.
      </p>
      <p>
        {label(`Birth star · ${n.star.name}`)}
        {n.star.nature[0].toUpperCase() + n.star.nature.slice(1)}. Its temperament is {n.star.gana.name}: {n.star.gana.meaning}.
      </p>
      <p>
        {label('The balance')}
        Most of your grahas{chart.lagna ? ' and your rising sign' : ''} stand in {list(n.element)}, and in {list(n.modality)}.
      </p>
      {n.firstHouse.length > 0 && (
        <p>
          {label('In your first house')}
          {n.firstHouse.map((f) => `${name(f.graha)} adds ${f.adds}`).join('; ')}.
        </p>
      )}
      {n.ruler && (
        <p>
          {label(`Your chart’s ruler · ${name(n.ruler.graha)}`)}
          The lord of your rising sign stands in your {ordinal(n.ruler.house)} house, so your life’s energy turns toward{' '}
          {n.ruler.toward}.
        </p>
      )}
    </>
  );
}

function Reading({
  chart,
  birth,
  style,
  setStyle,
}: {
  chart: Chart;
  birth: BirthData;
  style: Style;
  setStyle: (s: Style) => void;
}) {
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
                  ({chart.lagna.rashi.western}) {dm(chart.lagna.degree)} · {chart.lagna.nakshatra.name} pada {chart.lagna.pada} · lord{' '}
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
              ({moon.rashi.western}) {dm(moon.degree)} · lord <GrahaName g={moon.rashi.lord} />
            </Fact>
            <Fact label="Janma nakshatra · your birth star">
              <Link href={`/sidereal/?nakshatra=${moon.nakshatra.id}`} className="text-gold hover:underline">
                {moon.nakshatra.name}
              </Link>{' '}
              pada {moon.pada} — “{moon.nakshatra.meaning}” · deity {moon.nakshatra.deity} · lord{' '}
              <GrahaName g={moon.nakshatra.lord} /> · {NATURES[moon.nakshatra.nature].name.toLowerCase()}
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
              ({sun.rashi.western}) among the stars; {sunSign(chart.moment)} in Western (tropical) astrology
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
                      <GrahaName g={g.graha} /> <span className="text-foreground/45">({g.graha})</span>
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

      <section className="space-y-2">
        <h3 className="section-label">Your nature · the personality in the chart</h3>
        <div className="space-y-2 text-sm text-foreground/80 leading-relaxed max-w-4xl">
          <NatureText chart={chart} />
        </div>
        <p className="text-xs text-foreground/45">
          The traditional portraits, after Varahamihira and later texts, in plain words: tendencies with their gifts and
          shadows, which the whole chart and a life can temper — not verdicts.
        </p>
      </section>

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
                    {fmtDate(p.start)} – {fmtDate(p.end)}
                  </span>
                  {on && <span className="eyebrow">now</span>}
                </li>
              );
            })}
          </ol>
          {dasha && (
            <details open className="text-sm text-foreground/70">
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

      <section className="space-y-2">
        <h3 className="section-label">The twelve houses</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left eyebrow text-foreground/45">
                <th className="py-1 pr-3 font-normal">House</th>
                <th className="py-1 pr-3 font-normal">Sign</th>
                <th className="py-1 pr-3 font-normal">Lord · where it stands</th>
                <th className="py-1 pr-3 font-normal">At birth</th>
                <th className="py-1 font-normal">Governs</th>
              </tr>
            </thead>
            <tbody>
              {BHAVAS.map((b) => {
                const lord = lordOfHouse(chart, b.n);
                const at = chart.grahas.find((g) => g.graha === lord)!;
                const within = chart.grahas.filter((g) => g.house === b.n);
                return (
                  <tr key={b.n} style={{ borderTop: '1px solid var(--hairline)' }} className="align-top">
                    <td className="py-1 pr-3 whitespace-nowrap">
                      <button type="button" className="hover:text-gold" onClick={() => setHouse(b.n)}>
                        {b.n} · {b.sanskrit}
                      </button>
                    </td>
                    <td className="py-1 pr-3 text-foreground/80">{rashiOfHouse(chart.first, b.n).name}</td>
                    <td className="py-1 pr-3 whitespace-nowrap text-foreground/80">
                      <GrahaName g={lord} /> · {ordinal(at.house)}
                      {at.dignity ? `, ${at.dignity}` : ''}
                    </td>
                    <td className="py-1 pr-3 text-foreground/80">
                      {within.map((g, i) => (
                        <span key={g.graha}>
                          {i > 0 && ', '}
                          <GrahaName g={g.graha} />
                        </span>
                      ))}
                    </td>
                    <td className="py-1 text-foreground/60 min-w-[14rem]">{b.governs}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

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
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left eyebrow text-foreground/45">
                <th className="py-1 pr-3 font-normal">Your taras</th>
                <th className="py-1 pr-3 font-normal">Meaning</th>
                <th className="py-1 font-normal">The Moon in</th>
              </tr>
            </thead>
            <tbody>
              {TARAS.map((t) => (
                <tr key={t.n} style={{ borderTop: '1px solid var(--hairline)' }} className="align-top">
                  <td
                    className="py-1 pr-3 whitespace-nowrap"
                    style={{ color: t.good ? 'var(--gold)' : t.good === false ? 'var(--caution-title)' : undefined }}
                  >
                    {t.n}. {t.name} {t.good ? '✓' : t.good === false ? '✗' : '·'}
                  </td>
                  <td className="py-1 pr-3 text-foreground/60">{t.meaning}</td>
                  <td className="py-1 text-foreground/80">
                    {NAKSHATRAS.filter((n) => taraOf(moon.nakshatra.index, n.index).n === t.n).map((n, i) => (
                      <span key={n.id}>
                        {i > 0 && ', '}
                        <Link href={`/sidereal/?nakshatra=${n.id}`} className="hover:text-gold">
                          {n.name}
                        </Link>
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-foreground/75 leading-relaxed">
          Begin a working when the Moon is in a ✓ nakshatra, and in a sign where she is strong for you:{' '}
          {RASHIS.filter((r) => chandraBala(moon.rashi.index, r.index).good).map((r, i, all) => (
            <span key={r.id}>
              {i > 0 && (i === all.length - 1 ? ' and ' : ', ')}
              <Link href={`/sidereal/?rashi=${r.id}`} className="text-gold hover:underline">
                {r.name}
              </Link>
            </span>
          ))}{' '}
          (Chandra Bala, counted from your birth Moon). Avoid Vipat, Pratyari and Naidhana.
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
        {new Date(`${birth.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        {birth.time ? `, ${birth.time}` : ' (time unknown)'} · {birth.place ? `${birth.place} ` : ''}({birth.lat.toFixed(2)}°,{' '}
        {birth.lon.toFixed(2)}°) · {zoneLabel(birth.tz).split(' — ')[0]} · Lahiri ayanamsa {dm(ayanamsa(chart.moment))} ·
        whole-sign houses{chart.lagna ? '' : ' counted from the Moon (birth time unknown)'} · Vimshottari dasha
      </p>
    </div>
  );
}

// ─── The printed chart ──────────────────────────────────────────────────────

/** The chart on paper: both diagrams and every table, in ink, with the taras as a lasting reference. */
function PrintChart({ chart, birth, style }: { chart: Chart; birth: BirthData; style: Style }) {
  const [now] = useState(() => new Date());
  const moon = chart.moon;
  const sun = chart.grahas.find((g) => g.graha === 'Sun')!;
  const periods = mahadashas(moon.lon, chart.moment);
  const dasha = dashaAt(moon.lon, chart.moment, now);
  const weak = weakGrahas(chart);
  const taras = TARAS.map((t) => ({
    t,
    mansions: NAKSHATRAS.filter((n) => taraOf(moon.nakshatra.index, n.index).n === t.n),
  }));
  const strongMoon = RASHIS.filter((r) => chandraBala(moon.rashi.index, r.index).good);
  const when = `${new Date(`${birth.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${
    birth.time ? `, ${birth.time}` : ' (time unknown)'
  }`;
  const noop = () => undefined;
  return (
    <div className="pc">
      <header className="pc-head">
        <div>
          <p className="pc-eyebrow">Janma kundali · sidereal zodiac</p>
          <h1>Birth chart</h1>
          <p>
            {when} · {birth.place ?? 'Birthplace'} ({birth.lat.toFixed(2)}°, {birth.lon.toFixed(2)}°) · {zoneLabel(birth.tz).split(' — ')[0]}
          </p>
          <p className="pc-muted">
            Lahiri ayanamsa {dm(ayanamsa(chart.moment))} · whole-sign houses
            {chart.lagna ? '' : ' counted from the Moon (birth time unknown)'} · Vimshottari dasha
          </p>
        </div>
      </header>

      <div className="pc-charts pc-avoid">
        <figure>
          <ChartDiagram chart={chart} style={style} d9={false} selected={0} onSelect={noop} />
          <figcaption>Rasi (D1) — the birth chart</figcaption>
        </figure>
        <figure>
          <ChartDiagram chart={chart} style={style} d9 selected={0} onSelect={noop} />
          <figcaption>Navamsa (D9) — the ninth parts</figcaption>
        </figure>
      </div>
      <p className="pc-muted pc-small">
        Su Sun · Mo Moon · Ma Mars · Me Mercury · Ju Jupiter · Ve Venus · Sa Saturn · Ra Rahu · Ke Ketu · ᴿ retrograde
      </p>

      <h2>The essentials</h2>
      <table className="pc-avoid">
        <tbody>
          <tr>
            <th>Lagna</th>
            <td>
              {chart.lagna
                ? `${chart.lagna.rashi.name} (${chart.lagna.rashi.western}) ${dm(chart.lagna.degree)} · ${chart.lagna.nakshatra.name} pada ${chart.lagna.pada} · lord ${grahaInfo(chart.lagna.rashi.lord).sanskrit}`
                : 'Unknown without a birth time'}
            </td>
          </tr>
          <tr>
            <th>Janma rashi</th>
            <td>
              {moon.rashi.name} ({moon.rashi.western}) {dm(moon.degree)} · lord {grahaInfo(moon.rashi.lord).sanskrit}
            </td>
          </tr>
          <tr>
            <th>Janma nakshatra</th>
            <td>
              {moon.nakshatra.name} pada {moon.pada} — “{moon.nakshatra.meaning}” · deity {moon.nakshatra.deity} · lord{' '}
              {grahaInfo(moon.nakshatra.lord).sanskrit} · {NATURES[moon.nakshatra.nature].name.toLowerCase()}
              {chart.moonUncertain ? ' · uncertain without the birth time' : ''}
            </td>
          </tr>
          <tr>
            <th>The Sun</th>
            <td>
              {sun.rashi.name} ({sun.rashi.western}) among the stars · {sunSign(chart.moment)} in Western astrology
            </td>
          </tr>
        </tbody>
      </table>

      <section className="pc-avoid">
        <h2>Your nature</h2>
        <NatureText chart={chart} print />
        <p className="pc-muted pc-small">
          The traditional portraits, after Varahamihira and later texts: tendencies with their gifts and shadows, not verdicts.
        </p>
      </section>

      <h2>The grahas</h2>
      <table className="pc-avoid">
        <thead>
          <tr>
            <th>Graha</th>
            <th>Sign</th>
            <th>House</th>
            <th>Nakshatra</th>
            <th>Navamsa</th>
            <th>Dignity</th>
          </tr>
        </thead>
        <tbody>
          {chart.grahas.map((g) => (
            <tr key={g.graha}>
              <td>
                {grahaInfo(g.graha).glyph} {grahaInfo(g.graha).sanskrit} ({g.graha})
              </td>
              <td>
                {g.rashi.name} {dm(g.degree)}
                {g.retrograde && g.graha !== 'Rahu' && g.graha !== 'Ketu' ? ' ℞' : ''}
              </td>
              <td>{g.house}</td>
              <td>
                {g.nakshatra.name} {g.pada}
              </td>
              <td>{g.navamsa.name}</td>
              <td>{g.dignity ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>The twelve houses</h2>
      <table>
        <thead>
          <tr>
            <th>House</th>
            <th>Sign</th>
            <th>Lord · where it stands</th>
            <th>At birth</th>
            <th>Governs</th>
          </tr>
        </thead>
        <tbody>
          {BHAVAS.map((b) => {
            const lord = lordOfHouse(chart, b.n);
            const at = chart.grahas.find((g) => g.graha === lord)!;
            return (
              <tr key={b.n} className="pc-avoid">
                <td>
                  {b.n} · {b.sanskrit}
                </td>
                <td>{rashiOfHouse(chart.first, b.n).name}</td>
                <td>
                  {grahaInfo(lord).sanskrit} · {ordinal(at.house)}
                  {at.dignity ? `, ${at.dignity}` : ''}
                </td>
                <td>
                  {chart.grahas
                    .filter((g) => g.house === b.n)
                    .map((g) => grahaInfo(g.graha).sanskrit)
                    .join(', ')}
                </td>
                <td className="pc-muted">{b.governs}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="pc-two">
        <section className="pc-avoid">
          <h2>Vimshottari dasha</h2>
          <table>
            <tbody>
              {periods.map((p) => (
                <tr key={p.lord} className={dasha?.maha.start.getTime() === p.start.getTime() ? 'pc-now' : ''}>
                  <td>{grahaInfo(p.lord).sanskrit}</td>
                  <td>
                    {fmtDate(p.start)} – {fmtDate(p.end)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        {dasha && (
          <section className="pc-avoid">
            <h2>Sub-periods of {grahaInfo(dasha.maha.lord).sanskrit}</h2>
            <table>
              <tbody>
                {antardashas(dasha.maha).map((p) => (
                  <tr key={p.lord} className={dasha.antar.lord === p.lord ? 'pc-now' : ''}>
                    <td>{grahaInfo(p.lord).sanskrit}</td>
                    <td>
                      {fmtDate(p.start)} – {fmtDate(p.end)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>

      <section className="pc-avoid">
        <h2>Your taras · for timing a working</h2>
        <table>
          <tbody>
            {taras.map(({ t, mansions }) => (
              <tr key={t.n}>
                <td>
                  {t.n}. {t.name} {t.good ? '✓' : t.good === false ? '✗' : '·'}
                </td>
                <td className="pc-muted">{t.meaning}</td>
                <td>{mansions.map((n) => n.name).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="pc-small">
          Begin a working when the Moon is in a ✓ nakshatra, and in a sign where she is strong for you:{' '}
          {strongMoon.map((r) => r.name).join(', ')} (Chandra Bala, counted from your birth Moon). Avoid Vipat, Pratyari
          and Naidhana.
        </p>
      </section>

      {weak.length > 0 && (
        <section className="pc-avoid">
          <h2>Grahas to strengthen</h2>
          <p>
            {weak
              .map((g) => `${grahaInfo(g.graha).sanskrit}, debilitated in ${g.rashi.name}, your ${ordinal(g.house)} house`)
              .join('; ')}
            . Propitiate on its weekday with its mantra, grain, cloth and lamp.
          </p>
        </section>
      )}

      <p className="pc-foot">777 Ritual Designer · The Physics of HipHop · printed {fmtDate(now)}</p>
    </div>
  );
}

// ─── Sharing ────────────────────────────────────────────────────────────────

const INK = { '--gold': '#d4ae5a', '--foreground': '#f1e8d4', '--background': '#0b0918', '--hairline': '#3a3350' };

/** A run of text with a gold label at its head, for the picture. */
type Para = { label: string; text: string };

/** Lay paragraphs out in lines no wider than `width`, the label in gold display type. */
function layoutParas(ctx: CanvasRenderingContext2D, paras: Para[], width: number, size: number, labelFont: string, bodyFont: string) {
  const lines: Array<Array<{ word: string; label: boolean; x: number }>> = [];
  const breaks: number[] = [];
  for (const p of paras) {
    const words = [
      ...p.label.split(' ').map((w) => ({ word: w, label: true })),
      ...p.text.split(' ').map((w) => ({ word: w, label: false })),
    ];
    let line: Array<{ word: string; label: boolean; x: number }> = [];
    let x = 0;
    for (const w of words) {
      ctx.font = `${w.label ? '600 ' : ''}${size}px ${w.label ? labelFont : bodyFont}`;
      const wide = ctx.measureText(w.word).width;
      const space = ctx.measureText(' ').width;
      if (line.length && x + wide > width) {
        lines.push(line);
        line = [];
        x = 0;
      }
      line.push({ ...w, x });
      x += wide + space;
    }
    lines.push(line);
    breaks.push(lines.length);
  }
  return { lines, breaks };
}

/** A picture of the chart for sharing, 1080 × 1920 (a phone story): the Rasi chart, the essentials, and the personality reading. */
async function chartImage(svg: SVGSVGElement, title: string, sub: string, facts: string[], nature: Para[]): Promise<Blob> {
  let markup = svg.outerHTML;
  for (const [v, colour] of Object.entries(INK)) markup = markup.replaceAll(`var(${v})`, colour);
  markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" font-family="Georgia, serif"');
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await img.decode();

  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue('--font-display').trim() || 'Georgia, serif';
  const serif = css.getPropertyValue('--font-serif').trim() || 'Georgia, serif';
  await document.fonts?.ready;

  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#120e26');
  sky.addColorStop(1, '#07060f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(212, 174, 90, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#d4ae5a';
  ctx.font = `600 58px ${display}`;
  ctx.fillText(title, W / 2, 120);
  ctx.fillStyle = 'rgba(241, 232, 212, 0.75)';
  ctx.font = `30px ${serif}`;
  ctx.fillText(sub, W / 2, 168, W - 120);
  ctx.drawImage(img, 200, 200, 680, 680);

  ctx.font = `30px ${serif}`;
  ctx.fillStyle = '#f1e8d4';
  facts.forEach((line, i) => ctx.fillText(line, W / 2, 935 + i * 44, W - 120));

  // The personality reading, in the space left: the type shrinks until it fits.
  const top = 935 + facts.length * 44 + 40;
  const bottom = H - 110;
  ctx.fillStyle = 'rgba(212, 174, 90, 0.9)';
  ctx.font = `600 26px ${display}`;
  ctx.fillText('YOUR NATURE', W / 2, top);
  const left = 80;
  const width = W - 2 * left;
  let size = 30;
  let laid = layoutParas(ctx, nature, width, size, display, serif);
  const height = (sz: number, l: typeof laid) => l.lines.length * sz * 1.32 + (l.breaks.length - 1) * sz * 0.6;
  while (size > 18 && top + 30 + height(size, laid) > bottom) {
    size -= 1;
    laid = layoutParas(ctx, nature, width, size, display, serif);
  }
  ctx.textAlign = 'left';
  let y = top + 30 + size;
  laid.lines.forEach((line, i) => {
    for (const w of line) {
      ctx.font = `${w.label ? '600 ' : ''}${size}px ${w.label ? display : serif}`;
      ctx.fillStyle = w.label ? '#d4ae5a' : 'rgba(241, 232, 212, 0.88)';
      ctx.fillText(w.word, left + w.x, y);
    }
    y += size * 1.32 + (laid.breaks.includes(i + 1) ? size * 0.6 : 0);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(212, 174, 90, 0.8)';
  ctx.font = `22px ${display}`;
  ctx.fillText('777 RITUAL DESIGNER · SIDEREAL ZODIAC · LAHIRI', W / 2, H - 60);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No image'))), 'image/png'));
}

function SharePanel({ chart, birth, initialName, style }: { chart: Chart; birth: BirthData; initialName?: string; style: Style }) {
  const [name, setName] = useState(initialName ?? '');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const picture = useRef<HTMLDivElement>(null);
  const link = chartLink(`${window.location.origin}${window.location.pathname}`, birth, name);
  const canShare = typeof navigator.share === 'function';
  const title = name.trim() ? `${name.trim()}’s birth chart` : 'Birth chart';

  const shareLink = async () => {
    try {
      await navigator.share({ title, text: `${title} — the sidereal sky at birth, from 777 Ritual Designer`, url: link });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setStatus('Sharing didn’t open here — copy the link instead.');
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Link copied. Paste it into a message or email.');
    } catch {
      setStatus('Copying isn’t allowed here — select the link below and copy it.');
    }
  };

  const shareImage = async () => {
    const svg = picture.current?.querySelector('svg');
    if (!svg) return;
    setBusy(true);
    setStatus('');
    try {
      const moon = chart.moon;
      const sun = chart.grahas.find((g) => g.graha === 'Sun')!;
      const dasha = dashaAt(moon.lon, chart.moment, new Date());
      const when = `${new Date(`${birth.date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}${birth.time ? `, ${birth.time}` : ''}`;
      const facts = [
        chart.lagna
          ? `Lagna ${chart.lagna.rashi.name} ${dm(chart.lagna.degree)} · ${chart.lagna.nakshatra.name}`
          : 'Birth time unknown — houses counted from the Moon',
        `Moon ${moon.rashi.name} ${dm(moon.degree)} · birth star ${moon.nakshatra.name}, pada ${moon.pada}`,
        `Sun ${sun.rashi.name} among the stars · ${sunSign(chart.moment)} in Western astrology`,
        ...(dasha ? [`Dasha of ${grahaInfo(dasha.maha.lord).sanskrit}–${grahaInfo(dasha.antar.lord).sanskrit} until ${fmtDate(dasha.antar.end)}`] : []),
      ];
      const n = natureOf(chart);
      const plain = (x: string) => x.split(' (')[0];
      const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
      const sk = (g: Graha) => grahaInfo(g).sanskrit;
      const nature: Para[] = [
        ...(n.lagna
          ? [{ label: `Rising · ${n.lagna.rashi.name}:`, text: `${cap(n.lagna.gifts)}. Shadow: ${n.lagna.shadow}.` }]
          : []),
        { label: `Moon · ${n.moon.rashi.name}:`, text: `${cap(n.moon.gifts)}. Shadow: ${n.moon.shadow}.` },
        { label: `Birth star · ${n.star.name}:`, text: `${cap(n.star.nature)}. ${n.star.gana.name.split(' — ')[0]}: the ${n.star.gana.name.split(' — ')[1]} temperament.` },
        { label: 'Balance:', text: `Mostly ${n.element.map(plain).join(' and ')}, in ${n.modality.map(plain).join(' and ')}.` },
        ...(n.firstHouse.length
          ? [{ label: 'First house:', text: `${n.firstHouse.map((f) => `${sk(f.graha)} adds ${f.adds.split(';')[0]}`).join('; ')}.` }]
          : []),
        ...(n.ruler
          ? [{ label: `Ruler · ${sk(n.ruler.graha)} in the ${ordinal(n.ruler.house)}:`, text: `Life turns toward ${n.ruler.toward}.` }]
          : []),
      ];
      const blob = await chartImage(svg, title, `${when} · ${birth.place ?? `${birth.lat.toFixed(2)}°, ${birth.lon.toFixed(2)}°`}`, facts, nature);
      const file = new File([blob], `${(name.trim() || 'birth').replace(/[^\w-]+/g, '-').toLowerCase()}-chart.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title });
        } catch (e) {
          if ((e as Error).name !== 'AbortError') throw e;
        }
      } else {
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        setStatus('The image is saved to your downloads.');
      }
    } catch {
      setStatus('The image couldn’t be made in this browser. Share the link, or print to PDF.');
    } finally {
      setBusy(false);
    }
  };

  const button = 'px-3 py-1.5 rounded-md text-sm border hover:text-gold hover:border-gold transition-colors';
  const border = { borderColor: 'var(--card-border)' };
  return (
    <div className="rounded-md p-4 space-y-3" style={{ border: '1px solid var(--card-border)', background: 'color-mix(in srgb, var(--gold) 5%, transparent)' }}>
      <p className="section-label">Share this chart</p>
      <label className="block space-y-1 max-w-sm">
        <span className="eyebrow text-foreground/50">Whose chart (optional)</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="A name to show on it"
          className="w-full rounded-md px-3 py-2 text-sm bg-transparent border focus:outline-none focus:border-gold"
          style={border}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {canShare && (
          <button type="button" className={button} style={border} onClick={shareLink}>
            Share link…
          </button>
        )}
        <button type="button" className={button} style={border} onClick={copyLink}>
          Copy link
        </button>
        <button type="button" className={button} style={border} onClick={shareImage} disabled={busy}>
          {busy ? 'Drawing…' : canShare ? 'Share as image…' : 'Save as image'}
        </button>
      </div>
      <input
        readOnly
        value={link}
        onFocus={(e) => e.target.select()}
        aria-label="Link to this chart"
        className="w-full rounded-md px-3 py-1.5 text-xs bg-transparent border text-foreground/60"
        style={border}
      />
      {status && <p className="text-sm text-foreground/75" role="status">{status}</p>}
      <p className="text-xs text-foreground/50">
        The link and the image carry the birth date, time and place, so whoever receives them will see those. Opening
        the link shows the chart in 777 Ritual Designer without changing the chart they have saved.
      </p>
      {/* The chart drawn off-screen, for the picture. */}
      <div ref={picture} aria-hidden style={{ position: 'absolute', left: -10000, top: 0, width: 800 }}>
        <ChartDiagram chart={chart} style={style} d9={false} selected={0} onSelect={() => undefined} />
      </div>
    </div>
  );
}

// ─── The section ────────────────────────────────────────────────────────────

export default function BirthChart() {
  const saved = useSyncExternalStore(subscribeBirth, getBirthSnapshot, getServerBirth);
  // A chart someone sent in a link; shown instead of one's own until closed or saved. (This section is
  // drawn only in the browser, so the address can be read at once.)
  const [shared, setShared] = useState<SharedChart | null>(() => readSharedChart(window.location.search));
  const birth = shared?.birth ?? saved;
  const [editing, setEditing] = useState(false);
  const [style, setStyle] = useState<Style>('north');
  const [printing, setPrinting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const chart = useMemo(() => (birth ? birthChart(birth) : null), [birth]);

  const leaveShared = () => {
    setShared(null);
    setSharing(false);
    window.history.replaceState(null, '', `${window.location.pathname}#birth-chart`);
  };
  const keepShared = () => {
    if (!shared) return;
    if (saved && !window.confirm('Replace your saved birth chart with this one?')) return;
    setBirth(shared.birth);
    leaveShared();
  };

  // Printing shows only the printed chart: it is drawn outside the page, which is hidden while the print runs.
  useEffect(() => {
    if (!printing) return;
    document.body.classList.add('print-chart');
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    const frame = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', done);
      document.body.classList.remove('print-chart');
    };
  }, [printing]);

  return (
    <section id="birth-chart" className="card p-5 sm:p-8 space-y-6 scroll-mt-20">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="eyebrow text-gold/70">Janma kundali</p>
          <h2 className="display-title text-3xl mt-1">
            <span className="gilt">
              {shared ? (shared.name ? `${shared.name}’s birth chart` : 'A shared birth chart') : 'Your birth chart'}
            </span>
          </h2>
          <p className="text-foreground/60 mt-2 max-w-2xl">
            The sky of the moment you were born, in the sidereal zodiac: your rising sign, your birth star, the houses
            that govern each part of life and the periods you are passing through — so that each working can be timed
            to you, and aimed at the graha that rules what you seek.
          </p>
        </div>
        {birth && !editing && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <button type="button" className="text-gold hover:underline" onClick={() => setPrinting(true)}>
              Print or save as PDF
            </button>
            <button type="button" aria-expanded={sharing} className="text-gold hover:underline" onClick={() => setSharing((v) => !v)}>
              Share
            </button>
            {!shared && (
              <>
                <button type="button" className="text-gold hover:underline" onClick={() => setEditing(true)}>
                  Change
                </button>
                <button type="button" className="text-foreground/55 hover:text-foreground" onClick={() => setBirth(null)}>
                  Forget
                </button>
              </>
            )}
          </div>
        )}
      </header>
      {shared && (
        <div className="rounded-md px-4 py-3 text-sm flex flex-wrap items-center gap-x-4 gap-y-2" style={{ border: '1px solid var(--card-border)' }}>
          <span className="text-foreground/75">
            This chart came in a link. It isn’t saved{saved ? ', and your own chart is unchanged' : ''}; the Generator
            still times workings by {saved ? 'yours' : 'a saved chart, once you have one'}.
          </span>
          <button type="button" className="text-gold hover:underline" onClick={keepShared}>
            {saved ? 'Make this my chart' : 'Save as my chart'}
          </button>
          <button type="button" className="text-foreground/60 hover:text-foreground" onClick={leaveShared}>
            {saved ? 'Back to my chart' : 'Close'}
          </button>
        </div>
      )}
      {sharing && chart && birth && !editing && (
        <SharePanel key={chartQuery(birth)} chart={chart} birth={birth} initialName={shared?.name} style={style} />
      )}
      {!birth || editing ? (
        <BirthForm initial={birth} onDone={() => setEditing(false)} />
      ) : (
        chart && <Reading key={chartQuery(birth)} chart={chart} birth={birth} style={style} setStyle={setStyle} />
      )}
      {printing &&
        chart &&
        birth &&
        createPortal(
          <div id="print-root">
            <PrintChart chart={chart} birth={birth} style={style} />
          </div>,
          document.body
        )}
    </section>
  );
}
