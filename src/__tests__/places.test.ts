import { COMMON_ZONES, PLACES, findPlace, parseAngle, parseCoordinates, placeLabel, searchPlaces } from '@/lib/places';
import { coordinateProblem, dateProblem } from '@/lib/places';

describe('birthplaces', () => {
  it('finds Kansas City, Missouri however it is typed', () => {
    for (const q of ['Kansas City', 'kansas city, missouri', 'Kansas City, MO', 'kansas']) {
      expect(searchPlaces(q).map(placeLabel)).toContain('Kansas City, Missouri');
    }
    expect(searchPlaces('Kansas City, MO').map(placeLabel)).toEqual(['Kansas City, Missouri']);
    const kc = findPlace('Kansas City, Missouri')!;
    expect(kc).toMatchObject({ lat: 39.1, lon: -94.58, tz: 'America/Chicago' });
  });

  it('finds places by state or country, and without accents', () => {
    expect(searchPlaces('sao paulo').map((p) => p.name)).toContain('São Paulo');
    expect(searchPlaces('springfield').length).toBe(3);
    expect(searchPlaces('Springfield, Missouri')[0].region).toBe('Missouri');
    expect(searchPlaces('x')).toEqual([]);
  });

  it('has a valid time zone and coordinates for every place, and no duplicates', () => {
    for (const p of PLACES) {
      expect(() => new Intl.DateTimeFormat('en-US', { timeZone: p.tz })).not.toThrow();
      expect(Math.abs(p.lat)).toBeLessThanOrEqual(66);
      expect(Math.abs(p.lon)).toBeLessThanOrEqual(180);
    }
    for (const [z] of COMMON_ZONES) expect(() => new Intl.DateTimeFormat('en-US', { timeZone: z })).not.toThrow();
    const labels = PLACES.map(placeLabel);
    expect(new Set(labels).size).toBe(labels.length);
    // US places west of the 100th meridian are not on Eastern time, nor east of the 85th on Pacific.
    for (const p of PLACES.filter((x) => x.tz.startsWith('America/'))) {
      if (p.lon < -100) expect(p.tz).not.toBe('America/New_York');
      if (p.lon > -85) expect(p.tz).not.toBe('America/Los_Angeles');
    }
  });
});

describe('coordinates written any way', () => {
  it('reads decimal pairs', () => {
    expect(parseCoordinates('39.0997, -94.5786')).toEqual({ lat: 39.0997, lon: -94.5786 });
    expect(parseCoordinates('39.0997 -94.5786')).toEqual({ lat: 39.0997, lon: -94.5786 });
    expect(parseCoordinates('6.52,3.38')).toEqual({ lat: 6.52, lon: 3.38 });
  });
  it('reads degrees, minutes and seconds with compass letters, as Wikipedia gives them', () => {
    const kc = parseCoordinates('39°05′59″N 94°34′42″W')!;
    expect(kc.lat).toBeCloseTo(39.0997, 3);
    expect(kc.lon).toBeCloseTo(-94.5783, 3);
    const syd = parseCoordinates('33°52′S 151°12′E')!;
    expect(syd.lat).toBeCloseTo(-33.867, 3);
    expect(syd.lon).toBeCloseTo(151.2, 3);
    expect(parseCoordinates('39.0997° N, 94.5786° W')).toEqual({ lat: 39.0997, lon: -94.5786 });
  });
  it('refuses what it cannot read', () => {
    expect(parseCoordinates('Kansas City')).toBeUndefined();
    expect(parseCoordinates('120, 40')).toBeUndefined();
    expect(parseCoordinates('39')).toBeUndefined();
  });
  it('reads a single angle', () => {
    expect(parseAngle('-94.58')).toBe(-94.58);
    expect(parseAngle('94°34′42″W')).toBeCloseTo(-94.5783, 3);
    expect(parseAngle('39°06′N')).toBeCloseTo(39.1, 3);
    expect(parseAngle('north')).toBeUndefined();
  });
});

describe('explaining a typed coordinate', () => {
  it('says what is wrong, in plain words', () => {
    expect(coordinateProblem('lon', '-181')).toMatch(/^No place has longitude -181: longitudes run from −180/);
    expect(coordinateProblem('lat', '95')).toMatch(/^No place has latitude 95/);
    expect(coordinateProblem('lat', '70')).toMatch(/Arctic or Antarctic circle/);
    expect(coordinateProblem('lat', 'north')).toMatch(/^Not a latitude/);
    for (const ok of ['32.72', '-117.16', '117°10′W', '']) {
      expect(coordinateProblem('lon', ok)).toBeUndefined();
    }
    expect(coordinateProblem('lat', '32')).toBeUndefined();
  });
});

describe('explaining a date of birth', () => {
  it('catches a five-digit year and impossible days', () => {
    expect(dateProblem('19989-12-10')).toMatch(/^The year reads 19989 — a year has four digits\./);
    expect(dateProblem('1650-01-01')).toMatch(/between 1800 and 2100/);
    expect(dateProblem('1989-04-31')).toMatch(/doesn’t exist/);
    expect(dateProblem('1989-12-10')).toBeUndefined();
    expect(dateProblem('')).toBeUndefined();
  });
});
