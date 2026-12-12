// Service area: five Central Texas counties. Location is a ZIP code only,
// resolved with data/zips.json (built from Census files by scripts/build-zips.js).
// We never ask for or store an address.

const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+county$/, '').replace(/\s+/g, ' ');

// Returns one of:
//   { ok: true, zip, city, county }      resolved to one service-area county
//   { ok: false, ask: [counties], zip }  ZIP crosses county lines: ask which one
//   { ok: false, invalid: true }         not a 5-digit ZIP
//   { ok: false }                        outside the service area
export function checkArea(serviceArea, zips, { zip, county } = {}) {
  zip = String(zip || '').trim();
  if (!/^\d{5}$/.test(zip)) return { ok: false, invalid: true };
  const entry = zips[zip];
  if (!entry) return { ok: false };
  let chosen = entry.counties.length === 1 ? entry.counties[0] : entry.counties.find((c) => norm(c) === norm(county));
  if (!chosen) return { ok: false, ask: entry.counties, zip };
  chosen = serviceArea.counties.find((c) => c === chosen);
  if (!chosen) return { ok: false };
  const city = serviceArea.cities[entry.city] === chosen ? entry.city : null;
  return { ok: true, zip, city, county: chosen };
}

// Friendly message for people outside the area. Always English and Spanish.
export const OUTSIDE_AREA = {
  en: 'Sorry, this app only covers Central Texas for now (Travis, Williamson, Hays, Bastrop and Caldwell counties). If this is an emergency, call 911. For other help anywhere in Texas, call 2-1-1.',
  es: 'Lo sentimos, por ahora esta app solo cubre el centro de Texas (condados de Travis, Williamson, Hays, Bastrop y Caldwell). Si es una emergencia, llame al 911. Para otra ayuda en cualquier parte de Texas, llame al 2-1-1.',
};

export function covers(entry, area) {
  const cov = entry.coverage || {};
  if (cov.all) return true;
  if (area.city && cov.cities?.includes(area.city)) return true;
  if (area.county && cov.counties?.includes(area.county)) return true;
  return false;
}
