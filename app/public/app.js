// Austin4all front end: area check, report and triage, screener, directory, updates.
import { T, NEEDS_REVIEW } from './i18n.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let lang = localStorage.getItem('lang') || (T[(navigator.language || 'en').slice(0, 2)] ? navigator.language.slice(0, 2) : 'en');
// Only a ZIP and its county are stored, never an address.
let area = JSON.parse(localStorage.getItem('area') || 'null');
if (area && !area.zip) area = null; // old city/county shape: ask for a ZIP again
let directory = null, scenarios = [];
let lastMessage = '';
let pendingDemo = null; // demo text waiting for the county choice

const t = (k) => T[lang][k] ?? T.en[k];

// Keep phone numbers left-to-right inside Arabic text.
function textWithNumbers(tag, text, cls) {
  const e = el(tag, cls);
  String(text || '').split(/(\d[\d-]{4,}\d)/).forEach((part, i) => {
    if (i % 2) { const b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = part; e.append(b); } else e.append(part);
  });
  return e;
}

// ---------- Language ----------
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#lang').value = lang;
  document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((n) => { n.placeholder = t(n.dataset.i18nPlaceholder); });
  $('#reviewNote').textContent = NEEDS_REVIEW[lang];
  $('#knownChanges').replaceChildren(...t('known').map((k) => el('li', null, k)));
  renderAreaPicker();
  renderDemos();
}

$('#lang').onchange = async (e) => {
  lang = e.target.value; localStorage.setItem('lang', lang);
  applyLang(); await loadDirectory(); $('#result').replaceChildren(); $('#results').replaceChildren();
};

// ---------- Area ----------
function renderAreaPicker() {
  $('#areaLabel').textContent = area ? `📍 ${area.zip} · ${area.city ? area.city + ', ' : ''}${area.county} County` : '';
}

// ZIP crosses county lines: show only the counties that ZIP touches.
function askCounty(counties) {
  const opt = (v, label) => { const o = el('option', null, label); o.value = v; return o; };
  $('#countySelect').replaceChildren(opt('', t('choose')), ...counties.map((c) => opt(c, `${c} County`)));
  $('#countyAsk').hidden = false;
}

// Resolve { zip, county? } on the server. Returns true when the area is set.
async function setArea(input) {
  const r = await post('/api/area', input);
  $('#outside').replaceChildren();
  if (r.ok) {
    area = { zip: r.zip, city: r.city, county: r.county };
    localStorage.setItem('area', JSON.stringify(area));
    $('#countyAsk').hidden = true;
    renderAreaPicker(); showWhere(false); loadDirectory();
    return true;
  }
  showWhere(true);
  if (r.ask) { $('#zipInput').value = r.zip; askCounty(r.ask); }
  else if (r.invalid) $('#outside').replaceChildren(el('p', 'urgency yellow', t('zipInvalid')));
  else showOutside();
  return false;
}

function showWhere(show) {
  $('#where').classList.toggle('active', show);
  $('#tabs').hidden = show;
  document.querySelectorAll('#report,#check,#directory,#updates').forEach((p) => { p.hidden = show; });
  $('.areabar').hidden = show || !area;
}

$('#changeArea').onclick = () => { $('#outside').replaceChildren(); showWhere(true); };

$('#areaForm').onsubmit = (e) => {
  e.preventDefault();
  setArea({ zip: $('#zipInput').value.trim(), county: $('#countyAsk').hidden ? undefined : $('#countySelect').value }).then((ok) => {
    if (ok && pendingDemo) { $('#reportText').value = pendingDemo; pendingDemo = null; submitReport(); }
  });
};

// Outside the service area: short message in English and Spanish, nothing saved.
function showOutside() {
  localStorage.removeItem('area'); area = null;
  const box = el('div', 'urgency red');
  box.append(el('p', null, 'Sorry, this app only covers Central Texas for now (Travis, Williamson, Hays, Bastrop and Caldwell counties). If this is an emergency, call 911.'),
    el('p', null, 'Lo sentimos, por ahora esta app solo cubre el centro de Texas. Si es una emergencia, llame al 911.'));
  $('#outside').replaceChildren(box);
}

// ---------- Tabs ----------
document.querySelectorAll('.tabs button').forEach((b) => b.onclick = () => {
  document.querySelectorAll('.tabs button').forEach((x) => x.classList.remove('active'));
  document.querySelectorAll('#report,#check,#directory,#updates').forEach((p) => p.classList.remove('active'));
  b.classList.add('active'); $('#' + b.dataset.tab).classList.add('active');
});

// ---------- Cards ----------
function contactCard(c, badge, withDraft = false) {
  const card = el('div', 'card' + (badge === 'likely' ? ' likely' : ''));
  const top = el('div', 'badges');
  if (badge) top.append(el('span', 'badge' + (badge === 'maybe' ? ' maybe' : ''), t(badge)));
  if (c.provider) top.append(el('span', 'badge provider', t('providers')[c.provider] || c.provider));
  if (c.status === 'verify') top.append(el('span', 'badge maybe', t('verify')));
  card.append(top, el('h3', null, c.name), textWithNumbers('p', c.why));
  const dl = el('dl');
  const row = (k, v) => { if (v) dl.append(el('dt', null, t(k)), textWithNumbers('dd', v)); };
  if (c.coverage !== 'all') row('coverage', c.coverage);
  row('qualifies', c.qualifies); row('bring', c.bring);
  card.append(dl, textWithNumbers('p', c.how, 'how'));
  const actions = el('div', 'actions');
  if (c.phone) { const a = el('a', null, `📞 ${t('call')} `); const n = document.createElement('bdi'); n.dir = 'ltr'; n.textContent = c.phone; a.append(n); a.href = 'tel:' + c.phone.replace(/[^0-9]/g, ''); actions.append(a); }
  if (c.url) { const a = el('a', null, `🌐 ${t('website')}`); a.href = c.url; a.target = '_blank'; a.rel = 'noopener'; actions.append(a); }
  if (withDraft && !['911', '988'].includes(c.id)) { const b = el('button', null, `✉️ ${t('draft')}`); b.type = 'button'; b.onclick = () => draftFor(c, card); actions.append(b); }
  card.append(actions);
  const meta = el('p', 'meta', `${t('checkedOn')} ${c.checked}`);
  if (c.source) { const s = el('a', null, t('source')); s.href = c.source; s.target = '_blank'; s.rel = 'noopener'; meta.append(' · ', s); }
  card.append(meta);
  return card;
}

function speakBox() {
  const box = el('div', 'speak');
  box.append(el('div', null, t('sayThis')), el('b', null, `“${t('phoneLang')}, interpreter please.”`), el('div', null, t('sayThisNote')));
  return box;
}

// ---------- Report ----------
function renderDemos() {
  $('#demos').replaceChildren(...scenarios.map((s) => {
    const b = el('button', null, s.title[lang] || s.title.en); b.type = 'button';
    b.onclick = async () => {
      pendingDemo = s.text[lang] || s.text.en;
      if (!(await setArea(s.area))) return; // e.g. a border ZIP: the demo runs after the county is picked
      $('#reportText').value = pendingDemo; pendingDemo = null; submitReport();
    };
    return b;
  }));
}

$('#reportForm').onsubmit = (e) => { e.preventDefault(); submitReport(); };

async function submitReport() {
  const message = $('#reportText').value.trim();
  if (!message) return;
  lastMessage = message;
  const out = $('#result');
  out.replaceChildren(el('p', 'muted', t('thinking')));
  try {
    const r = await post('/api/report', { message, lang, area });
    if (r.outside) { showWhere(true); return showOutside(); }
    // No ZIP yet (or county unclear): ask for it. Danger steps still show right away, above the ZIP form.
    if (r.needZip || r.askCounty) {
      showWhere(true);
      if (r.askCounty) askCounty(r.askCounty);
      if (r.steps) { const box = el('div', 'urgency red'), ol = el('ol'); r.steps.forEach((s) => ol.append(textWithNumbers('li', s))); box.append(ol); $('#outside').replaceChildren(box); }
      return out.replaceChildren();
    }
    const parts = [];
    const u = el('div', `urgency ${r.classification.urgency}`);
    u.append(el('strong', null, t('urgency')[r.classification.urgency]));
    const needs = el('div', 'chips small');
    r.classification.needs.forEach((n) => needs.append(el('span', 'chip', t('needs')[n] || n)));
    u.append(needs);
    parts.push(u);
    if (r.aiNote === 'limit') parts.push(el('p', 'muted', t('aiLimit')));
    const steps = el('div', 'card steps');
    steps.append(el('h3', null, t('firstSteps')));
    if (r.stepsFallback) steps.append(el('p', 'muted', t('englishOnly')));
    const ol = el('ol'); r.steps.forEach((s) => ol.append(textWithNumbers('li', s))); steps.append(ol);
    parts.push(steps);
    if (r.explanation) { const ai = el('div', 'card'); ai.append(el('h3', null, t('aiTitle')), textWithNumbers('p', r.explanation.replace(/\*\*/g, ''), 'plan')); parts.push(ai); }
    parts.push(el('h3', 'section', t('contactsTitle')), ...r.contacts.map((c) => contactCard(c, null, true)), speakBox());
    if (r.sources?.length) {
      const s = el('div', 'sources', t('sources') + ' ');
      r.sources.forEach((src, i) => {
        let label = src.title; try { if (!label || label.startsWith('http')) label = new URL(src.url).hostname.replace('www.', ''); } catch {}
        const a = el('a', null, src.trusted ? label : `${label} (${t('community')})`); a.href = src.url; a.target = '_blank'; a.rel = 'noopener';
        s.append(a); if (i < r.sources.length - 1) s.append(' · ');
      });
      parts.push(s);
    }
    out.replaceChildren(...parts);
    out.firstChild.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) { console.error(e); out.replaceChildren(el('p', 'urgency red', t('error'))); }
}

// Draft a message the resident reviews and sends themselves. The app never sends it.
async function draftFor(c, card) {
  card.querySelector('.draft')?.remove();
  const box = el('div', 'draft');
  box.append(el('p', 'muted', t('thinking')));
  card.append(box);
  try {
    const r = await post('/api/draft', { message: lastMessage, lang, area, contactId: c.id });
    const ta = el('textarea'); ta.rows = 10; ta.value = r.text;
    const copy = el('button', 'primary', t('copy')); copy.type = 'button';
    copy.onclick = async () => { await navigator.clipboard.writeText(ta.value); copy.textContent = t('copied'); };
    box.replaceChildren(el('strong', null, t('draftTitle')), ta, copy, el('p', 'muted', `${t('sendVia')} ${c.name}.`));
  } catch { box.replaceChildren(el('p', null, t('error'))); }
}

// ---------- Screener ----------
const FPL200 = [2660, 3607.07, 4554, 5500];
const fpl200 = (n) => (n <= 4 ? FPL200[n - 1] : 5500 + 947 * (n - 4));
const inArea = (e) => e.coverageRaw.all || Boolean(area && (e.coverageRaw.cities?.includes(area.city) || e.coverageRaw.counties?.includes(area.county)));
const entry = (id) => directory.entries.find((e) => e.id === id);

$('#screener').onsubmit = (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const size = Number(f.get('size')), income = Number(f.get('income') || 0);
  const on = (k) => f.get(k) === 'on';
  const onBenefits = on('snap') || on('medicaid') || on('ssi');
  const under200 = income <= fpl200(size) || onBenefits;
  const under150 = income <= fpl200(size) * 0.75;
  const out = [];
  if (onBenefits) out.push(['cap', 'already']); else if (under200) out.push(['cap', 'likely']);
  if (on('uninsured') && under200) ['map', 'wilco-health', 'hays-health', 'bastrop-health', 'caldwell-health'].forEach((id) => out.push([id, 'likely']));
  if (on('uninsured')) out.push(['clinics', 'likely']);
  if (on('notice')) out.push(['tenant', 'likely'], ['trla', 'likely'], ['county-help', 'maybe'], ['rr-serving-center', 'maybe'], ['st-william', 'maybe']);
  if (on('baby')) out.push(['wic', under200 ? 'likely' : 'maybe']);
  if (!on('snap') && under200) out.push(['snap', 'maybe']);
  if (under150 || on('kids')) out.push(['transit', under150 ? 'likely' : 'maybe']);
  if (under200) out.push(['pantry', 'likely'], ['foodbank', 'likely']);
  if (onBenefits) out.push(['lifeline', 'likely']); else if (under150) out.push(['lifeline', 'maybe']);
  out.push(['esl', null], ['jobs', null], ['immigration', null], ['211', null]);
  const cards = out.map(([id, badge]) => [entry(id), badge]).filter(([en]) => en && inArea(en)).map(([en, badge]) => contactCard(en, badge));
  $('#results').replaceChildren(el('p', 'muted', t('resultsNote')), ...cards, speakBox());
};

// ---------- Directory ----------
async function loadDirectory() {
  directory = await (await fetch(`/api/directory?lang=${lang}`)).json();
  const todo = el('details', 'todo');
  todo.append(el('summary', null, t('notVerified')), ...directory.todo.map((x) => el('p', 'muted', x)));
  $('#dirList').replaceChildren(...directory.entries.filter(inArea).map((e) => contactCard(e)), todo);
}

// ---------- Updates ----------
$('#runCheck').onclick = async () => {
  const box = $('#freshness');
  box.replaceChildren(el('p', 'muted', t('checking')));
  try {
    const data = await (await fetch('/api/freshness', { method: 'POST' })).json();
    box.replaceChildren(...data.checks.map((c) => {
      const row = el('div', 'fresh-row');
      const a = el('a', null, c.url.replace(/^https?:\/\//, '').slice(0, 60)); a.href = c.url; a.target = '_blank';
      row.append(a, el('span', 'status-' + c.status, c.status));
      return row;
    }));
  } catch { box.replaceChildren(el('p', null, t('error'))); }
};

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error);
  return data;
}

// ---------- Boot ----------
const [dir, sc, status] = await Promise.all([
  fetch(`/api/directory?lang=${lang}`).then((r) => r.json()),
  fetch('/api/scenarios').then((r) => r.json()),
  fetch('/api/status').then((r) => r.json()),
]);
directory = dir; scenarios = sc.scenarios;
$('#mode').textContent = `Tavily ✓ · Claude ${status.ai ? '✓' : 'off'}`;
applyLang();
$('#report').classList.add('active');
if (area) { showWhere(false); await loadDirectory(); } else showWhere(true);
