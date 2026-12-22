# Geo Learn

Geo Learn is a local geography learning app. Explore countries on the map, use Learn or Review quizzes for Click, Capital and Flag, and track your progress.

## Requirements

Node.js 22.12.0 or later within 22.x, 24.x, or 26.0+; npm.

```sh
npm install
npm run build:data
npm test
npm run dev
npm run build
```

## Progress storage

Progress is saved in browser `localStorage` under `geolearn:v1`. It is tied to the browser profile and site origin (including its port), and is lost if site data is cleared. Corrupt data is backed up as `geolearn:v1:corrupt-<timestamp>`; the two newest backups are kept. There is no automatic restore.

## Known limits

- Unsupported map shapes appear grey.
- 29 countries have no map shape at this map detail.
- South Africa is not included in the capital quiz because its capital is missing from the source data.

## Data sources, licences and attribution

- Country shapes: [Natural Earth 110m admin-0](https://github.com/nvkelso/natural-earth-vector), public domain. Optional attribution: “Made with Natural Earth”.
- Country names, capitals, ISO codes and regions: [mledoze/countries](https://github.com/mledoze/countries), Open Database License (ODbL) 1.0. Required attribution: “Contains information from mledoze/countries, made available under the Open Database License”. Publicly shared derived databases remain subject to ODbL.
- Flag images: [flag-icons 7.9.0](https://github.com/lipis/flag-icons), MIT License.
- Map: [Leaflet 1.9.4](https://leafletjs.com), BSD-2-Clause License.

The generated country and map data derive from Natural Earth and mledoze/countries. See [src/data/SOURCES.md](src/data/SOURCES.md) for source details.
