import { ASTRO_GLYPH, TRUMPS, trumpOfPath } from '@/lib/tarot';
import { PATHS, SEPHIROTH, entitiesOn, entityNamed, intentsOfElement, intentsOfPlanet, pathsOf, sephirahOfSphere } from '@/lib/tree';

describe('the Tree', () => {
  it('has ten counted sephiroth, the hidden Daath, and twenty-two paths of the Hebrew letters', () => {
    expect(SEPHIROTH.filter((s) => s.number).map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(PATHS.map((p) => p.number)).toEqual(Array.from({ length: 22 }, (_, i) => i + 11));
    expect(PATHS.filter((p) => p.kind === 'mother').map((p) => p.letter)).toEqual(['Aleph', 'Mem', 'Shin']);
    expect(PATHS.filter((p) => p.kind === 'double')).toHaveLength(7);
    expect(PATHS.filter((p) => p.kind === 'simple')).toHaveLength(12);
  });

  it('joins the sephiroth as the Golden Dawn does', () => {
    expect(pathsOf('tiphareth')).toHaveLength(8);
    expect(pathsOf('daath')).toHaveLength(0);
    expect(pathsOf('malkuth').map((p) => p.letter)).toEqual(['Qoph', 'Shin', 'Tav']);
    const p = (n: number) => PATHS.find((x) => x.number === n)!;
    expect([p(19).tarot, p(22).tarot]).toEqual(['VIII · Strength', 'XI · Justice']);
  });

  it('places the app’s records by their sphere', () => {
    expect(sephirahOfSphere('Venus')).toBe('netzach');
    expect(sephirahOfSphere('Mars / Geburah')).toBe('geburah');
    expect(sephirahOfSphere('Sun / Hod')).toBe('hod'); // Michael: the sephirah named outright wins
    expect(sephirahOfSphere('Mercury / Tiphareth')).toBe('tiphareth'); // Raphael
    expect(sephirahOfSphere('Earth')).toBe('malkuth');
    const netzach = [...entitiesOn('netzach').values()].flat().map((e) => e.name);
    expect(netzach).toEqual(expect.arrayContaining(['Aphrodite', 'Oshun', 'Archangel Haniel', 'Inanna']));
    expect([...entitiesOn('tiphareth').values()].flat().map((e) => e.name)).toContain('Archangel Raphael');
    expect([...entitiesOn('chesed').values()].flat().map((e) => e.name)).toContain('Marduk');
  });

  it('links each sephirah’s archangel and the gods 777 names to their records', () => {
    for (const s of SEPHIROTH) if (s.archangel) expect(entityNamed(`Archangel ${s.archangel}`)?.name).toBe(`Archangel ${s.archangel}`);
    expect(entityNamed('Artemis of Ephesus')?.name).toBe('Artemis');
    expect(entityNamed('Zeus as the air')?.name).toBe('Zeus');
    expect(entityNamed('Hathor')?.name).toBe('Hathor');
    expect(entityNamed('Nike')).toBeUndefined();
  });

  it('finds the workings of a planet and of an element', () => {
    expect(intentsOfPlanet(['Venus']).map((i) => i.id)).toContain('love');
    expect(intentsOfElement('Fire').length).toBeGreaterThan(0);
    // Every sephirah with a classical planet has workings.
    for (const s of SEPHIROTH.filter((x) => ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'].includes(x.planets[0]))) {
      expect([s.name, intentsOfPlanet(s.planets).length > 0]).toEqual([s.name, true]);
    }
  });
});

describe('the tarot trumps on the paths', () => {
  it('puts each of the 22 trumps on its own path, in order from the Fool to the World', () => {
    expect(TRUMPS.map((t) => t.path)).toEqual(PATHS.map((p) => p.number));
    for (const p of PATHS) {
      const t = trumpOfPath(p.number);
      // The path's tarot line names the same card.
      expect(p.tarot).toBe(`${t.numeral} · ${t.name}`);
      expect(t.upright.length).toBeGreaterThan(0);
      expect(t.reversed.length).toBeGreaterThan(0);
    }
    expect(trumpOfPath(11).numeral).toBe('0');
    expect(trumpOfPath(32).name).toBe('The World');
  });

  it('gives each planet and sign a text glyph, and leaves the elements to be drawn', () => {
    for (const p of PATHS) {
      if (p.kind === 'mother') expect(ASTRO_GLYPH[p.attribution]).toBeUndefined();
      else expect(ASTRO_GLYPH[p.attribution]).toMatch(/\uFE0E$/);
    }
  });
});
