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

// ---------- Evaluation set (data/evals.json) ----------
const evals = JSON.parse(readFileSync(new URL('../data/evals.json', import.meta.url)));

export function scoreCase(c, r) {
  const order = ['green', 'yellow', 'orange', 'red'];
  const got = [r.issue, ...r.related];
  const miss = [
    ...c.issues.filter((i) => !got.includes(i)),
    ...c.needs.filter((n) => !r.needs.includes(n)).map((n) => `need:${n}`),
  ];
  if (order.indexOf(r.urgency) < order.indexOf(c.minUrgency)) miss.push(`urgency:${r.urgency}`);
  if (c.primary && r.issue !== c.primary) miss.push(`primary:${r.issue}`);
  return miss;
}

test('evals: rule-based triage passes every case in the evaluation set', () => {
  const failures = evals.cases.map((c) => [c.id, scoreCase(c, classifyByRules(c.text))]).filter(([, m]) => m.length);
  assert.deepEqual(failures, []);
});

test('triage: AI can add related issues but never drop ones the rules found', () => {
  const rules = classifyByRules("Eviction notice and my landlord won't fix the heat");
  const merged = mergeClassification(rules, { issue: 'eviction', also: ['bills', 'not_real'], urgency: 'green', needs: [] });
  const all = [merged.issue, ...merged.related];
  assert.ok(all.includes('repairs') && all.includes('bills') && !all.includes('not_real'), JSON.stringify(merged));
  assert.equal(merged.urgency, 'orange');
});

// ---------- Live program finder (lib/live.js) ----------
import { createLiveFinder, validateCard, cleanPage, sameProgram, wrongArea, LIVE } from '../lib/live.js';
import { LimitError } from '../lib/claude.js';
import { QUERIES } from '../lib/triage.js';

const PAGES = {
  'https://www.traviscountytx.gov/repair-help': { title: 'Home Repair Program', text: '# Home Repair Program\nFree repairs for low-income renters and owners. Call [512-854-1234](tel:5128541234).' },
  'https://www.austintexas.gov/code': { title: 'Code complaints', text: 'Report unsafe rentals to Code. Call 3-1-1 or 512-974-2000.' },
  'https://www.trla.org/atc': { title: 'Austin Tenants Council', text: 'Call 512-474-1961.' }, // already in the registry
  'https://evil.example.com/scam': { title: 'Fast cash', text: 'Call 512-555-0000' },   // not a trusted site
};
const goodCard = (over = {}) => ({ is_program: true, name: 'Home Repair Program', phone: '512-854-1234', why: 'Free home repairs.', coverage: 'Travis County', qualifies: 'Low-income residents.', bring: 'Photo ID, proof of income.', how: 'Call to apply.', ...over });

function liveFakes({ claudeOn = true, cards = {}, searchUrls = Object.keys(PAGES), searchFails = false, extractProgram } = {}) {
  const calls = { search: [], extract: 0, claude: 0 };
  const tavily = {
    searchTrusted: async (q) => { calls.search.push(q); if (searchFails) throw new Error('down'); return searchUrls.map((url) => ({ url, title: PAGES[url].title, content: 'Snippet about help. Call 512-555-9999.' })); },
    extractMany: async (urls) => { calls.extract++; return urls.map((url) => ({ url, title: PAGES[url].title, text: PAGES[url].text })); },
  };
  const claude = { enabled: claudeOn, extractPrograms: extractProgram || (async ({ url }) => { calls.claude++; const c = cards[url]; return c ? (Array.isArray(c) ? c : [c]) : []; }) };
  return { tavily, claude, calls };
}
const quiet = () => {};

test('live: keeps a checked card with every field, from a trusted page', async () => {
  const f = liveFakes({ cards: { 'https://www.traviscountytx.gov/repair-help': goodCard() } });
  const r = await createLiveFinder({ registry, ...f, log: quiet }).find({ issueIds: ['repairs'], place: 'Austin Texas', lang: 'en' });
  assert.equal(r.cards.length, 1);
  const c = r.cards[0];
  for (const k of ['name', 'phone', 'why', 'coverage', 'qualifies', 'bring', 'how', 'url', 'checked']) assert.ok(c[k], k);
  assert.equal(c.origin, 'live');
  assert.equal(c.phone, '512-854-1234');
});

test('live: untrusted sites and programs already in the registry are never shown', async () => {
  const f = liveFakes({ cards: Object.fromEntries(Object.keys(PAGES).map((u) => [u, goodCard({ name: PAGES[u].title, phone: null })])) });
  const r = await createLiveFinder({ registry, ...f, log: quiet }).find({ issueIds: ['repairs'], place: 'Austin Texas' });
  const urls = r.cards.map((c) => c.url);
  assert.ok(!urls.some((u) => u.includes('evil.example')), 'untrusted');
  assert.ok(!urls.includes('https://www.trla.org/atc'), 'already verified');
  assert.equal(r.stats.dropped.already_verified, 1);
});

test('live: a phone number not on the page is removed; an invented number in the text drops the card', () => {
  const page = { url: 'https://www.traviscountytx.gov/repair-help', text: PAGES['https://www.traviscountytx.gov/repair-help'].text };
  const ctx = { issue: 'repairs', lang: 'en', today: '2026-12-12' };
  const notes = [];
  const a = validateCard(goodCard({ phone: '512-555-0100' }), page, ctx, notes);
  assert.equal(a.card.phone, null);
  assert.deepEqual(notes, ['phone_not_on_page']);
  assert.equal(validateCard(goodCard({ how: 'Call 512-555-0100 today.' }), page, ctx).drop, 'invented_phone');
  assert.equal(validateCard(goodCard({ how: 'Call 512-854-1234 or 2-1-1.' }), page, ctx).card.how, 'Call 512-854-1234 or 2-1-1.');
});

test('live: pages that are not a program, or have no name, are dropped; missing fields stay empty', () => {
  const page = { url: 'https://www.austintexas.gov/code', text: 'x' };
  const ctx = { issue: 'repairs', lang: 'es', today: '2026-12-12' };
  assert.equal(validateCard({ is_program: false, name: 'News' }, page, ctx).drop, 'not_program');
  assert.equal(validateCard({ is_program: true, name: '' }, page, ctx).drop, 'no_name');
  assert.equal(validateCard({ is_program: true, name: 'Houston ISD Health Services', serves_resident: 'no' }, page, ctx).drop, 'wrong_area');
  const c = validateCard({ is_program: true, name: 'Code Department', phone: null, why: '<b>Help</b>', qualifies: 'null' }, page, ctx).card;
  assert.equal(c.why, 'Help');
  assert.equal(c.qualifies, null);
  assert.equal(c.needsReview, true);
});

test('live: with Claude off, cards are basic (title, link, summary) and never show a phone', async () => {
  const f = liveFakes({ claudeOn: false });
  const r = await createLiveFinder({ registry, ...f, log: quiet }).find({ issueIds: ['repairs'], place: 'Austin Texas' });
  assert.ok(r.cards.length >= 2);
  for (const c of r.cards) { assert.equal(c.extracted, false); assert.equal(c.phone, null); assert.ok(!/555/.test(c.why || ''), c.why); }
  assert.equal(f.calls.extract, 0);
});

test('live: when Claude hits the spending limit, remaining pages fall back to basic cards', async () => {
  const f = liveFakes({ extractProgram: async () => { throw new LimitError('daily'); } });
  const r = await createLiveFinder({ registry, ...f, log: quiet }).find({ issueIds: ['repairs'], place: 'Austin Texas' });
  assert.ok(r.cards.length > 0 && r.cards.every((c) => !c.extracted));
  assert.equal(r.stats.mode, 'basic');
});

test('live: results are cached for 24 hours, then looked up again', async () => {
  let now = new Date('2026-12-12T10:00:00Z');
  const f = liveFakes({ cards: { 'https://www.traviscountytx.gov/repair-help': goodCard() } });
  const finder = createLiveFinder({ registry, ...f, now: () => now, log: quiet });
  await finder.find({ issueIds: ['repairs'], place: 'Austin Texas' });
  const second = await finder.find({ issueIds: ['repairs'], place: 'Austin Texas' });
  assert.equal(second.cached, true);
  assert.equal(f.calls.search.length, 1);
  now = new Date(now.getTime() + LIVE.ttlMs + 1);
  assert.equal((await finder.find({ issueIds: ['repairs'], place: 'Austin Texas' })).cached, false);
  assert.equal(f.calls.search.length, 2);
});

test('live: when Tavily fails, it returns no cards, does not throw and does not cache', async () => {
  const f = liveFakes({ searchFails: true });
  const finder = createLiveFinder({ registry, ...f, log: quiet });
  const r = await finder.find({ issueIds: ['repairs'], place: 'Austin Texas' });
  assert.deepEqual(r.cards, []);
  await finder.find({ issueIds: ['repairs'], place: 'Austin Texas' });
  assert.equal(f.calls.search.length, 2);
});

test('live: Tavily gets fixed search phrases plus the city, never resident text; outside the area nothing runs', async () => {
  const f = liveFakes();
  const app = createApp({ registry, claude: offClaude, tavily: { ...fakeTavily, ...f.tavily }, scenarios, log: quiet });
  await app.live({ issueIds: ['repairs', 'eviction', 'not_an_issue'], area: { city: 'Austin' }, message: 'my name is Jane at 12 Oak St' });
  assert.deepEqual(f.calls.search.sort(), [`${QUERIES.eviction} Austin Texas`, `${QUERIES.repairs} Austin Texas`]);
  const out = await app.live({ issueIds: ['repairs'], area: { city: 'Houston' } });
  assert.equal(out.outside, true);
  assert.equal(f.calls.search.length, 2);
});

test('live: cleanPage keeps phone link text and drops images and link targets', () => {
  assert.equal(cleanPage('![logo](x.png) Call [512-854-1234](tel:5128541234) **now**'), 'Call 512-854-1234 now');
});

test('live: programs already in the registry are dropped by name, even from a different page', async () => {
  assert.ok(sameProgram('Texas RioGrande Legal Aid (TRLA)', 'Texas RioGrande Legal Aid (free lawyers)'));
  assert.ok(sameProgram('Customer Assistance Program (CAP)', 'Utility bill discount (Customer Assistance Program)'));
  assert.ok(!sameProgram('Home Repair Program', 'Texas RioGrande Legal Aid (free lawyers)'));
  const f = liveFakes({ cards: { 'https://www.austintexas.gov/code': [
    goodCard({ name: 'Texas RioGrande Legal Aid (TRLA)', phone: null }),
    goodCard({ name: 'Code Department', phone: null }),
    goodCard({ name: 'Code Department', phone: null }),
  ] } });
  const r = await createLiveFinder({ registry, ...f, log: quiet }).find({ issueIds: ['repairs'], place: 'Austin Texas' });
  const extracted = r.cards.filter((c) => c.extracted).map((c) => c.name);
  assert.deepEqual(extracted, ['Code Department']);
  assert.equal(r.stats.dropped.duplicate, 1);
});

test('live: with Claude on, a page Tavily could not read is dropped instead of shown as a bare link', async () => {
  const f = liveFakes({ cards: { 'https://www.traviscountytx.gov/repair-help': goodCard() } });
  f.tavily.extractMany = async (urls) => urls.filter((u) => u.includes('traviscounty')).map((url) => ({ url, title: '', text: PAGES[url].text }));
  const r = await createLiveFinder({ registry, ...f, log: quiet }).find({ issueIds: ['repairs'], place: 'Austin Texas' });
  assert.deepEqual(r.cards.map((c) => c.name), ['Home Repair Program']);
  assert.ok(r.stats.dropped.unreadable >= 1);
});

test('live: pages for government staff (employee benefit guides, HR, careers) are skipped', async () => {
  const staff = 'https://www.georgetowntexas.gov/2025%20Benefit%20Guide%20Final%20Final.pdf';
  PAGES[staff] = { title: '2025 Benefit Guide', text: 'Via Benefits helps you compare plans.' };
  PAGES['https://www.wilcotx.gov/hr/jobs'] = { title: 'Careers', text: 'Apply for jobs.' };
  try {
    const f = liveFakes({ searchUrls: [staff, 'https://www.wilcotx.gov/hr/jobs', 'https://www.traviscountytx.gov/repair-help'], cards: { [staff]: goodCard({ name: 'Via Benefits', phone: null }), 'https://www.traviscountytx.gov/repair-help': goodCard() } });
    const r = await createLiveFinder({ registry, ...f, log: quiet }).find({ issueIds: ['prescription'], place: 'Georgetown Texas' });
    assert.deepEqual(r.cards.map((c) => c.name), ['Home Repair Program']);
    assert.equal(r.stats.dropped.staff_only, 2);
  } finally { delete PAGES[staff]; delete PAGES['https://www.wilcotx.gov/hr/jobs']; }
});

test('claude: a cut-off reply (max_tokens) is treated as a failure, and JSON calls send a schema with Haiku thinking off', async () => {
  const bodies = [];
  const claude = createClaude({ apiKey: 'test', budget: new Budget(), fetchFn: async (url, opts) => {
    const req = JSON.parse(opts.body); bodies.push(req);
    return { ok: true, status: 200, json: async () => ({ stop_reason: 'max_tokens', usage: {}, content: [{ type: 'text', text: '{"issue":"evic' }] }) };
  } });
  await assert.rejects(claude.classify('eviction notice'), /cut off/);
  assert.equal(bodies[0].output_config.format.type, 'json_schema');
  assert.deepEqual(bodies[0].thinking, { type: 'disabled' });
  const app = createApp({ registry, claude, tavily: fakeTavily, scenarios, log: () => {} });
  const r = await app.report({ message: 'eviction notice', area: { city: 'Austin' } });
  assert.equal(r.mode, 'directory');
  assert.equal(r.classification.issue, 'eviction');
});

test('live: a card for another county is not shown; statewide and own-area cards are', () => {
  const sa = registry.serviceArea, kyle = { city: 'Kyle', county: 'Hays' };
  assert.equal(wrongArea('Travis County only', kyle, sa), true);
  assert.equal(wrongArea('Austin', kyle, sa), true);
  assert.equal(wrongArea('Hays and Travis counties', kyle, sa), false);
  assert.equal(wrongArea('Statewide Texas', kyle, sa), false);
  assert.equal(wrongArea(null, kyle, sa), false);
  assert.equal(wrongArea('Cedar Park', { city: 'Georgetown', county: 'Williamson' }, sa), false); // same county
});

test('live: numbers from the checked list (like the 2-1-1 backup line) are not shown as a new program', async () => {
  const f = liveFakes({ cards: { 'https://www.austintexas.gov/code': goodCard({ name: 'Some Hotline', phone: '512-974-2000' }) } });
  PAGES['https://www.austintexas.gov/code'].text += ' Or call 877-541-7905.';
  f.claude.extractPrograms = async ({ url }) => url.includes('/code') ? [goodCard({ name: 'Some Hotline', phone: '877-541-7905' })] : [];
  try {
    const r = await createLiveFinder({ registry, ...f, log: quiet }).find({ issueIds: ['repairs'], place: 'Austin Texas' });
    assert.ok(!r.cards.some((c) => c.name === 'Some Hotline'));
  } finally { PAGES['https://www.austintexas.gov/code'].text = PAGES['https://www.austintexas.gov/code'].text.replace(' Or call 877-541-7905.', ''); }
});

test('live: basic cards (Claude off) are also checked for the wrong county, using title and summary', async () => {
  const url = 'https://www.traviscountytx.gov/assistance';
  PAGES[url] = { title: 'Apply for Assistance | Travis County, Texas', text: '' };
  try {
    const f = liveFakes({ claudeOn: false, searchUrls: [url, 'https://www.austintexas.gov/code'] });
    const r = await createLiveFinder({ registry, ...f, log: quiet }).find({ issueIds: ['bills'], place: 'Kyle Texas', area: { city: 'Kyle', county: 'Hays' } });
    assert.ok(!r.cards.some((c) => c.url === url));
    assert.equal(r.stats.dropped.wrong_area, 1);
  } finally { delete PAGES[url]; }
});

test('safety floor: every red report has a call-911 step, in the resident language', async () => {
  const { createApp } = await import('../lib/handlers.js');
  const reg = JSON.parse((await import('node:fs')).readFileSync(new URL('../data/registry.json', import.meta.url), 'utf8'));
  const app = createApp({ registry: reg, claude: { enabled: false }, tavily: { search: async () => [] }, scenarios: [], liveCachePath: null, log: () => {} });
  const r = await app.report({ message: 'The power is out and my mom uses an oxygen machine.', area: { city: 'Taylor' }, lang: 'es' });
  if (r.classification.urgency === 'red') assert.ok(r.steps.some((t) => /911/.test(t)), JSON.stringify(r.steps));
  const crisis = await app.report({ message: 'My son says he wants to kill himself.', area: { city: 'Kyle' } });
  assert.equal(crisis.classification.urgency, 'red');
  assert.ok(crisis.steps.some((t) => /911|9-1-1|988/.test(t)));
});

test('triage: the AI cannot add child_safety unless the words say a child is in danger', () => {
  const rules = classifyByRules('I got an eviction notice and I have two kids');
  const merged = mergeClassification(rules, { issue: 'eviction', also: ['child_safety'], urgency: 'orange', needs: [] });
  assert.ok(![merged.issue, ...merged.related].includes('child_safety'));
  assert.notEqual(merged.urgency, 'red');
});
