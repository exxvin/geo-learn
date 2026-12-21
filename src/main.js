import './style.css';
import 'leaflet/dist/leaflet.css';
import countries from './data/countries.json';
import geoData from './data/world.geo.json';
import { getCountryInfo } from './core/mapState.js';
import { renderInfoPanel } from './ui/infoPanel.js';
import { createWorldMap } from './ui/map.js';

const map = createWorldMap(
  document.getElementById('map'),
  geoData,
  countries,
  (country) => {
    renderInfoPanel(
      document.getElementById('country-panel'),
      country && getCountryInfo(country),
      () => map.clearSelection(),
    );
  },
);
