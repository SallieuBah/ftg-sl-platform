// Generates assets/world-map.json (country outlines as SVG paths + a centre
// point for every country) for the map on the Community page.
// Run once, only if the map needs regenerating:
//   npm i --no-save d3-geo@3 topojson-client@3 world-atlas@2
//   node tools/make-world-map.mjs
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const w110 = JSON.parse(readFileSync(require.resolve("world-atlas/countries-110m.json")));
const w50 = JSON.parse(readFileSync(require.resolve("world-atlas/countries-50m.json")));

// Natural Earth short names -> the names people use on this site.
const RENAME = {
  "Turkey": "Türkiye", "United States of America": "United States", "Dem. Rep. Congo": "DR Congo",
  "Central African Rep.": "Central African Republic", "Eq. Guinea": "Equatorial Guinea", "S. Sudan": "South Sudan",
  "Dominican Rep.": "Dominican Republic", "Bosnia and Herz.": "Bosnia and Herzegovina", "Macedonia": "North Macedonia",
  "N. Cyprus": "Northern Cyprus", "Solomon Is.": "Solomon Islands", "Falkland Is.": "Falkland Islands",
  "Fr. S. Antarctic Lands": "French Southern Lands", "W. Sahara": "Western Sahara", "eSwatini": "Eswatini",
  "Cabo Verde": "Cape Verde", "São Tomé and Principe": "São Tomé and Príncipe", "Antigua and Barb.": "Antigua and Barbuda",
  "St. Vin. and Gren.": "Saint Vincent and the Grenadines", "St. Kitts and Nevis": "Saint Kitts and Nevis",
  "Faeroe Is.": "Faroe Islands", "Cayman Is.": "Cayman Islands", "Marshall Is.": "Marshall Islands",
};
const nameOf = (g) => RENAME[g.properties.name] || g.properties.name;

const W = 1000;
const land = feature(w110, w110.objects.countries);
land.features = land.features.filter((f) => f.properties.name !== "Antarctica");
const projection = geoNaturalEarth1().fitWidth(W, land);
const path = geoPath(projection).digits(1);
const [[, y0], [, y1]] = path.bounds(land);
projection.translate([projection.translate()[0], projection.translate()[1] - y0 + 4]);
const H = Math.ceil(y1 - y0 + 8);

const countries = land.features.map((f) => ({ n: nameOf(f), d: path(f) }));

// Centre point = centre of the country's largest piece (so France isn't placed in the ocean).
const centres = {};
const all = feature(w50, w50.objects.countries).features.filter((f) => f.properties.name !== "Antarctica");
for (const f of all) {
  const polys = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates.map((c) => ({ type: "Polygon", coordinates: c })) : [f.geometry];
  let best = null, area = -1;
  for (const p of polys) { const a = path.area(p); if (a > area) { area = a; best = p; } }
  const c = path.centroid(best);
  if (c.every(Number.isFinite)) centres[nameOf(f)] = c.map((v) => Math.round(v * 10) / 10);
}
// Zoom presets: [west, south, east, north] in degrees -> box on the map.
const REGIONS = {
  "West Africa": [-18.5, 3, 10, 18.5],
  "Africa": [-19, -36, 53, 38],
  "Europe & Türkiye": [-12, 34, 46, 63],
  "Middle East & Asia": [25, -10, 150, 55],
  "Americas": [-170, -56, -30, 72],
};
const regions = {};
for (const [k, [w, sth, e, n]] of Object.entries(REGIONS)) {
  const pts = [];
  for (let i = 0; i <= 20; i++) { const lon = w + ((e - w) * i) / 20, lat = sth + ((n - sth) * i) / 20; pts.push([lon, sth], [lon, n], [w, lat], [e, lat]); }
  const xy = pts.map((p) => projection(p));
  const xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]);
  regions[k] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)].map((v) => Math.round(v));
}
writeFileSync("assets/world-map.json", JSON.stringify({ w: W, h: H, countries, centres, regions }));
console.log(`assets/world-map.json: ${countries.length} shapes, ${Object.keys(centres).length} centres, ${W}x${H}`);
