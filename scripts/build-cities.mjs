// Builds public/cities.json from GeoNames cities15000 (CC BY 4.0, https://www.geonames.org).
// Run: npm run build:cities
import { unzipSync, strFromU8 } from 'fflate';
import { mkdirSync, writeFileSync } from 'node:fs';

const SOURCE = 'https://download.geonames.org/export/dump/cities15000.zip';

const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`Download failed: ${res.status} ${res.statusText}`);
const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
const text = strFromU8(files['cities15000.txt']);

// Columns: 1 name, 2 asciiname, 4 lat, 5 lng, 8 country code, 14 population, 17 timezone
const rows = text
  .split('\n')
  .filter(Boolean)
  .map((line) => line.split('\t'))
  .filter((c) => c[17])
  .map((c) => ({ name: c[1], ascii: c[2], cc: c[8], lat: +c[4], lng: +c[5], pop: +c[14], tz: c[17] }))
  .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng))
  .sort((a, b) => b.pop - a.pop)
  .map((r) => [
    r.name,
    r.ascii === r.name ? '' : r.ascii,
    r.cc,
    Math.round(r.lat * 100) / 100,
    Math.round(r.lng * 100) / 100,
    r.tz,
  ]);

mkdirSync('public', { recursive: true });
writeFileSync('public/cities.json', JSON.stringify(rows));
console.log(`Wrote ${rows.length} cities to public/cities.json`);
