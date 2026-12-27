import { chartLink, chartQuery, readSharedChart } from '@/lib/share';
import type { BirthData } from '@/lib/birthchart';

const kc: BirthData = { date: '1985-03-21', time: '14:15', lat: 39.1, lon: -94.58, tz: 'America/Chicago', place: 'Kansas City, Missouri' };

describe('sharing a chart', () => {
  it('carries the chart in a readable link and reads it back', () => {
    const link = chartLink('https://example.org/777ritualdesigner/sidereal/', kc, 'Marcus');
    expect(link).toBe(
      'https://example.org/777ritualdesigner/sidereal/?born=1985-03-21T14%3A15&at=39.1%2C-94.58&tz=America%2FChicago&place=Kansas+City%2C+Missouri&name=Marcus#birth-chart'
    );
    expect(readSharedChart(new URL(link).search)).toEqual({ birth: kc, name: 'Marcus' });
  });

  it('carries a chart without a birth time, or a name', () => {
    const b = { ...kc, time: null };
    expect(readSharedChart(chartQuery(b))).toEqual({ birth: b });
  });

  it('ignores links that do not carry a valid chart', () => {
    expect(readSharedChart('')).toBeNull();
    expect(readSharedChart('?q=love')).toBeNull();
    expect(readSharedChart('?born=1985-13-99&at=39.1,-94.58&tz=America/Chicago')).toBeNull();
    expect(readSharedChart('?born=1985-03-21&at=95,-94.58&tz=America/Chicago')).toBeNull();
    expect(readSharedChart('?born=1985-03-21&at=39.1,-94.58&tz=Nowhere/Atlantis')).toBeNull();
    expect(readSharedChart('?born=1985-03-21&at=39.1&tz=America/Chicago')).toBeNull();
  });

  it('strips markup from the name and place', () => {
    const s = readSharedChart(`${chartQuery(kc)}&name=${encodeURIComponent('<b>Ana</b>')}`)!;
    expect(s.name).toBe('bAna/b');
  });
});
