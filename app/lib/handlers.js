// Request handlers, kept separate from the HTTP server so tests can inject fakes.
import { createHash } from 'node:crypto';
import { checkArea, covers, OUTSIDE_AREA } from './area.js';
import { classifyByRules, mergeClassification, stepsFor, ISSUES } from './triage.js';
import { redact } from './redact.js';
import { LimitError } from './claude.js';
import { kitsForIssues } from '../data/kits.js';

const PHONE_RE = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\b\d-\d-\d\b|\b(?:911|988)\b/g;

const QUERIES = {
  gas_leak: 'gas leak what to do emergency', crisis: 'mental health crisis line', flood_danger: 'flood safety turn around dont drown',
  downed_line: 'report downed power line', eviction: 'eviction help tenant rights legal aid', homeless_risk: 'emergency shelter families rent assistance',
  shutoff: 'utility shutoff help bill assistance', prescription: 'uninsured prescription help low cost clinic', creek_pollution: 'report creek pollution dead fish',
  storm_drain: 'report blocked storm drain', unsafe_structure: 'report unsafe building code compliance', pothole: 'report pothole city',
  power_outage: 'report power outage', water_problem: 'report water main break sewer', food: 'free food pantry SNAP help',
  bills: 'utility bill assistance discount', health_general: 'low cost clinic uninsured', legal_general: 'free legal aid low income',
  work: 'free job help English classes adults', transit: 'reduced bus fare low income', general: 'help for low income residents',
};

export function createApp({ registry, claude, tavily, scenarios }) {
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
      coverageRaw: e.coverage, needs: e.needs || [],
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

  async function report({ message = '', lang = 'en', area = {}, issue: picked = '' } = {}) {
    message = String(message).slice(0, 2000);
    const where = checkArea(registry.serviceArea, area);
    // Outside the area: friendly message, nothing processed or saved.
    if (!where.ok) return { outside: true, message: OUTSIDE_AREA, emergency: emergency(lang) };

    // A resident can tap a topic instead of typing. Then the topic decides, not keyword matching.
    const chosen = typeof picked === 'string' && Object.hasOwn(ISSUES, picked) ? picked : '';
    const rules = chosen ? { issue: chosen, related: [], needs: [...ISSUES[chosen].needs], urgency: ISSUES[chosen].urgency } : classifyByRules(message);
    let classification = rules, ai = null, aiNote = null, mode = claude.enabled ? 'ai' : 'directory';
    const clean = redact(message);

    if (claude.enabled && !chosen) {
      try { ai = await claude.classify(clean); if (!ai) aiNote = 'invalid'; }
      catch (e) { aiNote = e instanceof LimitError ? 'limit' : 'error'; mode = 'directory'; }
      classification = mergeClassification(rules, ai);
    }

    // Nothing matched and the AI (if any) has no specific answer: ask, don't guess a topic.
    if (!chosen && classification.issue === 'general' && !classification.related.length) {
      return { outside: false, area: where, clarify: true, mode, aiNote, emergency: emergency(lang) };
    }

    const { issue, related } = classification;
    const { steps, fallback: stepsFallback } = stepsFor(issue, lang);
    const contacts = resolveContacts([issue, ...related], where, lang);
    const place = where.city ? `${where.city} Texas` : `${where.county} County Texas`;

    let sources = [];
    try { sources = (await tavily.search(`${ai?.search_query || QUERIES[issue]} ${place}`)).slice(0, 5); } catch {}

    let explanation = null;
    if (mode === 'ai') {
      try {
        explanation = await claude.explain({ redactedText: clean, lang: ai?.lang || lang, steps, contacts, sources, allowedPhones });
      } catch (e) { aiNote = e instanceof LimitError ? 'limit' : 'error'; mode = 'directory'; }
    }

    return {
      outside: false, area: where, mode, aiNote,
      classification: { ...classification, needsLabels: classification.needs },
      steps, stepsFallback, contacts, explanation, kits: kitsForIssues([issue, ...related]),
      sources: sources.map((s) => ({ title: s.title, url: s.url, trusted: s.trusted })),
      emergency: emergency(lang),
    };
  }

  async function draft({ message = '', lang = 'en', area = {}, contactId } = {}) {
    const where = checkArea(registry.serviceArea, area);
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
    directory: (lang = 'en') => ({ lastChecked: registry.lastChecked, serviceArea: registry.serviceArea, todo: registry.todo, entries: registry.entries.map((e) => localize(e, lang)) }),
    scenarios: () => scenarios,
  };
}
