import { describe, expect, it } from 'vitest';
import countries from '../src/data/countries.json';
import geo from '../src/data/world.geo.json';
import {
  buildCountryLookup,
  classifyFeatures,
  createSelectionState,
  getCountryInfo,
} from '../src/core/mapState.js';

const countryLookup = buildCountryLookup(countries);
const classifiedFeatures = classifyFeatures(geo.features, countryLookup);
const selectableIds = classifiedFeatures
  .filter(({ type }) => type === 'selectable')
  .map(({ country }) => country.id);

describe('map data logic', () => {
  it('joins country data to exactly 165 selectable features and keeps 194 countries', () => {
    expect(countries).toHaveLength(194);
    expect(selectableIds).toHaveLength(165);
  });

  it('classifies unmatched features as unsupported', () => {
    const unsupported = classifiedFeatures.filter(({ type }) => type === 'unsupported');

    expect(unsupported).toHaveLength(12);
    expect(unsupported.every(({ country }) => country === null)).toBe(true);
  });
});

describe('map selection state', () => {
  it('selects, switches, toggles off, and clears selection', () => {
    const selection = createSelectionState(['FRA', 'NOR']);

    expect(selection.select('FRA')).toBe('FRA');
    expect(selection.select('NOR')).toBe('NOR');
    expect(selection.toggle('NOR')).toBe(null);
    expect(selection.select('FRA')).toBe('FRA');
    expect(selection.clear()).toBe(null);
    expect(selection.selectedId).toBe(null);
  });

  it('does not change selection for an unsupported id', () => {
    const selection = createSelectionState(['FRA']);

    expect(selection.select('FRA')).toBe('FRA');
    expect(selection.select('UNKNOWN')).toBe('FRA');
    expect(selection.toggle('UNKNOWN')).toBe('FRA');
  });
});

describe('country information view model', () => {
  it('returns a country name, capital, and flag code', () => {
    expect(getCountryInfo({ name: 'France', capital: 'Paris', cca2: 'FR', hasFlag: true })).toEqual({
      name: 'France',
      capital: 'Paris',
      flagCode: 'fr',
    });
  });

  it('falls back for a missing capital and omits unavailable flags', () => {
    expect(getCountryInfo({ name: 'Example', capital: null, cca2: 'EX', hasFlag: false })).toEqual({
      name: 'Example',
      capital: 'Unknown',
      flagCode: null,
    });
    expect(getCountryInfo({ name: 'Example', capital: 'Capital', cca2: 'EX' }).flagCode).toBe(null);
  });
});
