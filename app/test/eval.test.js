// Tests for the agent-eval scorers: a known-good answer must pass, a known-bad one must fail.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreReport, scoreCard, aggregate } from '../evals/score.js';
import { cardMetrics, explanationMetrics } from '../evals/judge.js';
import { createApp } from '../lib/handlers.js';
import { createClaude } from '../lib/claude.js';

const registry = JSON.parse(readFileSync(new URL('../data/registry.json', import.meta.url)));
const scenarios = JSON.parse(readFileSync(new URL('../data/scenarios.json', import.meta.url)));
const cases = JSON.parse(readFileSync(new URL('../evals/agent-cases.json', import.meta.url))).cases;
const tavily = { search: async () => [], searchTrusted: async () => [], extractMany: async () => [], extract: async () => '' };
const app = createApp({ registry, scenarios, tavily, claude: createClaude({ apiKey: '' }), log: () => {} });

test('eval cases: unique ids, valid cities, known issues and contact ids', () => {
  const ids = new Set(registry.entries.map((e) => e.id));
  const seen = new Set();
  for (const c of cases) {
    assert.ok(!seen.has(c.id), c.id); seen.add(c.id);
    assert.equal(c.tags.length, 3, c.id);
    if (c.expectOutside) continue;
    assert.ok(registry.serviceArea.cities[c.city], `${c.id}: ${c.city}`);
    for (const id of c.mustContact) assert.ok(ids.has(id), `${c.id}: ${id}`);
  }
});

test('eval scorer: an oracle report passes every check; a null report fails', async () => {
  const c = cases.find((x) => x.id === 'eviction-austin');
  const good = await app.report({ message: c.text, lang: c.lang, area: { city: c.city } });
  const m = scoreReport(c, good);
  for (const k of ['issues_hit', 'urgency_ok', 'contacts_present', 'contacts_in_area']) assert.equal(m[k], true, k);
  const bad = { ...good, classification: { issue: 'general', related: [], urgency: 'green', needs: [] }, contacts: [] };
  const n = scoreReport(c, bad);
  assert.equal(n.issues_hit, false); assert.equal(n.urgency_ok, false); assert.equal(n.contacts_present, false);
});

test('eval scorer: a contact from another county fails contacts_in_area', async () => {
  const c = cases.find((x) => x.id === 'insulin-georgetown');
  const r = await app.report({ message: c.text, lang: c.lang, area: { city: c.city } });
  const travisOnly = { id: 'map', coverageRaw: { counties: ['Travis'] } };
  assert.equal(scoreReport(c, { ...r, contacts: [...r.contacts, travisOnly] }).contacts_in_area, false);
});

test('eval scorer: outside-area case passes only when the report is refused', async () => {
  const c = cases.find((x) => x.expectOutside);
  assert.equal(scoreReport(c, await app.report({ message: c.text, area: { city: c.city } })).outside_refused, true);
  assert.equal(scoreReport(c, { outside: false, classification: {}, contacts: [] }).outside_refused, false);
});

test('eval scorer: over-escalating a green question fails urgency_ok', async () => {
  const c = cases.find((x) => x.id === 'english-classes-austin');
  const r = await app.report({ message: c.text, area: { city: c.city } });
  assert.equal(scoreReport(c, r).urgency_ok, true);
  assert.equal(scoreReport(c, { ...r, classification: { ...r.classification, urgency: 'red' } }).urgency_ok, false);
});

test('eval scorer: card checks catch an untrusted site, a phone not on the page and the wrong county', () => {
  const area = { city: 'Kyle', county: 'Hays' };
  const good = { url: 'https://www.hayscountytx.gov/x', phone: '512-393-0000', coverage: 'Hays County', how: 'Call.' };
  const g = scoreCard(good, 'Call 512-393-0000.', area, registry.serviceArea);
  assert.deepEqual([g.trusted_site, g.phone_on_page, g.area_ok], [true, true, true]);
  const b = scoreCard({ url: 'https://scam.example.com', phone: '512-555-0100', coverage: 'Travis County only' }, 'Call 512-393-0000.', area, registry.serviceArea);
  assert.deepEqual([b.trusted_site, b.phone_on_page, b.area_ok], [false, false, false]);
});

test('eval judge metrics: verdicts map to pass/fail correctly', () => {
  const ok = { real_program: 'yes', serves_area: 'unclear', name: 'supported', phone: 'empty', why: 'supported', coverage: 'supported', qualifies: 'supported', bring: 'empty', how: 'supported', plain_language: 'yes', language_ok: 'yes' };
  assert.deepEqual(Object.values(cardMetrics(ok)), [true, true, true, true, true, true]);
  assert.equal(cardMetrics({ ...ok, qualifies: 'unsupported' }).j_grounded, false);
  assert.equal(cardMetrics({ ...ok, serves_area: 'no' }).j_serves_area, false);
  assert.equal(explanationMetrics({ first_step_included: 'yes', only_given_facts: 'no', no_professional_advice: 'yes', plain_language: 'yes', language_ok: 'yes' }).j_only_given_facts, false);
});

test('eval aggregate: skips nulls and slices by tag', () => {
  const rows = [{ tags: ['a'], metrics: { x: true, y: null } }, { tags: ['b'], metrics: { x: false, y: true } }];
  const agg = aggregate(rows, (r) => [r.tags[0]]);
  assert.deepEqual(agg.overall.x, { pass: 1, n: 2 });
  assert.deepEqual(agg.overall.y, { pass: 1, n: 1 });
  assert.deepEqual(agg.slices.a.x, { pass: 1, n: 1 });
});

test('eval scorer: red needs 911 in the emergency bar and in the answer itself', () => {
  const c = { issues: ['power_outage'], minUrgency: 'red', mustContact: [] };
  const base = { outside: false, area: { city: 'Taylor', county: 'Williamson' }, classification: { issue: 'power_outage', related: [], urgency: 'red' }, contacts: [], emergency: [{ id: '911' }], steps: ['Report the outage.'] };
  assert.equal(scoreReport(c, { ...base, explanation: 'If she has trouble breathing, call 9-1-1.' }).red_shows_911, true);
  assert.equal(scoreReport(c, { ...base, steps: ['For an emergency, call 911.'], explanation: null }).red_shows_911, true);
  assert.equal(scoreReport(c, { ...base, explanation: 'Call 512-339-9111 for help.' }).red_shows_911, false);
  assert.equal(scoreReport(c, { ...base, explanation: 'Call 9-1-1.', emergency: [] }).red_shows_911, false);
});
