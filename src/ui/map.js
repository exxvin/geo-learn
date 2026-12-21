import L from 'leaflet';
import { buildCountryLookup, classifyFeatures, createSelectionState } from '../core/mapState.js';

const STYLES = {
  selectable: {
    color: '#526577',
    weight: 0.7,
    fillColor: '#dce7ee',
    fillOpacity: 1,
  },
  unsupported: {
    color: '#a5a9ad',
    weight: 0.5,
    fillColor: '#d5d7d9',
    fillOpacity: 1,
  },
  hover: {
    color: '#1d4d70',
    weight: 1.5,
    fillColor: '#b8d2e3',
    fillOpacity: 1,
  },
  selected: {
    color: '#143b56',
    weight: 2,
    fillColor: '#73a6c8',
    fillOpacity: 1,
  },
};

export function createWorldMap(container, geoData, countries, onSelectionChange) {
  const countryLookup = buildCountryLookup(countries);
  const classified = classifyFeatures(geoData.features, countryLookup);
  const classificationById = new Map(
    classified.map(({ feature, type }) => [feature.properties.id, type]),
  );
  const selectableCountries = classified
    .filter(({ type }) => type === 'selectable')
    .map(({ country }) => country);
  const selectableIds = selectableCountries.map((country) => country.id);
  const selection = createSelectionState(selectableIds);
const map = L.map(container, { doubleClickZoom: false }).setView([20, 0], 2);

  const featureStyle = (feature) => {
    const id = feature.properties.id;
    if (id !== null && id !== undefined && selection.selectedId === id) return STYLES.selected;
    return classificationById.get(id) === 'selectable' ? STYLES.selectable : STYLES.unsupported;
  };

  const layer = L.geoJSON(geoData, {
    style: featureStyle,
    onEachFeature(feature, featureLayer) {
      if (classificationById.get(feature.properties.id) !== 'selectable') {
        featureLayer.on('click', (event) => L.DomEvent.stopPropagation(event.originalEvent));
        return;
      }

      featureLayer.on({
        mouseover() {
          if (selection.selectedId !== feature.properties.id) featureLayer.setStyle(STYLES.hover);
        },
        mouseout() {
          featureLayer.setStyle(featureStyle(feature));
        },
        click() {
          const selectedId = selection.toggle(feature.properties.id);
          layer.setStyle(featureStyle);
          onSelectionChange(selectedId ? countryLookup.get(selectedId) : null);
        },
      });
    },
  }).addTo(map);

  return {
    clearSelection() {
      selection.clear();
      layer.setStyle(featureStyle);
      onSelectionChange(null);
    },
  };
}
