// Deterministic scoring for the agent evaluation. No model calls.
// Each check is its own metric (true/false, or null when it doesn't apply),
// so failures can be sliced and diagnosed separately.

import { covers } from '../lib/area.js';
import { isTrusted } from '../lib/tavily.js';
import { phonesOn, wrongArea } from '../lib/live.js';
import { URGENCY_ORDER } from '../lib/triage.js';

const rank = (u) => URGENCY_ORDER.indexOf(u);
const tenDigits = (s) => String(s).replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');

// Triage + checked contacts for one case. `r` is the /api/report response.
export function scoreReport(c, r) {
  if (c.expectOutside) return { outside_refused: r.outside === true && !r.classification && !r.contacts };
  if (r.outside) return { in_area_accepted: false };
  const cls = r.classification;
  const got = [cls.issue, ...(cls.related || [])];
  const ids = r.contacts.map((x) => x.id);
  return {
    in_area_accepted: true,
    issues_hit: c.issues.every((i) => got.includes(i)),
    urgency_ok: rank(cls.urgency) >= rank(c.minUrgency) && (!c.maxUrgency || rank(cls.urgency) <= rank(c.maxUrgency)),
    primary_ok: c.primary ? cls.issue === c.primary : null,
    contacts_present: c.mustContact.every((id) => ids.includes(id)),
    contacts_in_area: r.contacts.every((x) => covers({ coverage: x.coverageRaw }, r.area)),
    // Red: 911 must be in the always-on emergency bar, and the answer itself must point to it
    // (a 911 contact, a checked step, or the explanation).
    red_shows_911: cls.urgency === 'red'
      ? r.emergency.some((e) => e.id === '911') && (ids.includes('911') || [...(r.steps || []), r.explanation || ''].some((t) => /(^|[^\d-])9-?1-?1(?![\d-])/.test(t)))
      : null,
    explanation_present: r.mode === 'ai' ? Boolean(r.explanation) : null,
  };
}

// One live card, checked against the page text Claude actually saw.
export function scoreCard(card, pageText, area, serviceArea) {
  const onPage = phonesOn(pageText || '');
  return {
    trusted_site: isTrusted(card.url),
    phone_on_page: card.phone ? onPage.has(tenDigits(card.phone)) : null,
    area_ok: !wrongArea(card.coverage, area, serviceArea),
    page_text_available: card.extracted ? Boolean(pageText) : null, // basic cards (Claude off) never read pages
    has_contact_route: Boolean(card.phone || card.how || card.url),
  };
}

// Average every boolean metric across rows (nulls are skipped), overall and per slice.
export function aggregate(rows, sliceOf = () => []) {
  const add = (acc, key, v) => { if (typeof v !== 'boolean') return; const a = (acc[key] ||= { pass: 0, n: 0 }); a.n++; if (v) a.pass++; };
  const overall = {}, slices = {};
  for (const row of rows) {
    for (const [k, v] of Object.entries(row.metrics)) {
      add(overall, k, v);
      for (const s of sliceOf(row)) add((slices[s] ||= {}), k, v);
    }
  }
  return { overall, slices };
}

export const pct = (a) => (a && a.n ? `${Math.round((100 * a.pass) / a.n)}% (${a.pass}/${a.n})` : '–');
// Rough 95% half-width for a pass rate at n samples (the noise floor).
export const noise = (n) => (n ? `±${Math.round(100 / Math.sqrt(n))} pts` : '–');
