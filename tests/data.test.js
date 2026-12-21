import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import countries from '../src/data/countries.json';
import geo from '../src/data/world.geo.json';

describe('generated country data', () => {
  it('has unique ids and cca2 codes', () => {
    expect(new Set(countries.map((c) => c.id)).size).toBe(countries.length);
    expect(new Set(countries.map((c) => c.cca2)).size).toBe(countries.length);
  });

  it('every hasShape country has exactly one shape, and no shape is orphaned', () => {
    const ids = geo.features.map((f) => f.properties.id).filter((id) => id !== null);
    expect(new Set(ids).size).toBe(ids.length);
    const withShape = countries.filter((c) => c.hasShape).map((c) => c.id).sort();
    expect([...ids].sort()).toEqual(withShape);
  });

  it('known tricky countries are matched', () => {
    for (const id of ['FRA', 'NOR', 'CYP', 'SOM', 'SSD']) {
      expect(countries.find((c) => c.id === id)?.hasShape, id).toBe(true);
    }
  });

  it('flag files exist for every country marked hasFlag', () => {
    for (const c of countries.filter((x) => x.hasFlag)) {
      expect(fs.existsSync(`node_modules/flag-icons/flags/4x3/${c.cca2.toLowerCase()}.svg`), c.id).toBe(true);
    }
  });

  it('capital is a non-empty string or null', () => {
    for (const c of countries) expect(c.capital === null || c.capital.length > 0).toBe(true);
  });
});
