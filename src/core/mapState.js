export function buildCountryLookup(countries) {
  return new Map(countries.map((country) => [country.id, country]));
}

export function classifyFeature(feature, countryLookup) {
  const country = countryLookup.get(feature.properties.id);
  return country?.hasShape ? { type: 'selectable', country } : { type: 'unsupported', country: null };
}

export function classifyFeatures(features, countryLookup) {
  return features.map((feature) => ({
    feature,
    ...classifyFeature(feature, countryLookup),
  }));
}

export function createSelectionState(selectableIds) {
  const selectable = new Set(selectableIds);
  let selectedId = null;

  return {
    get selectedId() {
      return selectedId;
    },
    select(id) {
      if (selectable.has(id)) selectedId = id;
      return selectedId;
    },
    toggle(id) {
      if (!selectable.has(id)) return selectedId;
      selectedId = selectedId === id ? null : id;
      return selectedId;
    },
    clear() {
      selectedId = null;
      return selectedId;
    },
  };
}

export function getCountryInfo(country) {
  const name = typeof country?.name === 'string' && country.name ? country.name : 'Unknown';
  const capital = typeof country?.capital === 'string' && country.capital ? country.capital : 'Unknown';
  const flagCode =
    country?.hasFlag && typeof country.cca2 === 'string' && country.cca2
      ? country.cca2.toLowerCase()
      : null;

  return { name, capital, flagCode };
}
