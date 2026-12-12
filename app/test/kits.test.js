import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS, TEMPLATES, FIELDS, kitsForIssues } from '../data/kits.js';
import { ISSUES } from '../lib/triage.js';

const LANGS = ['en', 'es'];

test('every kit issue is a real triage issue', () => {
  for (const [id, kit] of Object.entries(KITS)) for (const i of kit.issues) assert.ok(ISSUES[i], `${id}: unknown issue ${i}`);
});

test('every text has English and Spanish', () => {
  const need = (v, where) => LANGS.forEach((l) => assert.ok(typeof v?.[l] === 'string' && v[l].trim(), `${where} missing ${l}`));
  for (const [id, kit] of Object.entries(KITS)) {
    need(kit.title, `${id}.title`); need(kit.intro, `${id}.intro`); need(kit.script, `${id}.script`);
    kit.timeline.forEach((x, i) => need(x, `${id}.timeline[${i}]`));
    kit.dont.forEach((x, i) => need(x, `${id}.dont[${i}]`));
    assert.ok(kit.stages?.length >= 3, `${id}: needs progress stages`);
    kit.stages.forEach((x, i) => need(x, `${id}.stages[${i}]`));
    kit.checklist.forEach((g, gi) => { need(g.group, `${id}.group[${gi}]`); g.items.forEach((x, i) => need(x, `${id}.group[${gi}][${i}]`)); });
    for (const t of kit.templates) assert.ok(TEMPLATES[t], `${id}: unknown template ${t}`);
  }
  for (const [id, t] of Object.entries(TEMPLATES)) { need(t.title, `${id}.title`); need(t.help, `${id}.help`); need(t.body, `${id}.body`); }
  for (const [id, f] of Object.entries(FIELDS)) need(f, `field ${id}`);
});

test('template placeholders match their fields, in both languages', () => {
  for (const [id, t] of Object.entries(TEMPLATES)) {
    for (const f of t.fields) assert.ok(FIELDS[f], `${id}: unknown field ${f}`);
    for (const l of LANGS) {
      const used = new Set([...t.body[l].matchAll(/\[\[(\w+)\]\]/g)].map((m) => m[1]).filter((x) => x !== 'today'));
      for (const u of used) assert.ok(t.fields.includes(u), `${id}/${l}: [[${u}]] is not in fields`);
      for (const f of t.fields) assert.ok(used.has(f), `${id}/${l}: field ${f} is never used`);
    }
  }
});

test('kits are chosen by issue, at most two', () => {
  assert.deepEqual(kitsForIssues(['eviction']), ['eviction']);
  assert.deepEqual(kitsForIssues(['eviction', 'homeless_risk', 'food']), ['eviction', 'rent_help']);
  assert.deepEqual(kitsForIssues(['unsafe_structure']), ['repairs']);
  assert.deepEqual(kitsForIssues(['gas_leak']), []);
});

test('the work topic has its own guide', () => {
  assert.deepEqual(kitsForIssues(['work']), ['work']);
  assert.ok(KITS.work.templates.includes('workprofile'));
});

test('the pets topic has a guide and a verified contact', async () => {
  assert.deepEqual(kitsForIssues(['pets']), ['pets']);
  const { default: reg } = await import('../data/registry.json', { with: { type: 'json' } });
  const e = reg.entries.find((x) => x.roles?.includes('pets'));
  assert.ok(e && e.source && e.phone);
});
