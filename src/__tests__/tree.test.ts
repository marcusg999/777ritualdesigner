import { ASTRO_GLYPH, TRUMPS, trumpOfPath } from '@/lib/tarot';
import {
  PATHS,
  SEPHIROTH,
  entitiesOn,
  entityNamed,
  intentsOfElement,
  intentsOfPlanet,
  angelsOfPath,
  namedParts,
  pathsOf,
  sephirahOfSphere,
  treePlacesOf,
} from '@/lib/tree';
import treeCorrespondences from '@/data/correspondences_tree.json';
import pathCorrespondences from '@/data/correspondences_paths.json';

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
    expect(entityNamed('Nike')?.name).toBe('Nike');
    expect(entityNamed('Hecate')?.name).toBe('Hekate');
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

describe('the gods on the Tree, in the Library', () => {
  it('has a Library entry for every god 777 names on the Tree', () => {
    const missing: string[] = [];
    for (const s of SEPHIROTH) {
      for (const names of Object.values(s.gods)) {
        for (const name of names) {
          // Words that qualify a god (", unwed") are not gods themselves.
          const gods = namedParts(name).filter((p) => p.text !== ' and ' && p.text !== ', ' && p.text !== 'unwed');
          for (const p of gods) if (!p.entity) missing.push(`${s.name}: ${p.text}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('links each god named together in one entry', () => {
    const parts = namedParts('Isis and Nephthys, unwed');
    expect(parts.map((p) => [p.text, p.entity?.id])).toEqual([
      ['Isis', 'isis'], [' and ', undefined], ['Nephthys', 'nephthys'], [', ', undefined], ['unwed', undefined],
    ]);
    // A god in a role is still that god.
    expect(entityNamed('Vishnu as Kurma')?.id).toBe('vishnu');
    expect(entityNamed('Diana as the Moon')?.id).toBe('diana');
    expect(entityNamed('Asar un-Nefer')?.id).toBe('osiris');
    expect(entityNamed('Amoun')?.id).toBe('amun');
    expect(entityNamed('Nuit')?.id).toBe('nut');
    expect(entityNamed('Bhavani')?.id).toBe('parvati');
  });

  it('says where on the Tree each god stands, for the Library', () => {
    const where = (id: string) => treePlacesOf(id).map((p) => `${p.place} ${p.role}`);
    expect(where('hera')).toEqual(['Binah Greek gods in 777']);
    expect(where('jupiter')).toEqual(['Kether Roman gods in 777', 'Chesed Roman gods in 777']);
    expect(where('nephthys')).toEqual(['Binah Egyptian gods in 777', 'Geburah Egyptian gods in 777', 'Malkuth Egyptian gods in 777']);
    expect(where('vishnu')).toEqual(['Chokmah Hindu gods in 777', 'Geburah Hindu gods in 777', 'Tiphareth Hindu gods in 777', 'Yesod Hindu gods in 777']);
    expect(where('metatron').length + where('archangel-metatron').length).toBeGreaterThan(0);
    expect(where('ogun')).toEqual([]);
  });

  it('gives every new god a correspondence record', () => {
    const ids = new Set((treeCorrespondences as Array<{ entityId: string }>).map((c) => c.entityId));
    for (const id of ['hera', 'juno', 'ptah', 'krishna', 'hanuman', 'parabrahman']) expect(ids.has(id)).toBe(true);
  });
});

describe('the angels on the paths, in the Library', () => {
  it('gives every path an archangel and an angel with Library entries and records', () => {
    const records = new Set((pathCorrespondences as Array<{ entityId: string }>).map((c) => c.entityId));
    for (const p of PATHS) {
      const a = angelsOfPath(p);
      expect([p.number, a.archangelEntity?.name]).toEqual([p.number, `Archangel ${a.archangel}`]);
      expect([p.number, a.angelEntity?.name.replace(/^Archangel /, '')]).toEqual([p.number, a.angel]);
    }
    for (const p of PATHS.filter((x) => x.kind === 'simple')) {
      const a = angelsOfPath(p);
      expect(records.has(a.archangelEntity!.id) && records.has(a.angelEntity!.id)).toBe(true);
    }
  });

  it('keeps the sign’s angels apart from the sephiroth’s namesakes', () => {
    const capricorn = angelsOfPath(PATHS.find((p) => p.attribution === 'Capricorn')!);
    expect(capricorn.archangelEntity?.id).toBe('hanael');
    expect(entityNamed('Archangel Haniel')?.id).toBe('haniel');
    // The Sun's path: the archangel of Tiphareth, and the Heptameron's angel of Sunday.
    const sun = angelsOfPath(PATHS.find((p) => p.attribution === 'Sun')!);
    expect([sun.archangelEntity?.id, sun.angelEntity?.id]).toEqual(['raphael', 'michael']);
  });

  it('lists the paths an angel walks, for the Library', () => {
    const where = (id: string) => treePlacesOf(id).map((p) => `${p.place} · ${p.role}`);
    expect(where('malchidiel')).toEqual(['The 15th path, Heh · Archangel of Aries']);
    expect(where('cassiel')).toEqual(['The 32nd path, Tav · Angel of Saturn']);
    expect(where('michael')).toEqual([
      'Hod · Archangel in 777', 'The 12th path, Beth · Archangel of Mercury', 'The 30th path, Resh · Angel of the Sun', 'The 31st path, Shin · Archangel of Fire',
    ]);
    expect(where('gabriel')).toContain('The 13th path, Gimel · Archangel and angel of the Moon');
  });
});
