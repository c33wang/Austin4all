// Claude is the AI engine. A fast model classifies; a stronger model writes
// plain-language explanations and agency message drafts.
//
// Safety rules enforced in code:
//  - The API key stays on the server.
//  - Only redacted text is sent.
//  - Spending limits per request, per day and per month. When a limit is hit,
//    callers fall back to the directory (emergency numbers are always shown).
//  - Any phone number in Claude's output must already be in the verified
//    registry, or the output is rejected.

import { readFileSync, writeFileSync } from 'node:fs';
import { ISSUES, NEEDS, URGENCY_ORDER } from './triage.js';

export const MODELS = {
  fast: process.env.CLAUDE_FAST_MODEL || 'claude-haiku-5-5',
  strong: process.env.CLAUDE_STRONG_MODEL || 'claude-sonnet-5-5',
};

export const LIMITS = {
  maxOutputTokens: Number(process.env.CLAUDE_MAX_OUTPUT_TOKENS || 700),
  maxInputChars: Number(process.env.CLAUDE_MAX_INPUT_CHARS || 1500),
  dailyTokens: Number(process.env.CLAUDE_DAILY_TOKEN_LIMIT || 200000),
  monthlyTokens: Number(process.env.CLAUDE_MONTHLY_TOKEN_LIMIT || 3000000),
};

export class Budget {
  constructor({ path = null, limits = LIMITS, now = () => new Date() } = {}) {
    this.path = path; this.limits = limits; this.now = now;
    this.state = { day: '', dayTokens: 0, month: '', monthTokens: 0 };
    if (path) { try { this.state = JSON.parse(readFileSync(path, 'utf8')); } catch {} }
  }
  roll() {
    const iso = this.now().toISOString();
    const day = iso.slice(0, 10), month = iso.slice(0, 7);
    if (this.state.day !== day) { this.state.day = day; this.state.dayTokens = 0; }
    if (this.state.month !== month) { this.state.month = month; this.state.monthTokens = 0; }
  }
  canSpend() {
    this.roll();
    if (this.state.dayTokens >= this.limits.dailyTokens) return { ok: false, reason: 'daily' };
    if (this.state.monthTokens >= this.limits.monthlyTokens) return { ok: false, reason: 'monthly' };
    return { ok: true };
  }
  record(tokens) {
    this.roll();
    this.state.dayTokens += tokens; this.state.monthTokens += tokens;
    if (this.path) { try { writeFileSync(this.path, JSON.stringify(this.state)); } catch {} }
  }
}

export class LimitError extends Error {}

export function createClaude({ apiKey = process.env.ANTHROPIC_API_KEY, budget = new Budget(), fetchFn = fetch } = {}) {
  const enabled = Boolean(apiKey);

  async function call(model, system, user, maxTokens = LIMITS.maxOutputTokens) {
    if (!enabled) throw new Error('AI disabled');
    const spend = budget.canSpend();
    if (!spend.ok) throw new LimitError(`Claude ${spend.reason} limit reached`);
    const r = await fetchFn('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: Math.min(maxTokens, LIMITS.maxOutputTokens), system, messages: [{ role: 'user', content: user }] }),
    });
    if (!r.ok) throw new Error(`Claude ${r.status}`);
    const data = await r.json();
    budget.record((data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0));
    return (data.content || []).map((c) => c.text || '').join('');
  }

  const clip = (s) => String(s).slice(0, LIMITS.maxInputChars);

  return {
    enabled,
    budget,

    // Fast model: what is this, how urgent, which language.
    async classify(redactedText) {
      const sys = 'You sort help requests for a Central Texas community help app. Reply with JSON only, no prose.';
      const user = `Request: """${clip(redactedText)}"""
Return {"issue": one of ${JSON.stringify(Object.keys(ISSUES))},
"needs": array from ${JSON.stringify(NEEDS)},
"urgency": one of ${JSON.stringify(URGENCY_ORDER)} (red = danger to life now),
"lang": ISO 639-1 code of the request language,
"search_query": short English web search query about the need in Central Texas}`;
      return validateClassification(parseJson(await call(MODELS.fast, sys, user, 300)));
    },

    // Strong model: plain-language next steps from the verified registry only.
    async explain({ redactedText, lang, steps, contacts, sources, allowedPhones }) {
      const sys = `You help low-income Central Texas residents, many with limited English.
Write in the language with ISO code "${lang}", at a 5th-grade reading level, under 130 words.
Use ONLY the steps, contacts and sources given. Never write a phone number, address, law, deadline or price that is not in them.
Be gentle and never blame. If the resident mentions a child in danger, point to 911 and 2-1-1. If they mention hopelessness, self-harm or suicide, say they are not alone and give 988, only if it is in the given contacts. Never ask for a child's name, school or other private details.
Do not diagnose medical or mental health problems and do not give legal advice: point people to the right office or professional.
If the resident's situation is unclear or the given steps may not fit, say so and ask one short question instead of guessing.
Keep program names and phone numbers exactly as given. Say "you may qualify", never promise help.`;
      const user = `Resident wrote: """${clip(redactedText)}"""
First steps (verified): ${JSON.stringify(steps)}
Contacts (verified registry): ${JSON.stringify(contacts.map((c) => ({ name: c.name, phone: c.phone, why: c.why, how: c.how })))}
Live sources from Tavily: ${JSON.stringify(sources.map((s) => ({ title: s.title, url: s.url, trusted: s.trusted, text: (s.content || '').slice(0, 400) })))}`;
      const text = await call(MODELS.strong, sys, user);
      assertOnlyKnownPhones(text, allowedPhones);
      return text.trim();
    },

    // Strong model: a message to the agency that the resident reviews and sends.
    async draft({ redactedText, lang, contact, allowedPhones }) {
      const sys = `Draft a short, polite message (under 120 words) from a resident to ${contact.name.en || contact.name}.
Write it in English (most offices read English), then a line "---", then the same message in the language with ISO code "${lang}" so the resident understands what they send.
Leave placeholders like [your name], [your phone], [address or nearest cross streets] for personal details. Never invent facts, dates, laws or phone numbers.`;
      const text = await call(MODELS.strong, sys, `Problem: """${clip(redactedText)}"""`);
      assertOnlyKnownPhones(text, allowedPhones);
      return text.trim();
    },
  };
}

export function parseJson(text) {
  const m = String(text || '').match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

// Reject anything that doesn't match the schema; callers then use the rules.
export function validateClassification(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (!ISSUES[obj.issue]) return null;
  if (!URGENCY_ORDER.includes(obj.urgency)) return null;
  const needs = Array.isArray(obj.needs) ? obj.needs.filter((n) => NEEDS.includes(n)) : [];
  const lang = typeof obj.lang === 'string' && /^[a-z]{2}$/.test(obj.lang) ? obj.lang : null;
  const search_query = typeof obj.search_query === 'string' ? obj.search_query.slice(0, 200) : null;
  return { issue: obj.issue, urgency: obj.urgency, needs, lang, search_query };
}

const digits = (s) => s.replace(/\D/g, '');
export function assertOnlyKnownPhones(text, allowedPhones) {
  const allowed = new Set([...allowedPhones].map(digits).filter(Boolean));
  const found = String(text).match(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\b\d-\d-\d\b|\b(?:911|988|211|311)\b/g) || [];
  for (const f of found) {
    const d = digits(f).replace(/^1(?=\d{10}$)/, '');
    if (!allowed.has(d)) throw new Error(`AI output contained an unverified phone number: ${f}`);
  }
}
