// Live program finder: Tavily finds pages on trusted sites, Claude fills in a
// program card from each page, and code checks every card before it is shown.
// Decisions approved 2026-12-12 (see docs/decisions.md):
//  - Live cards are labelled "found live, double-check" and never mixed into
//    the verified registry list.
//  - Trusted domains only. A phone number is shown only if it appears on the page.
//  - Live finds are cached for 24 hours and never added to registry.json
//    automatically. The cache holds public program info only, never resident text.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { ISSUES, QUERIES } from './triage.js';
import { isTrusted } from './tavily.js';
import { assertOnlyKnownPhones, LimitError } from './claude.js';

export const LIVE = {
  version: 6,        // bump when extraction rules change, so old cached cards are ignored
  ttlMs: 24 * 60 * 60 * 1000,
  maxIssues: 3,      // issues searched per report
  pagesPerIssue: 3,  // pages read per issue
  maxPages: 6,       // pages read per report (controls Tavily and Claude cost)
  maxCards: 6,
  pageChars: 4000,   // page text sent to Claude
  timeoutMs: 45000,
};

// Pages written for government staff, not residents (employee benefit guides, HR, careers).
export const STAFF_PAGE = /employee|benefits?[\s_%20-]*guide|human[\s_-]*resources|\/hr\/|retiree|\/careers?(\/|$)|job[\s_-]*openings/i;
const safeDecode = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const isStaffPage = (r) => STAFF_PAGE.test(safeDecode(String(r.url || ''))) || STAFF_PAGE.test(String(r.title || ''));

const PHONE_RE = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g;
const tenDigits = (s) => String(s).replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
export const normUrl = (u) => {
  try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/+$/, '')).toLowerCase(); }
  catch { return String(u).toLowerCase(); }
};

// Markdown from Tavily extract -> plain text. Keeps link text (phone links keep the number).
export function cleanPage(md) {
  return String(md || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_>`|]+/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

export const phonesOn = (text) => new Set((String(text).match(PHONE_RE) || []).map(tenDigits).filter((d) => d.length === 10));

// Name match against the verified registry: "Texas RioGrande Legal Aid (TRLA)"
// matches "Texas RioGrande Legal Aid (free lawyers)".
const nameKey = (s) => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9áéíóúñü ]+/g, ' ').replace(/\s+/g, ' ').trim();
const nameParts = (s) => [String(s || ''), ...(String(s || '').match(/\(([^)]+)\)/g) || []).map((x) => x.slice(1, -1)), String(s || '').replace(/\([^)]*\)/g, '')]
  .map(nameKey).filter((x) => x.length >= 6);
export function sameProgram(a, b) {
  const A = nameParts(a), B = nameParts(b);
  return A.some((x) => B.some((y) => x === y || (x.length >= 12 && y.includes(x)) || (y.length >= 12 && x.includes(y))));
}

const field = (v, max = 300) => {
  if (typeof v !== 'string') return null;
  const s = v.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  return s && s.toLowerCase() !== 'null' ? s.slice(0, max) : null;
};

// Check one Claude-extracted card against the page it came from.
// Returns { card } or { drop: reason }. `notes` collects field-level fixes.
export function validateCard(raw, page, { issue, lang, today }, notes = []) {
  if (!raw || typeof raw !== 'object' || raw.is_program !== true) return { drop: 'not_program' };
  if (raw.serves_resident === 'no') return { drop: 'wrong_area' };
  if (!isTrusted(page.url)) return { drop: 'untrusted' };
  const name = field(raw.name, 150);
  if (!name || name.length < 3) return { drop: 'no_name' };

  const onPage = phonesOn(page.text);
  let phone = field(raw.phone, 30);
  if (phone && !onPage.has(tenDigits(phone))) { notes.push('phone_not_on_page'); phone = null; }

  const card = {
    id: 'live-' + createHash('sha256').update(normUrl(page.url) + '|' + name).digest('hex').slice(0, 10),
    origin: 'live', provider: 'live', status: 'live', issue,
    name, phone, url: page.url, source: page.url, checked: today,
    why: field(raw.why), coverage: field(raw.coverage, 200), qualifies: field(raw.qualifies), bring: field(raw.bring), how: field(raw.how),
    extracted: true, needsReview: lang !== 'en',
  };
  // Any phone number in any text field must also be on the page.
  try {
    assertOnlyKnownPhones([card.name, card.why, card.coverage, card.qualifies, card.bring, card.how].filter(Boolean).join('\n'), new Set([...onPage, '911', '988', '211', '311']));
  } catch { return { drop: 'invented_phone' }; }
  return { card };
}

// Without Claude (off, failed or over budget): a basic card from the search result.
export function basicCard(page, { issue, lang, today }) {
  return {
    id: 'live-' + createHash('sha256').update(normUrl(page.url)).digest('hex').slice(0, 10),
    origin: 'live', provider: 'live', status: 'live', issue,
    name: field(page.title, 150) || normUrl(page.url), phone: null, url: page.url, source: page.url, checked: today,
    why: field(cleanPage(page.snippet).replace(PHONE_RE, ''), 220), coverage: null, qualifies: null, bring: null, how: null,
    extracted: false, needsReview: lang !== 'en',
  };
}

// True when a card's coverage names other places in the service area but not the
// resident's own city or county (e.g. "Travis County only" shown to someone in Kyle).
const word = (name) => new RegExp(`(^|[^a-z])${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`);
export function wrongArea(coverage, area, serviceArea) {
  if (!coverage || !area || !serviceArea) return false;
  const c = String(coverage).toLowerCase();
  const own = [area.city, area.county].filter(Boolean).some((n) => word(n).test(c));
  if (own) return false;
  const others = [
    ...serviceArea.counties.filter((n) => n !== area.county),
    ...Object.entries(serviceArea.cities).filter(([city, county]) => city !== area.city && county !== area.county).map(([city]) => city),
  ];
  return others.some((n) => word(n).test(c));
}

export function createLiveFinder({ registry, tavily, claude, cachePath = null, now = () => new Date(), log = console.log }) {
  const known = new Set(registry.entries.flatMap((e) => [e.url, e.source]).filter(Boolean).map(normUrl));
  // Every number the checked list uses, in phone fields and in its texts (e.g. 2-1-1's backup line).
  const knownPhones = new Set(registry.entries.flatMap((e) => [e.phone, ...['why', 'how', 'qualifies'].flatMap((f) => Object.values(e[f] || {}))])
    .filter(Boolean).flatMap((t) => String(t).match(PHONE_RE) || []).map(tenDigits).filter((d) => d.length === 10));
  const knownNames = registry.entries.map((e) => e.name?.en || '').filter(Boolean);
  const isKnownName = (n) => knownNames.some((k) => sameProgram(n, k));

  let cache = {};
  if (cachePath) { try { cache = JSON.parse(readFileSync(cachePath, 'utf8')); } catch {} }
  const inflight = new Map();

  function save() {
    const t = now().getTime();
    for (const [k, v] of Object.entries(cache)) if (v.expiresAt <= t) delete cache[k];
    if (cachePath) { try { writeFileSync(cachePath, JSON.stringify(cache)); } catch {} }
  }

  async function run({ ids, place, lang, area }) {
    const started = now().getTime();
    const today = now().toISOString().slice(0, 10);
    const stats = { pages: 0, kept: 0, dropped: {}, fieldFixes: {}, mode: claude.enabled ? 'ai' : 'basic', errors: 0 };
    const bump = (o, k) => { o[k] = (o[k] || 0) + 1; };

    // 1. Search trusted sites for each issue, in parallel.
    const perIssue = await Promise.all(ids.map(async (id) => {
      try { return { id, results: await tavily.searchTrusted(`${QUERIES[id]} ${place}`, { max: 6 }) }; }
      catch { stats.errors++; return { id, results: [] }; }
    }));

    // 2. Pick pages: skip programs already in the verified registry and duplicates; take turns across issues.
    const seen = new Set();
    const picks = perIssue.map(({ id, results }) => ({
      id,
      pages: results.filter((r) => {
        const n = normUrl(r.url);
        if (seen.has(n)) return false;
        seen.add(n);
        if (known.has(n)) { bump(stats.dropped, 'already_verified'); return false; }
        if (isStaffPage(r)) { bump(stats.dropped, 'staff_only'); return false; }
        return isTrusted(r.url);
      }).slice(0, LIVE.pagesPerIssue),
    }));
    const chosen = [];
    for (let i = 0; i < LIVE.pagesPerIssue && chosen.length < LIVE.maxPages; i++) {
      for (const p of picks) if (p.pages[i] && chosen.length < LIVE.maxPages) chosen.push({ issue: p.id, url: p.pages[i].url, title: p.pages[i].title, snippet: p.pages[i].content });
    }
    stats.pages = chosen.length;

    // 3. Read the pages (one Tavily extract per issue, ranked toward that issue).
    const texts = new Map();
    if (claude.enabled && chosen.length) {
      await Promise.all(ids.map(async (id) => {
        const urls = chosen.filter((c) => c.issue === id).map((c) => c.url);
        if (!urls.length) return;
        try { for (const r of await tavily.extractMany(urls, QUERIES[id])) texts.set(normUrl(r.url), cleanPage(r.text)); }
        catch { stats.errors++; }
      }));
    }

    // 4. Claude pulls up to 3 programs per page; code checks each one. Falls back to a basic card.
    let budgetHit = false;
    const perPage = await Promise.all(chosen.map(async (c) => {
      const ctx = { issue: c.issue, lang, today };
      const text = texts.get(normUrl(c.url));
      if (!claude.enabled || budgetHit) return [basicCard(c, ctx)];
      if (!text) { bump(stats.dropped, 'unreadable'); return []; } // with Claude on, show filled-in cards only
      try {
        const raws = await claude.extractPrograms({ pageText: text.slice(0, LIVE.pageChars), url: c.url, title: c.title, need: QUERIES[c.issue], place, lang, skipNames: knownNames });
        if (!raws.length) { bump(stats.dropped, 'not_program'); return []; }
        return raws.map((raw) => {
          const notes = [];
          const v = validateCard(raw, { url: c.url, text }, ctx, notes);
          notes.forEach((n) => bump(stats.fieldFixes, n));
          if (v.drop) { bump(stats.dropped, v.drop); return null; }
          return v.card;
        });
      } catch (e) {
        if (e instanceof LimitError) budgetHit = true;
        stats.errors++;
        return [basicCard(c, ctx)];
      }
    }));
    const cards = perPage.flat();

    // 5. Drop duplicates of verified contacts (same phone) and of each other.
    const out = [], names = new Set(), phones = new Set();
    for (const card of cards.filter(Boolean)) {
      const d = card.phone && tenDigits(card.phone);
      if ((d && knownPhones.has(d)) || (card.extracted && isKnownName(card.name))) { bump(stats.dropped, 'already_verified'); continue; }
      // Basic cards have no coverage field, so check their title and summary instead.
      const where = card.extracted ? card.coverage : `${card.name} ${card.why || ''}`;
      if (wrongArea(where, area, registry.serviceArea)) { bump(stats.dropped, 'wrong_area'); continue; }
      if ([...names].some((n) => sameProgram(n, card.name)) || (d && phones.has(d))) { bump(stats.dropped, 'duplicate'); continue; }
      names.add(card.name); if (d) phones.add(d);
      out.push(card);
    }
    // Filled-in cards first.
    out.sort((a, b) => Number(b.extracted) - Number(a.extracted));
    const kept = out.slice(0, LIVE.maxCards);
    stats.kept = kept.length;
    stats.ms = now().getTime() - started;
    if (budgetHit) stats.mode = 'basic';
    return { cards: kept, stats };
  }

  async function find({ issueIds = [], place, lang = 'en', area = null }) {
    const ids = [...new Set(issueIds.filter((id) => ISSUES[id]))].slice(0, LIVE.maxIssues);
    if (!ids.length) return { cards: [], cached: false, stats: null };
    const key = `v${LIVE.version}|${ids.join('+')}|${place}|${lang}`;
    const hit = cache[key];
    if (hit && hit.expiresAt > now().getTime()) {
      log(`[live] ${key} cache hit (${hit.cards.length} cards)`);
      return { cards: hit.cards, cached: true, checkedAt: hit.checkedAt, stats: hit.stats };
    }
    if (inflight.has(key)) return inflight.get(key);

    const p = (async () => {
      let timer;
      const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('timeout')), LIVE.timeoutMs); });
      try {
        const { cards, stats } = await Promise.race([run({ ids, place, lang, area }), timeout]);
        const checkedAt = now().toISOString();
        // Cache only if something was found and nothing failed, so a bad moment isn't remembered for a day.
        if (cards.length && !stats.errors) { cache[key] = { cards, stats, checkedAt, expiresAt: now().getTime() + LIVE.ttlMs }; save(); }
        log(`[live] ${key} pages=${stats.pages} kept=${stats.kept} dropped=${JSON.stringify(stats.dropped)} fixes=${JSON.stringify(stats.fieldFixes)} errors=${stats.errors} mode=${stats.mode} ${stats.ms}ms`);
        return { cards, cached: false, checkedAt, stats };
      } catch (e) {
        log(`[live] ${key} failed: ${e.message}`);
        return { cards: [], cached: false, error: e.message === 'timeout' ? 'timeout' : 'error', stats: null };
      } finally { clearTimeout(timer); inflight.delete(key); }
    })();
    inflight.set(key, p);
    return p;
  }

  return { find };
}
