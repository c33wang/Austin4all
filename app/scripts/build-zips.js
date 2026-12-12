// Build data/zips.json (ZIP -> counties, most land first, and main city) from Census 2020 relationship files:
//   https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt
//   https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_place20_natl.txt
// Run: node scripts/build-zips.js <county-file> <place-file>
// ZCTAs approximate postal ZIPs; a few PO-box ZIPs are missing and get the out-of-area message.
import { readFileSync, writeFileSync } from 'node:fs';

const registry = JSON.parse(readFileSync(new URL('../data/registry.json', import.meta.url)));
const CITIES = registry.serviceArea.cities;
const SERVICE = { '48453': 'Travis', '48491': 'Williamson', '48209': 'Hays', '48021': 'Bastrop', '48055': 'Caldwell' };
// ponytail: counties holding under 5% of a ZCTA's land are slivers and ignored; lower it if residents report a missing county.
const MIN_COUNTY_SHARE = 0.05;
// ponytail: the largest service city covering 25%+ of the ZCTA land is "the" city; rural edges of that ZIP may be outside city limits.
const MIN_CITY_SHARE = 0.25;

const rows = (f) => readFileSync(f, 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split('|'))
  .map((r) => ({ zip: r[1], land: +r[3], geoid: r[9], name: r[10], share: +r[16] / +r[3] })).filter((r) => r.zip && r.land);

const out = {};
for (const r of rows(process.argv[2])) {
  if (r.share < MIN_COUNTY_SHARE) continue;
  (out[r.zip] ||= { counties: [], shares: [] });
  out[r.zip].counties.push(SERVICE[r.geoid] || r.name.replace(/ County$/, ''));
  out[r.zip].shares.push(r.share);
}
for (const r of rows(process.argv[3])) {
  const city = r.name.replace(/ city$/, '');
  if (!r.geoid.startsWith('48') || !CITIES[city] || r.share < MIN_CITY_SHARE || !out[r.zip]) continue;
  if (r.share > (out[r.zip].cityShare || 0)) Object.assign(out[r.zip], { city, cityShare: r.share });
}
const result = {};
for (const zip of Object.keys(out).sort()) {
  const { counties, shares, city } = out[zip];
  const sorted = counties.map((c, i) => [shares[i], c]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  if (!sorted.some((c) => Object.values(SERVICE).includes(c))) continue;
  result[zip] = city ? { counties: sorted, city } : { counties: sorted };
}
writeFileSync(new URL('../data/zips.json', import.meta.url), '{\n' + Object.entries(result).map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log(Object.keys(result).length, 'ZIPs,', Object.values(result).filter((v) => v.city).length, 'with a city');
