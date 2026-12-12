// Request handlers, kept separate from the HTTP server so tests can inject fakes.
import { createHash } from 'node:crypto';
import { checkArea, covers, OUTSIDE_AREA } from './area.js';
import { classifyByRules, mergeClassification, stepsFor, ISSUES, QUERIES } from './triage.js';
import { redact } from './redact.js';
import { LimitError } from './claude.js';
import { kitsForIssues } from '../data/kits.js';
import { createLiveFinder } from './live.js';

const PHONE_RE = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\b\d-\d-\d\b|\b(?:911|988)\b/g;


const RED_911 = {
  en: 'If anyone is in danger or has trouble breathing, call 911 now.',
  es: 'Si alguien está en peligro o le cuesta respirar, llame al 911 ahora.',
  vi: 'Nếu có người đang gặp nguy hiểm hoặc khó thở, hãy gọi 911 ngay.',
  zh: '如果有人有危险或呼吸困难，请立即拨打911。',
  ar: 'إذا كان أي شخص في خطر أو يجد صعوبة في التنفس، اتصل بالرقم 911 الآن.',
};

export function createApp({ registry, claude, tavily, scenarios, liveCachePath = null, log }) {
  const finder = createLiveFinder({ registry, tavily, claude, cachePath: liveCachePath, ...(log ? { log } : {}) });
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

  async function report({ message = '', lang = 'en', area = {}, issue: topicId = '' } = {}) {
    message = String(message).slice(0, 2000);
    const where = checkArea(registry.serviceArea, area);
    // Outside the area: friendly message, nothing processed or saved.
    if (!where.ok) return { outside: true, message: OUTSIDE_AREA, emergency: emergency(lang) };

    // A resident can tap a topic instead of typing. Then the topic decides, not keyword matching.
    const chosen = typeof topicId === 'string' && Object.hasOwn(ISSUES, topicId) ? topicId : '';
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
    const picked = stepsFor(issue, lang);
    const stepsFallback = picked.fallback;
    // Safety floor: every red report tells the resident to call 911, even if the issue's steps don't.
    const steps = classification.urgency === 'red' && !picked.steps.some((t) => /(^|[^\d-])9-?1-?1(?![\d-])/.test(t))
      ? [RED_911[picked.lang] || RED_911.en, ...picked.steps]
      : picked.steps;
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

  // Live programs for issues already found by /api/report. Takes issue ids and
  // the area only; the resident's own words are never sent here or to Tavily.
  async function live({ issueIds = [], lang = 'en', area = {} } = {}) {
    const where = checkArea(registry.serviceArea, area);
    if (!where.ok) return { outside: true, message: OUTSIDE_AREA };
    const ids = (Array.isArray(issueIds) ? issueIds : []).filter((id) => typeof id === 'string' && ISSUES[id]);
    const place = where.city ? `${where.city} Texas` : `${where.county} County Texas`;
    const safeLang = typeof lang === 'string' && /^[a-z]{2}$/.test(lang) ? lang : 'en';
    return { area: where, ...(await finder.find({ issueIds: ids, place, lang: safeLang, area: where })) };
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
    report, live, draft, freshness, allowedPhones,
    directory: (lang = 'en') => ({ lastChecked: registry.lastChecked, serviceArea: registry.serviceArea, todo: registry.todo, entries: registry.entries.map((e) => localize(e, lang)) }),
    scenarios: () => scenarios,
  };
}
