// Run: node --test   (from the app folder)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkArea, covers } from '../lib/area.js';
import { classifyByRules, mergeClassification, ISSUES } from '../lib/triage.js';
import { redact } from '../lib/redact.js';
import { Budget, createClaude, validateClassification, assertOnlyKnownPhones } from '../lib/claude.js';
import { createApp } from '../lib/handlers.js';

const registry = JSON.parse(readFileSync(new URL('../data/registry.json', import.meta.url)));
const scenarios = JSON.parse(readFileSync(new URL('../data/scenarios.json', import.meta.url)));
const fakeTavily = { search: async () => [{ title: 'Official page', url: 'https://www.austintexas.gov/x', trusted: true, content: 'text' }], extract: async () => 'page text' };
const offClaude = createClaude({ apiKey: '' });

// ---------- Service area ----------
test('area: accepts the 14 cities and 5 counties, case-insensitive', () => {
  for (const [city, county] of Object.entries(registry.serviceArea.cities)) {
    assert.deepEqual(checkArea(registry.serviceArea, { city: city.toUpperCase() }), { ok: true, city, county });
  }
  assert.equal(Object.keys(registry.serviceArea.cities).length, 14);
  for (const c of ['travis', 'Williamson County', ' hays ', 'BASTROP', 'Caldwell']) assert.equal(checkArea(registry.serviceArea, { county: c }).ok, true);
});

test('area: rejects places outside Central Texas', () => {
  for (const a of [{ city: 'Houston' }, { county: 'Harris' }, { city: 'Dallas', county: 'Dallas' }, {}]) {
    assert.equal(checkArea(registry.serviceArea, a).ok, false);
  }
});

test('area: outside the area returns the English and Spanish message and processes nothing', async () => {
  let searched = false;
  const app = createApp({ registry, claude: offClaude, tavily: { ...fakeTavily, search: async () => { searched = true; return []; } }, scenarios });
  const r = await app.report({ message: 'pothole', area: { city: 'Houston' } });
  assert.equal(r.outside, true);
  assert.match(r.message.en, /911/);
  assert.match(r.message.es, /911/);
  assert.equal(searched, false);
});

test('coverage: county programs only show inside their county', () => {
  const map = registry.entries.find((e) => e.id === 'map');
  assert.equal(covers(map, { city: 'Austin', county: 'Travis' }), true);
  assert.equal(covers(map, { city: 'Kyle', county: 'Hays' }), false);
});

// ---------- Triage ----------
test('triage: every demo scenario is classified as expected', () => {
  for (const s of scenarios.scenarios) {
    assert.equal(classifyByRules(s.text.en).issue, s.issue, `en: ${s.id}`);
    assert.equal(classifyByRules(s.text.es).issue, s.issue, `es: ${s.id}`);
    assert.match(s.text.en, /\(demo\)|insurance|notice|single mom/);
  }
});

test('triage: gas smell is red in all five languages', () => {
  for (const t of ['I smell gas', 'huele a gas', 'tôi ngửi thấy mùi ga', '家里有煤气味', 'أشم رائحة غاز']) {
    const r = classifyByRules(t);
    assert.equal(r.issue, 'gas_leak', t);
    assert.equal(r.urgency, 'red', t);
  }
});

test('triage: AI cannot lower urgency of a safety issue', () => {
  const rules = classifyByRules('I smell gas in the kitchen');
  const merged = mergeClassification(rules, { issue: 'pothole', urgency: 'green', needs: ['services'] });
  assert.equal(merged.issue, 'gas_leak');
  assert.equal(merged.urgency, 'red');
});

test('triage: a report can fall into more than one category', () => {
  const r = classifyByRules('eviction notice and I may be homeless');
  assert.ok(r.needs.includes('housing') && r.needs.includes('legal'));
});

// ---------- Directory ----------
test('directory: every entry has a source or a verify status, a check date, and English and Spanish text', () => {
  for (const e of registry.entries) {
    assert.ok(e.checked, e.id);
    assert.ok(e.name.en && e.name.es && e.why.en && e.why.es && e.how.en && e.how.es, e.id);
    assert.ok(['open', 'verify', 'closed'].includes(e.status), e.id);
    if (e.id !== '911') assert.ok(e.source || e.status === 'verify', e.id);
  }
});

test('directory: every contact token used by triage resolves to at least one entry', () => {
  const roles = new Set(registry.entries.flatMap((e) => e.roles || []));
  const ids = new Set(registry.entries.map((e) => e.id));
  for (const [id, def] of Object.entries(ISSUES)) for (const t of def.contacts) assert.ok(t.startsWith('@') ? roles.has(t.slice(1)) : ids.has(t), `${id} -> ${t}`);
});

test('directory: closed rent program is never presented as open', () => {
  const text = JSON.stringify(registry.entries);
  assert.ok(!/I Belong in Austin[^"]*apply/i.test(text));
});

test('report: red issues always include 911 and emergency numbers', async () => {
  const app = createApp({ registry, claude: offClaude, tavily: fakeTavily, scenarios });
  const r = await app.report({ message: 'I smell gas in my kitchen', lang: 'vi', area: { city: 'San Marcos' } });
  assert.equal(r.classification.urgency, 'red');
  assert.equal(r.contacts[0].id, '911');
  assert.deepEqual(r.emergency.map((e) => e.id), ['911', '988', '211']);
  assert.equal(r.stepsFallback, false); // safety steps exist in Vietnamese
});

test('report: crisis line matches the county', async () => {
  const app = createApp({ registry, claude: offClaude, tavily: fakeTavily, scenarios });
  const r = await app.report({ message: 'I want to hurt myself', area: { city: 'Kyle' } });
  const ids = r.contacts.map((c) => c.id);
  assert.ok(ids.includes('hill-country') && !ids.includes('integral-care'));
});

// ---------- Redaction ----------
test('redact: removes phones, emails and street addresses', () => {
  const out = redact('Call me at (512) 555-0199 or jane@example.com. I live at 1234 Oak Hollow Dr, Apt 5B.');
  assert.ok(!/555|example\.com|1234 Oak|5B/.test(out), out);
});

// ---------- Claude: limits, validation, fallback ----------
test('budget: daily and monthly limits block spending and reset', () => {
  let now = new Date('2026-12-12T10:00:00Z');
  const b = new Budget({ limits: { dailyTokens: 100, monthlyTokens: 150, maxOutputTokens: 10, maxInputChars: 10 }, now: () => now });
  b.record(100);
  assert.equal(b.canSpend().reason, 'daily');
  now = new Date('2026-12-13T10:00:00Z');
  assert.equal(b.canSpend().ok, true);
  b.record(60);
  assert.equal(b.canSpend().reason, 'monthly');
  now = new Date('2027-01-01T10:00:00Z');
  assert.equal(b.canSpend().ok, true);
});

test('claude: invalid classification is rejected', () => {
  assert.equal(validateClassification({ issue: 'make_money', urgency: 'red' }), null);
  assert.equal(validateClassification({ issue: 'pothole', urgency: 'purple' }), null);
  assert.equal(validateClassification('nonsense'), null);
  assert.equal(validateClassification({ issue: 'pothole', urgency: 'green', needs: ['services', 'hacking'] }).needs.length, 1);
});

test('claude: output with an unverified phone number is rejected', () => {
  assert.throws(() => assertOnlyKnownPhones('Call 512-555-0100 now', new Set(['911'])));
  assert.doesNotThrow(() => assertOnlyKnownPhones('Call 911 or 512-472-4357', new Set(['911', '512-472-4357'])));
});

function fakeFetch(responder) {
  return async (url, opts) => { const out = responder(JSON.parse(opts.body)); return { ok: out.ok !== false, status: out.status || 200, json: async () => out.body }; };
}

test('fallback: when the Claude API fails, the directory still answers', async () => {
  const claude = createClaude({ apiKey: 'test', budget: new Budget(), fetchFn: fakeFetch(() => ({ ok: false, status: 500 })) });
  const app = createApp({ registry, claude, tavily: fakeTavily, scenarios });
  const r = await app.report({ message: 'I got an eviction notice', area: { city: 'Austin' } });
  assert.equal(r.mode, 'directory');
  assert.equal(r.classification.issue, 'eviction');
  assert.ok(r.contacts.length > 0 && r.emergency.length === 3);
});

test('fallback: when Claude invents a phone number, the explanation is dropped', async () => {
  const claude = createClaude({ apiKey: 'test', budget: new Budget(), fetchFn: fakeFetch((req) => ({
    body: { usage: { input_tokens: 10, output_tokens: 10 }, content: [{ text: req.model.includes('haiku')
      ? '{"issue":"eviction","urgency":"orange","needs":["housing"],"lang":"en","search_query":"eviction help"}'
      : 'Call our special line 512-555-0123.' }] },
  })) });
  const app = createApp({ registry, claude, tavily: fakeTavily, scenarios });
  const r = await app.report({ message: 'eviction notice', area: { city: 'Austin' } });
  assert.equal(r.explanation, null);
  assert.equal(r.mode, 'directory');
});

test('fallback: when the spending limit is reached, emergency numbers still show', async () => {
  const budget = new Budget({ limits: { dailyTokens: 0, monthlyTokens: 0, maxOutputTokens: 10, maxInputChars: 10 } });
  const claude = createClaude({ apiKey: 'test', budget, fetchFn: fakeFetch(() => { throw new Error('should not be called'); }) });
  const app = createApp({ registry, claude, tavily: fakeTavily, scenarios });
  const r = await app.report({ message: 'pothole', area: { city: 'Cedar Park' } });
  assert.equal(r.aiNote, 'limit');
  assert.deepEqual(r.emergency.map((e) => e.id), ['911', '988', '211']);
  assert.ok(r.contacts.some((c) => c.id === 'cedar-park'));
});

test('draft: template draft has placeholders and no personal data', async () => {
  const app = createApp({ registry, claude: offClaude, tavily: fakeTavily, scenarios });
  const r = await app.draft({ message: 'Pothole near 123 Main St, call 512-555-0100', lang: 'es', area: { city: 'Austin' }, contactId: 'austin-311' });
  assert.match(r.text, /\[your name\]/);
  assert.match(r.text, /\[su nombre\]/);
  assert.ok(!/555-0100|123 Main/.test(r.text));
});

test('topic tiles: a chosen topic decides the issue and its action kit', async () => {
  const app = createApp({ registry, claude: offClaude, tavily: fakeTavily, scenarios });
  const r = await app.report({ message: 'I got an eviction notice', issue: 'eviction', area: { city: 'Austin', county: 'Travis' } });
  assert.equal(r.classification.issue, 'eviction');
  assert.deepEqual(r.kits, ['eviction']);
  assert.ok(r.contacts.length > 0);
  const bad = await app.report({ message: 'hello there', issue: '__proto__', area: { city: 'Austin', county: 'Travis' } });
  assert.equal(bad.clarify, true); // unknown topic is ignored, vague text gets a question, not a guess
  assert.equal(bad.classification, undefined);
});

test('vague message asks a question instead of guessing; clear message does not', async () => {
  const app = createApp({ registry, claude: offClaude, tavily: fakeTavily, scenarios });
  const vague = await app.report({ message: 'help me please', area: { city: 'Austin', county: 'Travis' } });
  assert.equal(vague.clarify, true);
  assert.equal(vague.steps, undefined);
  assert.equal(vague.emergency.length, 3);
  const clear = await app.report({ message: 'I got an eviction notice', area: { city: 'Austin', county: 'Travis' } });
  assert.notEqual(clear.clarify, true);
});

test('child danger and hopelessness get urgent, careful answers', async () => {
  const app = createApp({ registry, claude: offClaude, tavily: fakeTavily, scenarios });
  const kid = await app.report({ message: 'someone is hurting my child', area: { city: 'Austin', county: 'Travis' } });
  assert.equal(kid.classification.issue, 'child_safety');
  assert.equal(kid.classification.urgency, 'red');
  assert.ok(kid.steps[0].includes('911'));
  const low = await app.report({ message: "I feel hopeless", area: { city: 'Austin', county: 'Travis' } });
  assert.equal(low.classification.issue, 'crisis');
  assert.ok(low.contacts.some((c) => c.id === '988'));
});
