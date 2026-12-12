// Request handlers, kept separate from the HTTP server so tests can inject fakes.
import { createHash } from 'node:crypto';
import { checkArea, covers, OUTSIDE_AREA } from './area.js';
import { classifyByRules, mergeClassification, stepsFor, ISSUES } from './triage.js';
import { redact } from './redact.js';
import { LimitError, SearchError, PHONE_RE } from './claude.js';
import { buildQuery } from './tavily.js';

const QUERIES = {
  gas_leak: 'gas leak what to do emergency', domestic_violence: 'domestic violence hotline emergency shelter', crisis: 'mental health crisis line', flood_danger: 'flood safety turn around dont drown',
  downed_line: 'report downed power line', eviction: 'eviction help tenant rights legal aid', homeless_risk: 'emergency shelter families rent assistance',
  shutoff: 'utility shutoff help bill assistance', prescription: 'uninsured prescription help low cost clinic', creek_pollution: 'report creek pollution dead fish',
  storm_drain: 'report blocked storm drain', unsafe_structure: 'report unsafe building code compliance', pothole: 'report pothole city',
  power_outage: 'report power outage', water_problem: 'report water main break sewer', food: 'free food pantry SNAP help',
  bills: 'utility bill assistance discount', health_general: 'low cost clinic uninsured', legal_general: 'free legal aid low income',
  work: 'free job help English classes adults', transit: 'reduced bus fare low income', general: 'help for low income residents',
};

export function createApp({ registry, zips, claude, tavily, scenarios }) {
  const byId = new Map(registry.entries.map((e) => [e.id, e]));

  // Every phone number the app is allowed to show: registry fields and texts.
  const allowedPhones = new Set();
  for (const e of registry.entries) {
    if (e.phone) allowedPhones.add(e.phone);
    for (const f of ['why', 'how', 'qualifies']) for (const v of Object.values(e[f] || {})) (v.match(PHONE_RE) || []).forEach((p) => allowedPhones.add(p));
  }
  ['911', '988', '211', '311'].forEach((p) => allowedPhones.add(p));

  const pick = (field, lang) => (field ? field[lang] ?? field.en : '');
  function localize(e, lang) {
    return {
      id: e.id, provider: e.provider, phone: e.phone, url: e.url, source: e.source, checked: e.checked, status: e.status,
      coverageRaw: e.coverage,
      coverage: e.coverage.all ? 'all' : [...(e.coverage.counties || []).map((c) => `${c} County`), ...(e.coverage.cities || [])].join(', '),
      name: pick(e.name, lang), why: pick(e.why, lang), qualifies: pick(e.qualifies, lang), bring: pick(e.bring, lang), how: pick(e.how, lang),
      translated: lang !== 'en' && Boolean(e.why?.[lang]), needsReview: lang !== 'en',
    };
  }

  function resolveContacts(issueIds, area, lang) {
    const out = [];
    const push = (e) => { if (e && covers(e, area) && !out.includes(e)) out.push(e); };
    for (const id of issueIds) {
      for (const token of ISSUES[id].contacts) {
        if (token.startsWith('@')) registry.entries.filter((e) => e.roles?.includes(token.slice(1))).forEach(push);
        else push(byId.get(token));
      }
    }
    if (!out.length) push(byId.get('211'));
    return out.slice(0, 7).map((e) => localize(e, lang));
  }

  const emergency = (lang) => ['911', '988', '211'].map((id) => localize(byId.get(id), lang));

  async function report({ message = '', lang = 'en', area = {} } = {}) {
    message = String(message).slice(0, 2000);
    // Safety rules run first, before the ZIP gate, so danger steps never wait on a ZIP.
    const rules = classifyByRules(message);
    const where = checkArea(registry.serviceArea, zips, area);
    if (!where.ok) {
      // Outside the area: friendly message, nothing processed or saved.
      if (!where.invalid && !where.ask) return { outside: true, message: OUTSIDE_AREA, emergency: emergency(lang) };
      // ZIP missing or county unclear: ask, with no search and no AI call. Red issues still get their steps.
      const safety = rules.urgency === 'red' ? { classification: rules, steps: stepsFor(rules.issue, lang).steps } : {};
      return { ...(where.ask ? { askCounty: where.ask, zip: where.zip } : { needZip: true }), ...safety, emergency: emergency(lang) };
    }

    let classification = rules, ai = null, aiNote = null, mode = claude.enabled ? 'ai' : 'directory';
    const clean = redact(message);

    if (claude.enabled) {
      try { ai = await claude.classify(clean); if (!ai) aiNote = 'invalid'; }
      catch (e) { aiNote = e instanceof LimitError ? 'limit' : 'error'; mode = 'directory'; }
      classification = mergeClassification(rules, ai);
    }

    const { issue, related } = classification;
    const { steps, fallback: stepsFallback } = stepsFor(issue, lang);
    const contacts = resolveContacts([issue, ...related], where, lang);
    const answerLang = ai?.lang || lang;

    let sources = [], explanation = null;
    // The research agent writes English and Spanish only; other languages get the translated rule steps and directory.
    if (mode === 'ai' && !['en', 'es'].includes(answerLang)) { mode = 'directory'; aiNote = 'language'; }
    if (mode === 'ai') {
      try {
        const r = await claude.agent({
          redactedText: clean, lang: answerLang, area: where, needs: classification.needs, steps, contacts, allowedPhones,
          search: (need, scope, reach) => tavily.search(buildQuery(need, where, reach), { scope }),
        });
        explanation = r.text; sources = r.sources;
      } catch (e) {
        aiNote = e instanceof LimitError ? 'limit' : e instanceof SearchError ? 'search' : 'rejected';
        console.warn(`agent ${aiNote}: ${e.message}`);
        if (process.env.DEBUG_AGENT) console.warn(`searches=${e.searches}\n${e.text}`);
        mode = 'directory';
      }
    }
    if (mode === 'directory' && aiNote !== 'search') {
      const place = where.city ? `${where.city} Texas` : `${where.county} County Texas`;
      try { sources = await tavily.search(`${QUERIES[issue]} ${place}`); } catch {}
    }
    const seen = new Set();
    sources = sources.filter((x) => !seen.has(x.url) && seen.add(x.url)).slice(0, 8);

    return {
      outside: false, area: where, mode, aiNote,
      classification: { ...classification, needsLabels: classification.needs },
      steps, stepsFallback, contacts, explanation,
      sources: sources.map((x) => ({ title: x.title, url: x.url, trusted: x.trusted, tier: x.tier })),
      emergency: emergency(lang),
    };
  }

  async function draft({ message = '', lang = 'en', area = {}, contactId } = {}) {
    const where = checkArea(registry.serviceArea, zips, area);
    if (!where.ok) return { outside: true, message: OUTSIDE_AREA };
    const contact = byId.get(contactId) || byId.get('211');
    const clean = redact(String(message).slice(0, 2000));
    if (claude.enabled) {
      try {
        return { mode: 'ai', contact: localize(contact, lang), text: await claude.draft({ redactedText: clean, lang, contact, allowedPhones }) };
      } catch {}
    }
    return { mode: 'template', contact: localize(contact, lang), text: templateDraft(clean, contact, where, lang) };
  }

  function templateDraft(text, contact, where, lang) {
    const place = where.city || `${where.county} County`;
    const en = `Hello ${contact.name.en},\n\nI live in ${place}. I need help with this problem:\n"${text}"\n\nCould you tell me what I should do next and what documents I need?\n\nName: [your name]\nBest way to reach me: [your phone or email]\nLocation: [nearest cross streets]\n\nThank you.`;
    if (lang !== 'es') return en;
    const es = `Hola ${contact.name.es || contact.name.en}:\n\nVivo en ${place}. Necesito ayuda con este problema:\n"${text}"\n\n¿Me pueden decir qué debo hacer y qué documentos necesito?\n\nNombre: [su nombre]\nCómo contactarme: [su teléfono o correo]\nLugar: [calles más cercanas]\n\nGracias.`;
    return `${en}\n---\n${es}`;
  }

  async function freshness(store = {}) {
    const urls = [...new Set(registry.entries.map((e) => e.source).filter(Boolean))];
    const checks = [];
    for (let i = 0; i < urls.length; i += 6) {
      checks.push(...await Promise.all(urls.slice(i, i + 6).map(async (url) => {
        try {
          const text = await tavily.extract(url);
          const hash = createHash('sha256').update(text).digest('hex').slice(0, 16);
          const prev = store[url];
          const status = !prev ? 'baseline' : prev.hash === hash ? 'unchanged' : 'changed';
          store[url] = { hash, checkedAt: new Date().toISOString() };
          return { url, status };
        } catch (e) { return { url, status: 'error', error: String(e.message).slice(0, 160) }; }
      })));
    }
    return { checkedAt: new Date().toISOString(), checks, store };
  }

  return {
    report, draft, freshness, allowedPhones,
    area: (input = {}) => checkArea(registry.serviceArea, zips, input),
    directory: (lang = 'en') => ({ lastChecked: registry.lastChecked, serviceArea: registry.serviceArea, todo: registry.todo, entries: registry.entries.map((e) => localize(e, lang)) }),
    scenarios: () => scenarios,
  };
}
