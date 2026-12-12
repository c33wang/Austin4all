// Run the triage evaluation set (data/evals.json).
//   node scripts/eval.js                               rules only (same as the unit test)
//   node --env-file=.env scripts/eval.js --live        rules + real Claude, as the app runs
// Prints one line per case and a score. Uses about 12 small Claude calls with --live.
import { readFileSync } from 'node:fs';
import { classifyByRules, mergeClassification, URGENCY_ORDER } from '../lib/triage.js';
import { createClaude, Budget } from '../lib/claude.js';
import { redact } from '../lib/redact.js';

const live = process.argv.includes('--live');
const evals = JSON.parse(readFileSync(new URL('../data/evals.json', import.meta.url)));
const claude = live ? createClaude({ budget: new Budget() }) : null;
if (live && !claude.enabled) { console.error('Set ANTHROPIC_API_KEY (node --env-file=.env scripts/eval.js --live)'); process.exit(1); }

function score(c, r) {
  const got = [r.issue, ...r.related];
  const miss = [...c.issues.filter((i) => !got.includes(i)), ...c.needs.filter((n) => !r.needs.includes(n)).map((n) => `need:${n}`)];
  if (URGENCY_ORDER.indexOf(r.urgency) < URGENCY_ORDER.indexOf(c.minUrgency)) miss.push(`urgency:${r.urgency}`);
  if (c.primary && r.issue !== c.primary) miss.push(`primary:${r.issue}`);
  return miss;
}

let pass = 0, aiFailures = 0;
for (const c of evals.cases) {
  const rules = classifyByRules(c.text);
  let r = rules, note = '';
  if (live) {
    try { const ai = await claude.classify(redact(c.text)); if (!ai) { aiFailures++; note = ' (AI reply invalid, rules used)'; } r = mergeClassification(rules, ai); }
    catch (e) { aiFailures++; note = ` (AI error: ${e.message})`; }
  }
  const miss = score(c, r);
  if (!miss.length) pass++;
  console.log(`${miss.length ? 'FAIL' : 'ok  '} ${c.id.padEnd(22)} ${[r.issue, ...r.related].join(',')} ${r.urgency}${miss.length ? '  missing ' + miss.join(' ') : ''}${note}`);
}
console.log(`\n${live ? 'rules + Claude' : 'rules only'}: ${pass}/${evals.cases.length} passed${live ? `, ${aiFailures} AI failures` : ''}`);
process.exit(pass === evals.cases.length ? 0 : 1);
