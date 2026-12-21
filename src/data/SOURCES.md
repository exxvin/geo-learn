# Data sources and licences

Fetched 2026-12-21 into `data-raw/` (rebuild with `npm run build:data`, works offline).

| Data | Source | Licence | Attribution |
|---|---|---|---|
| Country shapes | Natural Earth 110m admin-0 countries, via https://github.com/nvkelso/natural-earth-vector (`geojson/ne_110m_admin_0_countries.geojson`) | Public domain | Made with Natural Earth (optional) |
| Names, capitals, ISO codes, regions | mledoze/countries, https://github.com/mledoze/countries (`countries.json`). This is the dataset the REST Countries API is built on, used directly so no network is needed. | ODbL 1.0 (text in `data-raw/LICENSE_mledoze`) | Contains information from mledoze/countries, made available under the Open Database License |
| Flag images | `flag-icons` 7.9.0 (npm) | MIT | n/a |
| Map library | Leaflet 1.9.4 (npm) | BSD-2-Clause | n/a |

Notes:
- `src/data/countries.json` and `world.geo.json` are derived from the first two rows. The ODbL requires attribution and that a publicly shared derived database stays under ODbL. Fine for personal use; keep the attribution if you ever publish.
- Map tiles are not used.
