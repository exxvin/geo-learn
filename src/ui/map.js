import L from 'leaflet';
import { buildCountryLookup, classifyFeatures, createSelectionState } from '../core/mapState.js';

const WORLD_BOUNDS = L.latLngBounds([-58, -180], [84, 180]);

function readMapStyles() {
  const rootStyle = getComputedStyle(document.documentElement);
  const color = (name) => rootStyle.getPropertyValue(name).trim();
  const countryBorder = color('--color-country-border');
  const selectedBorder = color('--color-selected-border');

  return {
    selectable: {
      color: countryBorder,
      weight: 0.7,
      fillColor: color('--color-land'),
      fillOpacity: 1,
    },
    unsupported: {
      color: countryBorder,
      weight: 0.5,
      fillColor: color('--color-inert-shapes'),
      fillOpacity: 1,
    },
    hover: {
      color: countryBorder,
      weight: 1.5,
      fillColor: color('--color-hover-land'),
      fillOpacity: 1,
    },
    selected: {
      color: selectedBorder,
      weight: 2,
      fillColor: color('--color-selected-fill'),
      fillOpacity: 1,
    },
    quizNeutral: {
      color: countryBorder,
      weight: 0.7,
      fillColor: color('--color-land'),
      fillOpacity: 1,
    },
    quizCorrect: {
      color: selectedBorder,
      weight: 2,
      fillColor: color('--color-correct'),
      fillOpacity: 1,
    },
    quizWrong: {
      color: selectedBorder,
      weight: 2,
      fillColor: color('--color-wrong'),
      fillOpacity: 1,
    },
  };
}

export function createWorldMap(container, geoData, countries, onSelectionChange, onQuizCountryClick) {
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
  let mode = 'explore';
  let quizView = null;
  let styles = readMapStyles();
  let hasUserMovedSinceFit = false;
  let pendingUserZoom = false;
  const map = L.map(container, {
    doubleClickZoom: false,
    zoomAnimation: false,
    fadeAnimation: false,
    markerZoomAnimation: false,
    zoomSnap: 0.25,
    minZoom: 0,
  });

  function isVisible() {
    return container.getClientRects().length > 0;
  }

  function fitWorld() {
    if (!isVisible()) return;
    pendingUserZoom = false;
    hasUserMovedSinceFit = false;
    map.fitBounds(WORLD_BOUNDS, { padding: [12, 12], animate: false });
  }

  function resizeMap() {
    if (!isVisible()) return;
    map.invalidateSize({ pan: false, debounceMoveend: true });
    if (!hasUserMovedSinceFit) fitWorld();
  }

  map.on('dragstart', () => {
    hasUserMovedSinceFit = true;
  });
  map.on('zoomend', () => {
    if (pendingUserZoom) hasUserMovedSinceFit = true;
    pendingUserZoom = false;
  });
  container.addEventListener(
    'wheel',
    (event) => {
      if (event.deltaY !== 0) pendingUserZoom = true;
    },
    { passive: true },
  );
  container.addEventListener(
    'touchstart',
    () => {
      pendingUserZoom = true;
    },
    { passive: true },
  );
  container.addEventListener('keydown', (event) => {
    if (['+', '-', '='].includes(event.key)) pendingUserZoom = true;
  });
  container.addEventListener(
    'click',
    (event) => {
      if (event.target.closest('.leaflet-control-zoom')) pendingUserZoom = true;
    },
    true,
  );

  const featureStyle = (feature) => {
    const id = feature.properties.id;
    if (classificationById.get(id) !== 'selectable') return styles.unsupported;

    if (mode === 'quiz') {
      const answer = quizView?.answer;
      if (answer?.correctId === id) return styles.quizCorrect;
      if (answer?.clickedId === id) return styles.quizWrong;
      return styles.quizNeutral;
    }

    if (id !== null && id !== undefined && selection.selectedId === id) return styles.selected;
    return styles.selectable;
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
          if (mode === 'explore' && selection.selectedId !== feature.properties.id) {
            featureLayer.setStyle(styles.hover);
          }
        },
        mouseout() {
          featureLayer.setStyle(featureStyle(feature));
        },
        click() {
          if (mode === 'quiz') {
            if (quizView?.status === 'question') onQuizCountryClick(feature.properties.id);
            return;
          }

          const selectedId = selection.toggle(feature.properties.id);
          layer.setStyle(featureStyle);
          onSelectionChange(selectedId ? countryLookup.get(selectedId) : null);
        },
      });
    },
  }).addTo(map);

  const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
  colorScheme.addEventListener('change', () => {
    styles = readMapStyles();
    layer.setStyle(featureStyle);
  });

  fitWorld();
  const resizeObserver = new ResizeObserver(() => requestAnimationFrame(resizeMap));
  resizeObserver.observe(container);

  return {
    getSelectableCountries() {
      return [...selectableCountries];
    },
    setMode(nextMode) {
      mode = nextMode;
      quizView = null;
      selection.clear();
      layer.setStyle(featureStyle);
      onSelectionChange(null);
    },
    setQuizView(view) {
      quizView = view;
      layer.setStyle(featureStyle);
    },
    clearSelection() {
      selection.clear();
      layer.setStyle(featureStyle);
      onSelectionChange(null);
    },
    fitWorld,
    invalidateSize() {
      if (isVisible()) map.invalidateSize({ pan: false, debounceMoveend: true });
    },
  };
}
