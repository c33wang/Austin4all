// Austin4all front end: a chat on the left, a board on the right.
// Board flow: Home (pick a problem) -> one problem in four steps (Now, Prepare, Call, Write).
// Two tools sit outside any one problem: "what may I qualify for" and the directory.
import { T, NEEDS_REVIEW } from './i18n.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let lang = localStorage.getItem('lang') || (T[(navigator.language || 'en').slice(0, 2)] ? navigator.language.slice(0, 2) : 'en');
// Only a city or county is stored, never an address.
let area = JSON.parse(localStorage.getItem('area') || 'null');
let serviceArea = null, directory = null, scenarios = [], kitData = null;
let userTurns = [];          // what the resident has said, used only to give the message draft some context
let busy = false;
const formVals = {};         // what the resident types into letters: in memory only, never saved or sent

const t = (k) => T[lang][k] ?? T.en[k];
const mobile = window.matchMedia('(max-width: 959px)');

// ---------- Icons (one stroke style) ----------
const S = (inner, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const ICONS = {
  phone: S('<path d="M6.6 3.5 9.2 3l1.6 4.2-1.7 1.4a11 11 0 0 0 5.3 5.3l1.4-1.7 4.2 1.6-.5 2.6a2.6 2.6 0 0 1-2.6 2.1C9.9 18.5 5.5 14.1 4.5 6.1a2.6 2.6 0 0 1 2.1-2.6z" fill="currentColor" stroke="none"/>', 20),
  globe: S('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/>', 20),
  mail: S('<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>', 20),
  pin: S('<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3" fill="currentColor"/>', 18),
  alert: S('<path d="M12 3.2 22 20.5H2z"/><path d="M12 9.5v5M12 17.2v.1"/>', 30),
  clock: S('<circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/>', 30),
  info: S('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>', 30),
  notice: S('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M12 12.5v3.6M12 18.6v.1"/>'),
  cash: S('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v.1M18 14.5v.1"/>'),
  tool: S('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>'),
  bolt: S('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
  bowl: S('<path d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-1.6 1-1.6 1-3.2M12 7c0-1.6 1-1.6 1-3.2M16 7c0-1.6 1-1.6 1-3.2"/>'),
  heart: S('<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/><path d="M12 9v4M10 11h4"/>'),
  scales: S('<path d="M12 4v16M7 20h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>'),
  talk: S('<path d="M4 4h16v12H9.5L5 20v-4H4z"/><path d="M12 7.4c-.9-1.4-3.1-.9-3.1.9 0 1.4 1.7 2.4 3.1 3.3 1.4-.9 3.1-1.9 3.1-3.3 0-1.8-2.2-2.300-3.1-.9z"/>'),
  map: S('<path d="M12 21s-6.500-6.200-6.500-11a6.500 6.500 0 0 1 13 0c0 4.800-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>'),
  ask: S('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.6a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.7M12 17v.1"/>'),
  print: S('<path d="M7 9V4h10v5M6 17H4v-6h16v6h-2M7 14h10v6H7z"/>', 20),
  check: S('<path d="m5 12.500 4.500 4.500L19 7.500"/>', 18),
  list: S('<path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1"/>', 30),
  forward: S('<path d="m9.5 5 7 7-7 7"/>', 20),
};
const icon = (name, size) => { const s = document.createElement('span'); s.style.display = 'contents'; s.innerHTML = ICONS[name]; if (size) { const v = s.firstChild; v.setAttribute('width', size); v.setAttribute('height', size); } return s; };
const URG_ICON = { red: 'alert', orange: 'alert', yellow: 'clock', green: 'info' };

// Keep phone numbers left-to-right inside Arabic text.
function textWithNumbers(tag, text, cls) {
  const e = el(tag, cls); e.dir = 'auto';
  String(text || '').split(/(\d[\d-]{4,}\d)/).forEach((part, i) => {
    if (i % 2) { const b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = part; e.append(b); } else e.append(part);
  });
  return e;
}

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error);
  return data;
}

// ---------- Topic pictures: flat illustrations a resident can recognise without reading ----------
const ART = {
  eviction: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M5 52 33 25l28 27z" fill="#d8322b"/><rect x="10" y="52" width="46" height="34" fill="#fff"/><rect x="27" y="62" width="14" height="24" fill="#f3c14b"/><g transform="rotate(8 74 58)"><rect x="58" y="32" width="32" height="44" fill="#fff"/><path d="M58 32h32v10H58z" fill="#d8322b"/><path d="M65 52h18M65 59h18M65 66h11" fill="none"/></g></g>',
  homeless_risk: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M32 6 12 24h40z" fill="#d8322b"/><rect x="17" y="24" width="30" height="14" fill="#fff"/><rect x="8" y="40" width="80" height="42" rx="5" fill="#6fbf73"/><circle cx="48" cy="61" r="13" fill="#fff"/><path d="M48 53v16M52.500 56c-.800-2-2.600-2.800-4.500-2.800-2.500 0-4.300 1.300-4.300 3.200 0 4.400 9 2.300 9 6.500 0 2-2 3.300-4.500 3.300-2.200 0-3.900-.9-4.700-2.800" fill="none"/></g>',
  unsafe_structure: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(6 4) scale(3.350)"><path d="M14.700 6.300a1 1 0 0 0 0 1.400l1.600 1.600a1 1 0 0 0 1.400 0l3.800-3.800a6 6 0 0 1-7.900 7.900l-6.900 6.900a2.100 2.100 0 0 1-3-3l6.900-6.900a6 6 0 0 1 7.900-7.900z" fill="#f3c14b" stroke-width="0.9"/></g><path d="M70 56c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15z" fill="#59b7ec"/><path d="M84 40c3 4 5 7 5 9a5 5 0 0 1-10 0c0-2 2-5 5-9z" fill="#59b7ec"/></g>',
  shutoff: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M30 8a21 21 0 0 0-11 39v9h22v-9A21 21 0 0 0 30 8z" fill="#ffd84d"/><path d="M22 64h16M24 72h12" fill="none"/><path d="M32 18 24 36h8l-2 11 10-17h-8z" fill="#fff"/><path d="M68 28c11 15 17 24 17 35a17 17 0 0 1-34 0c0-11 6-20 17-35z" fill="#59b7ec"/></g>',
  food: '<g stroke="#14203a" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><rect x="24" y="4" width="17" height="50" rx="8.5" transform="rotate(-16 32 30)" fill="#e8b866"/><path d="M27 18l8-2M25 28l9-2M23 38l9-2" fill="none" stroke-width="2.4"/><circle cx="64" cy="34" r="15" fill="#d8322b"/><path d="M64 20c0-5 3-8 8-9" fill="none"/><path d="M66 18c4-3 8-2 10 0-3 3-8 3-10 0z" fill="#6fbf73" stroke-width="2.4"/><path d="M12 46h72l-5 42H17z" fill="#d9a066"/><path d="M12 46l7-10h58l7 10" fill="#e8b866"/><path d="M40 62h16" fill="none" stroke-width="2.6"/></g>',
  health_general: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M32 34v-9a3 3 0 0 1 3-3h26a3 3 0 0 1 3 3v9" fill="none"/><rect x="10" y="34" width="76" height="50" rx="8" fill="#fff"/><path d="M42 44h12v8h8v12h-8v8H42v-8h-8V52h8z" fill="#d8322b"/></g>',
  legal_general: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M48 14v62M30 82h36M16 28h64" fill="none"/><circle cx="48" cy="12" r="5" fill="#f3c14b"/><path d="M16 28 6 54h20z" fill="#f3c14b"/><path d="M6 54a10 6 0 0 0 20 0z" fill="#f3c14b"/><path d="M80 28 70 54h20z" fill="#f3c14b"/><path d="M70 54a10 6 0 0 0 20 0z" fill="#f3c14b"/></g>',
  crisis: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M8 8h46a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H24l-10 9v-9H8a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z" fill="#fff"/><path d="M36 42h46a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H72v11L58 76H36a6 6 0 0 1-6-6V48a6 6 0 0 1 6-6z" fill="#ff9db4"/><path d="M59 68c-8-5-10-8-10-11a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 3-2 6-10 11z" fill="#fff"/></g>',
  neighborhood: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M4 86 30 28h36l26 58z" fill="#7b8494"/><path d="M48 34v8M48 50v10M48 68v14" fill="none" stroke="#ffd84d"/><ellipse cx="62" cy="74" rx="13" ry="6" fill="#14203a"/><path d="M20 80l9-34 9 34z" fill="#f48c2a"/><path d="M23 66h12M25 56h8" fill="none" stroke="#fff"/><path d="M16 82h26" fill="none" stroke-width="4"/></g>',
  work: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M34 28v-8a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v8" fill="none" stroke-width="4"/><rect x="8" y="28" width="80" height="46" rx="6" fill="#b9783a"/><path d="M8 48h80" fill="none"/><rect x="40" y="42" width="16" height="13" rx="2" fill="#ffd84d"/><rect x="14" y="76" width="68" height="11" rx="2" fill="#6aa9e8"/><path d="M22 76v11M74 76v11" fill="none" stroke-width="2.4"/></g>',
  pets: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="48" cy="62" rx="20" ry="17" fill="#b9783a"/><ellipse cx="22" cy="40" rx="8" ry="11" fill="#b9783a" transform="rotate(-18 22 40)"/><ellipse cx="74" cy="40" rx="8" ry="11" fill="#b9783a" transform="rotate(18 74 40)"/><ellipse cx="38" cy="22" rx="8" ry="11" fill="#b9783a" transform="rotate(-8 38 22)"/><ellipse cx="58" cy="22" rx="8" ry="11" fill="#b9783a" transform="rotate(8 58 22)"/><path d="M48 70c-7-4-9-7-9-9a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 2-2 5-9 9z" fill="#ff9db4"/></g>',
  other: '<g stroke="#14203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><circle cx="48" cy="48" r="38" fill="#fff"/><path d="M36 38a12 12 0 1 1 18 10.500c-4 2.200-6 5-6 9" fill="none" stroke-width="5"/><path d="M48 70v.1" fill="none" stroke-width="6"/></g>',
};
const art = (id, size) => { const s = document.createElement('span'); s.style.display = 'contents'; s.innerHTML = `<svg viewBox="0 0 96 96" width="${size}" height="${size}" aria-hidden="true">${ART[id] || ''}</svg>`; return s; };

// ---------- Topics: what a resident can tap instead of typing ----------
const TOPICS = [
  { id: 'eviction', need: 'housing', icon: 'notice' },
  { id: 'homeless_risk', need: 'housing', icon: 'cash' },
  { id: 'unsafe_structure', need: 'housing', icon: 'tool' },
  { id: 'shutoff', need: 'services', icon: 'bolt' },
  { id: 'food', need: 'basics', icon: 'bowl' },
  { id: 'health_general', need: 'health', icon: 'heart' },
  { id: 'legal_general', need: 'legal', icon: 'scales' },
  { id: 'work', need: 'work', icon: 'briefcase' },
  { id: 'pets', need: 'basics', icon: 'paw' },
  { id: 'crisis', need: 'crisis', icon: 'talk' },
  { id: 'neighborhood', need: 'environment', icon: 'map', ask: 'askNeighborhood' },
  { id: 'other', need: '', icon: 'ask', ask: 'askOther' },
];
const topicLabel = (id) => t('topics')[id] || id;

// ---------- Chat log ----------
const log = $('#log');
function say(content, cls = 'bot') {
  const m = el('div', `msg ${cls}`); if (cls === 'user') m.dir = 'auto';
  if (typeof content === 'string') m.append(content); else m.append(...[].concat(content));
  log.append(m);
  log.scrollTop = log.scrollHeight;
  return m;
}
const sayBot = (text) => say(el('p', null, text));
const areaName = () => (area ? (area.city || `${area.county} County`) : '');

function setComposer(on) {
  $('#reportText').disabled = !on;
  $('#reportForm .send').disabled = !on || busy;
  if (on && !mobile.matches) $('#reportText').focus({ preventScroll: true });
}

function useDemoArea(s) {
  // Demo scenarios carry their own made-up city so the demo works anywhere.
  area = { city: s.city, county: serviceArea.cities[s.city] };
  localStorage.setItem('area', JSON.stringify(area));
  renderAreaChip(); setComposer(true); loadDirectory(); updatePeek();
}

// Quick topic chips under the chat, shown until the first message.
function renderStarters() {
  const box = $('#starters');
  const show = Boolean(area) && userTurns.length === 0;
  box.hidden = !show;
  if (!show) return;
  box.replaceChildren(...TOPICS.filter((x) => !x.ask).map((tp) => {
    const b = el('button', 'pic-chip'); b.type = 'button'; b.dataset.need = tp.need;
    b.append(art(tp.id, 64), el('span', null, topicLabel(tp.id)));
    b.onclick = () => startTopic(tp);
    return b;
  }));
}

// ---------- Area, asked inside the chat ----------
function renderAreaChip() {
  const b = $('#areaChip');
  b.hidden = !area;
  if (!area) return;
  b.replaceChildren(icon('pin'), document.createTextNode(areaName()));
  b.title = t('change');
  b.setAttribute('aria-label', `${areaName()}. ${t('change')}`);
}

function askArea() {
  const opt = (v, label) => { const o = el('option', null, label); o.value = v; return o; };
  const form = el('form', 'area-form');
  const city = el('select'); city.id = 'citySelect';
  city.append(opt('', t('choose')), ...Object.keys(serviceArea.cities).sort().map((c) => opt(c, c)), opt('__other', t('elsewhere')));
  const county = el('select'); county.id = 'countySelect';
  county.append(opt('', t('choose')), ...serviceArea.counties.map((c) => opt(c, `${c} County`)), opt('__other', t('elsewhere')));
  const l1 = el('label'); l1.append(el('span', null, t('cityLabel')), city);
  const l2 = el('label'); l2.append(el('span', null, t('countyLabel')), county);
  const go = el('button', 'primary', t('save')); go.type = 'submit';
  const slot = el('div');
  form.append(l1, l2, go, slot);
  const msg = say([el('p', null, t('areaAsk')), form]);
  setComposer(false);
  form.onsubmit = (e) => {
    e.preventDefault();
    const c = city.value, k = county.value;
    if (c === '__other' || k === '__other' || (!c && !k)) return showOutside(slot);
    area = c ? { city: c, county: serviceArea.cities[c] } : { city: null, county: k };
    localStorage.setItem('area', JSON.stringify(area));
    msg.replaceChildren(el('p', null, t('areaSet').replace('{area}', areaName())));
    renderAreaChip(); setComposer(true); renderStarters(); loadDirectory(); updatePeek(); renderHome();
  };
  city.focus({ preventScroll: true });
}

// Outside the service area: short message in English and Spanish, nothing saved.
function showOutside(target) {
  localStorage.removeItem('area'); area = null; renderAreaChip(); updatePeek();
  const box = el('div', 'outside');
  box.setAttribute('role', 'alert');
  box.append(el('p', null, 'Sorry, this app only covers Central Texas for now (Travis, Williamson, Hays, Bastrop and Caldwell counties). If this is an emergency, call 911.'),
    el('p', null, 'Lo sentimos, por ahora esta app solo cubre el centro de Texas. Si es una emergencia, llame al 911.'));
  (target || log).replaceChildren(box);
}

$('#areaChip').onclick = () => { askArea(); };

// ---------- Sending ----------
const field = $('#reportText');
const autosize = () => { field.style.height = 'auto'; field.style.height = Math.min(field.scrollHeight, 140) + 'px'; };
field.addEventListener('input', () => { autosize(); $('#reportForm .send').disabled = busy || !field.value.trim(); });
field.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#reportForm').requestSubmit(); }
});
$('#reportForm').onsubmit = (e) => { e.preventDefault(); const m = field.value.trim(); if (m && !busy) send(m); };

// Shown when the message was too vague: the resident picks, we do not guess.
function clarifyChips() {
  const box = el('div', 'starters clarify');
  box.append(...TOPICS.filter((x) => !x.ask).map((tp) => {
    const b = el('button', 'pic-chip'); b.type = 'button'; b.dataset.need = tp.need;
    b.append(art(tp.id, 64), el('span', null, topicLabel(tp.id)));
    b.onclick = () => startTopic(tp);
    return b;
  }));
  return box;
}

// Tapping a topic: either start a report for it, or ask the resident to describe it in the chat.
function startTopic(tp) {
  if (busy) return;
  if (!area) { setSheet(false); document.querySelector('#citySelect')?.focus(); return; }
  if (tp.ask) {
    userTurns.push(topicLabel(tp.id)); renderStarters();
    say(topicLabel(tp.id), 'user'); sayBot(t(tp.ask));
    setSheet(false); field.placeholder = t('followUp');
    if (!mobile.matches) field.focus();
    return;
  }
  send(topicLabel(tp.id), { issue: tp.id });
}

async function send(message, opts = {}) {
  if (busy || !area) return;
  busy = true;
  userTurns.push(message);
  field.value = ''; autosize(); renderStarters();
  field.placeholder = t('followUp');
  say(message, 'user');
  const pending = say(t('thinking'), 'bot pending');
  $('#reportForm .send').disabled = true;
  try {
    const r = await post('/api/report', { message, lang, area, issue: opts.issue });
    if (r.outside) { pending.remove(); area = null; localStorage.removeItem('area'); renderAreaChip(); updatePeek(); showOutside(say(el('div')).firstChild); return; }
    if (r.clarify) {
      pending.className = 'msg bot';
      pending.replaceChildren(el('p', null, t('clarifyQ')), clarifyChips());
      log.scrollTop = log.scrollHeight;
      return;
    }
    openTopic(r, opts.issue);
    const u = r.classification.urgency;
    const parts = [el('p', 'urg-line', t('urgency')[u])];
    if (r.aiNote === 'limit') parts.push(el('p', 'muted', t('aiLimit')));
    if (r.explanation) parts.push(textWithNumbers('p', r.explanation));
    parts.push(el('p', null, t('boardReady')), suggestions());
    pending.className = 'msg bot' + (u === 'red' ? ' urgent-red' : '');
    pending.replaceChildren(...parts);
    log.scrollTop = log.scrollHeight;
  } catch (e) {
    console.error(e);
    pending.className = 'msg bot urgent-red';
    pending.replaceChildren(el('p', null, t('error')));
  } finally {
    busy = false; $('#reportForm .send').disabled = !field.value.trim();
    if (!mobile.matches) field.focus({ preventScroll: true });
  }
}

// ---------- Board: views and steps ----------
const shell = $('#shell');
const STEP_ORDER = ['now', 'prepare', 'call', 'write'];
let view = 'home', prevView = 'home', step = 'now';
let topic = null;            // { r, issue, title, steps: [...] } while a problem is open
const panelFor = { home: '#home', check: '#check', directory: '#directory' };
const stepLabel = (s) => t('step' + s[0].toUpperCase() + s.slice(1));

function setView(v, s) {
  if (v === 'check' || v === 'directory') { if (view !== 'check' && view !== 'directory') prevView = view; }
  view = v; if (s) step = s;
  document.querySelectorAll('.panel').forEach((p) => { p.hidden = true; });
  const showing = v === 'topic' ? $('#s-' + step) : $(panelFor[v]);
  showing.hidden = false;

  // header: back button and title
  const back = $('#backBtn'), urg = $('#bUrg');
  back.hidden = v === 'home';
  $('#backLabel').textContent = v === 'topic' ? t('allTopics') : t('back');
  urg.hidden = v !== 'topic';
  if (v === 'topic') {
    $('#bTitle').textContent = topic.title;
    const ba = $('#bArt'); ba.replaceChildren(); ba.hidden = !topic.art; if (topic.art) ba.append(art(topic.art, 44));
    const u = topic.r.classification.urgency;
    urg.textContent = t('urgency')[u]; urg.className = `urgchip ${u}`;
  } else {
    $('#bArt').hidden = true;
    $('#bTitle').textContent = v === 'check' ? t('toolCheck') : v === 'directory' ? t('toolDir') : t('boardHome');
  }

  // step bar: only the steps this problem has, numbered in order
  const bar = $('#stepbar');
  bar.hidden = v !== 'topic';
  if (v === 'topic') {
    let n = 0;
    STEP_ORDER.forEach((name) => {
      const tab = $('#tab-' + name), has = topic.steps.includes(name);
      tab.hidden = !has;
      if (has) { tab.querySelector('i').textContent = ++n; }
      const on = name === step;
      tab.setAttribute('aria-selected', String(on)); tab.tabIndex = on ? 0 : -1;
    });
  }
  $('.panels').scrollTop = 0;
  updatePeek(); updateProgressBar();
}

function goBack() {
  if (view === 'topic') setView('home');
  else setView(prevView === 'topic' && topic ? 'topic' : 'home');
}
$('#backBtn').onclick = goBack;

$('#stepbar').addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b) setView('topic', b.dataset.step); });
$('#stepbar').addEventListener('keydown', (e) => {
  const list = topic.steps, i = list.indexOf(step), dir = document.documentElement.dir === 'rtl' ? -1 : 1;
  let next = null;
  if (e.key === 'ArrowRight') next = i + dir; else if (e.key === 'ArrowLeft') next = i - dir; else if (e.key === 'Home') next = 0; else if (e.key === 'End') next = list.length - 1;
  if (next == null) return;
  e.preventDefault(); setView('topic', list[(next + list.length) % list.length]); $('#tab-' + step).focus();
});

// Each step ends with the one obvious next move.
function nextRow(from) {
  const row = el('div', 'next-row');
  const i = topic.steps.indexOf(from), nxt = topic.steps[i + 1];
  const b = el('button', 'primary next'); b.type = 'button';
  if (nxt) { b.append(document.createTextNode(t('nextTo').replace('{step}', stepLabel(nxt))), icon('forward')); b.onclick = () => setView('topic', nxt); }
  else { b.textContent = t('startOver'); b.onclick = () => setView('home'); }
  row.append(b);
  return row;
}

// Phone sheet
function setSheet(open) {
  shell.classList.toggle('open', open);
  $('#peek').setAttribute('aria-expanded', String(open));
  document.querySelector('.chat').inert = open && mobile.matches;
  if (open) $('#board').focus({ preventScroll: true }); else if (mobile.matches) $('#peek').focus({ preventScroll: true });
}
$('#peek').onclick = () => setSheet(!shell.classList.contains('open'));
$('#closeBoard').onclick = () => setSheet(false);
shell.addEventListener('click', (e) => { if (e.target === shell && shell.classList.contains('open')) setSheet(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shell.classList.contains('open')) setSheet(false); });
mobile.addEventListener('change', () => { document.querySelector('.chat').inert = false; shell.classList.remove('open'); });

function updatePeek() {
  const peek = $('#peek');
  peek.hidden = !area;
  if (!area) return;
  const dot = $('#peekDot');
  if (topic && view === 'topic') {
    const u = topic.r.classification.urgency;
    dot.className = 'peek-dot ' + u; dot.hidden = false;
    $('#peekText').textContent = `${topic.title} · ${t('urgency')[u]}`;
  } else {
    dot.hidden = true;
    $('#peekText').textContent = topic ? `${t('boardHome')}: ${topic.title}` : t('homeTitle');
  }
  peek.setAttribute('aria-label', `${t('openBoard')}: ${$('#peekText').textContent}`);
}

// ---------- Home: pick a problem ----------
function tile(tp) {
  const b = el('button', 'tile'); b.type = 'button'; b.dataset.need = tp.need;
  const pic = el('span', 'tile-art'); pic.append(art(tp.id, 140));
  b.append(pic, el('span', 'tile-label', topicLabel(tp.id)));
  const hint = (t('topicsSub') || {})[tp.id]; if (hint) { b.title = hint; b.setAttribute('aria-description', hint); }
  b.onclick = () => startTopic(tp);
  return b;
}
function tool(iconName, title, sub, to) {
  const b = el('button', 'tool'); b.type = 'button';
  const txt = el('span', 'tool-text'); txt.append(el('strong', null, title), el('span', null, sub));
  b.append(icon(iconName), txt, icon('forward'));
  b.onclick = () => { setView(to); };
  return b;
}
function renderHome() {
  const home = $('#home');
  const parts = [];
  if (topic) {
    const cont = el('button', 'tool resume'); cont.type = 'button';
    const txt = el('span', 'tool-text'); txt.append(el('strong', null, topic.title), el('span', null, t('urgency')[topic.r.classification.urgency] + (topic.primaryKit ? ' · ' + t('kitProgress').replace('{done}', progDone(topic.primaryKit)).replace('{total}', stagesOf(topic.primaryKit).length) : '')));
    cont.append(icon('forward'), txt);
    cont.onclick = () => setView('topic', topic.steps.includes(step) ? step : 'now');
    parts.push(cont);
  }
  parts.push(el('h2', 'home-title', t('homeTitle')), el('p', 'note', t('homeSub')));
  const grid = el('div', 'tiles'); grid.append(...TOPICS.map(tile));
  parts.push(grid);
  const tools = el('div', 'tools'); tools.append(el('h3', 'section-title', t('homeTools')),
    tool('list', t('toolCheck'), t('toolCheckSub'), 'check'), tool('globe', t('toolDir'), t('toolDirSub'), 'directory'));
  parts.push(tools);
  if (scenarios.length) {
    const demo = el('div', 'demos'); demo.append(el('h3', 'section-title', t('demosTitle')));
    const chips = el('div', 'chips');
    scenarios.forEach((s) => { const b = el('button', null, s.title[lang] || s.title.en); b.type = 'button'; b.onclick = () => { useDemoArea(s); send(s.text[lang] || s.text.en); }; chips.append(b); });
    demo.append(chips); parts.push(demo);
  }
  home.replaceChildren(...parts);
}


// ---------- Progress timeline: stages the resident ticks off, each stamped with its date ----------
const loadProg = () => { try { return JSON.parse(localStorage.getItem('progress') || '{}'); } catch { return {}; } };
let prog = loadProg();
const saveProg = () => localStorage.setItem('progress', JSON.stringify(prog));
const stagesOf = (kitId) => kitData.kits[kitId]?.stages || [];
const progDone = (kitId) => stagesOf(kitId).filter((_, i) => prog[kitId]?.[i]).length;
const shortDate = (iso) => { try { return new Date(iso + 'T12:00:00').toLocaleDateString({ zh: 'zh-CN' }[lang] || lang, { month: 'short', day: 'numeric' }); } catch { return iso; } };

function updateProgressBar() {
  const bh = $('.bhead'), k = topic?.primaryKit;
  const on = Boolean(k && view === 'topic' && stagesOf(k).length);
  bh.classList.toggle('has-prog', on);
  if (on) bh.style.setProperty('--pct', Math.round((progDone(k) / stagesOf(k).length) * 100) + '%');
}

function progressCard(kitId) {
  const stages = stagesOf(kitId);
  const card = el('article', 'flyer paperish timeline-board');
  card.append(el('h3', null, t('progressTitle')));
  const count = el('p', 'progress'); count.setAttribute('aria-live', 'polite'); card.append(count);
  card.append(el('p', 'meta', t('progressHint')));
  const ol = el('ol', 'stages');
  const refresh = () => {
    const done = progDone(kitId);
    count.textContent = t('kitProgress').replace('{done}', done).replace('{total}', stages.length);
    count.style.setProperty('--pct', Math.round((done / stages.length) * 100) + '%');
    updateProgressBar();
  };
  stages.forEach((s, i) => {
    const li = el('li'); const b = el('button', 'stage'); b.type = 'button'; b.setAttribute('role', 'checkbox');
    const mark = el('span', 'stage-mark'); mark.append(icon('check'));
    const txt = el('span', 'stage-text'); txt.append(el('span', 'stage-name', pickL(s)));
    const when = el('span', 'stage-date'); txt.append(when);
    b.append(mark, txt);
    const paint = () => { const d = prog[kitId]?.[i]; b.setAttribute('aria-checked', String(Boolean(d))); li.classList.toggle('done', Boolean(d)); when.textContent = d ? shortDate(d) : ''; };
    b.onclick = () => {
      prog[kitId] = prog[kitId] || {};
      if (prog[kitId][i]) delete prog[kitId][i]; else prog[kitId][i] = new Date().toISOString().slice(0, 10);
      saveProg(); paint(); refresh();
    };
    paint(); li.append(b); ol.append(li);
  });
  card.append(ol); refresh();
  return card;
}

// ---------- My plan: print it, or open it in the resident's own email app. Nothing is sent by us. ----------
function planText() {
  const r = topic.r, k = topic.primaryKit, out = [];
  out.push(`${t('planTitle')}   (${todayText()})`, `${topic.title}: ${t('urgency')[r.classification.urgency]}`, '');
  out.push(t('planFirst')); r.steps.forEach((s, i) => out.push(`${i + 1}. ${s}`)); out.push('');
  if (k) {
    out.push(t('planProgress')); stagesOf(k).forEach((s, i) => { const d = prog[k]?.[i]; out.push(`[${d ? 'x' : ' '}] ${pickL(s)}${d ? '  (' + d + ')' : ''}`); }); out.push('');
    const todo = [];
    topic.kitIds.forEach((id) => kitData.kits[id].checklist.forEach((g, gi) => g.items.forEach((it, ii) => { if (!checks[`${id}:${gi}:${ii}`]) todo.push(pickL(it)); })));
    if (todo.length) { out.push(t('planTodo')); todo.slice(0, 12).forEach((x) => out.push('- ' + x)); out.push(''); }
  }
  out.push(t('planCall')); r.contacts.slice(0, 5).forEach((c) => out.push(`- ${c.name}${c.phone ? ': ' + c.phone : ''}${c.url ? '  ' + c.url : ''}`));
  out.push('', t('planNote'));
  return out.join('\n');
}
// mailto: links have length limits, so long text is shortened. Print always has everything.
function openMail(subject, body) {
  let text = body;
  const build = (x) => `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(x)}`;
  while (build(text).length > 1900 && text.length > 200) text = text.slice(0, Math.floor(text.length * 0.9));
  if (text !== body) text = text.replace(/\s+\S*$/, '') + '\n' + t('mailTooLong');
  const a = document.createElement('a'); a.href = build(text); a.click();
}
function shareRow() {
  const box = el('div', 'share'); box.append(el('p', 'note', t('shareHelp')));
  const acts = el('div', 'acts');
  const em = el('button', 'act primary-act'); em.type = 'button'; em.append(icon('mail'), document.createTextNode(t('emailPlan'))); em.onclick = () => openMail(`Austin4all: ${topic.title}`, planText());
  const pr = el('button', 'act'); pr.type = 'button'; pr.append(icon('print'), document.createTextNode(t('printPlan'))); pr.onclick = () => printText(planText());
  acts.append(em, pr); box.append(acts);
  return box;
}

// Suggestion chips under the chat reply: the next things worth doing.
function suggestions() {
  const wrap = el('div', 'sugs'); wrap.append(el('p', 'sug-title', t('sugTitle')));
  const row = el('div', 'chips');
  const jump = (s) => { setView('topic', s); if (mobile.matches) setSheet(true); };
  const add = (label, fn, primary) => { const b = el('button', primary ? 'sug first' : 'sug', label); b.type = 'button'; b.onclick = fn; row.append(b); };
  if (topic.steps.includes('prepare')) add(t('sugPrepare'), () => jump('prepare'), true);
  add(t('sugCall'), () => jump('call'), !topic.steps.includes('prepare'));
  if (topic.steps.includes('write')) add(t('sugWrite'), () => jump('write'));
  add(t('sugEmail'), () => openMail(`Austin4all: ${topic.title}`, planText()));
  wrap.append(row);
  return wrap;
}

// ---------- Flyers ----------
function flyer(c, { badge, withDraft = false } = {}) {
  const isLive = c.origin === 'live';
  const f = el('article', 'flyer' + (badge === 'likely' ? ' likely' : '') + (isLive ? ' live' : ''));
  f.dataset.need = (c.needs && c.needs[0]) || '';
  const top = el('div', 'badges');
  if (badge) top.append(el('span', 'badge' + (badge === 'likely' ? ' solid' : ''), t(badge)));
  if (c.provider) top.append(el('span', 'badge', t('providers')[c.provider] || c.provider));
  if (c.status === 'verify') top.append(el('span', 'badge', t('verify')));
  f.append(top, el('h3', null, c.name), textWithNumbers('p', c.why));
  const dl = el('dl');
  const row = (k, v) => {
    if (v) dl.append(el('dt', null, t(k)), textWithNumbers('dd', v));
    else if (isLive && c.extracted) dl.append(el('dt', null, t(k)), el('dd', 'muted', t('checkLink')));
  };
  if (c.coverage !== 'all') row('coverage', c.coverage);
  row('qualifies', c.qualifies); row('bring', c.bring);
  f.append(dl);
  if (c.how) f.append(textWithNumbers('p', c.how, 'how'));

  const acts = el('div', 'acts');
  if (c.url) { const a = el('a', 'act'); a.href = c.url; a.target = '_blank'; a.rel = 'noopener'; a.append(icon('globe'), document.createTextNode(t('website'))); acts.append(a); }
  if (withDraft && !['911', '988'].includes(c.id)) { const b = el('button', 'act'); b.type = 'button'; b.append(icon('mail'), document.createTextNode(t('draft'))); b.onclick = () => draftFor(c, f); acts.append(b); }
  if (acts.children.length) f.append(acts);

  const meta = el('p', 'meta', `${t('checkedOn')} ${c.checked}`);
  if (c.source) { const s = el('a', null, t('source')); s.href = c.source; s.target = '_blank'; s.rel = 'noopener'; meta.append(' · ', s); }
  f.append(meta);

  // The tear-off tab: dials, then tears away and leaves a "called" mark.
  if (c.phone) {
    const strip = el('div', 'tearoff');
    const a = el('a', 'tear'); a.href = 'tel:' + c.phone.replace(/[^0-9]/g, ''); a.dataset.called = t('called');
    a.setAttribute('aria-label', `${t('call')} ${c.name} ${c.phone}`);
    const num = document.createElement('bdi'); num.dir = 'ltr'; num.textContent = c.phone;
    const lab = el('span'); lab.append(num, el('span', 'hint', t('tearHint')));
    a.append(icon('phone'), lab);
    a.addEventListener('click', () => { a.classList.add('torn'); });
    strip.append(a);
    f.append(strip);
  }
  return f;
}

function speakBox() {
  const box = el('p', 'speak');
  box.append(document.createTextNode(t('sayThis')), Object.assign(el('b', null, `“${t('phoneLang')}, interpreter please.”`), { dir: 'ltr' }), document.createTextNode(t('sayThisNote')));
  return box;
}

// Draft a message the resident reviews and sends themselves. The app never sends it.
async function draftFor(c, card) {
  card.querySelector('.draft')?.remove();
  const box = el('div', 'draft');
  box.append(el('p', 'muted', t('thinking')));
  card.querySelector('.acts').after(box);
  try {
    const r = await post('/api/draft', { message: userTurns.slice(-3).join('\n').slice(-1500), lang, area, contactId: c.id });
    const ta = el('textarea'); ta.rows = 10; ta.value = r.text; ta.setAttribute('aria-label', t('draftTitle'));
    const copy = el('button', 'primary', t('copy')); copy.type = 'button';
    copy.onclick = async () => { await navigator.clipboard.writeText(ta.value); copy.textContent = t('copied'); };
    const em = el('button', 'act'); em.type = 'button'; em.append(icon('mail'), document.createTextNode(t('emailLetter'))); em.onclick = () => openMail(c.name, ta.value);
    const row = el('div', 'acts'); row.append(copy, em);
    box.replaceChildren(el('strong', null, t('draftTitle')), ta, row, el('p', 'muted', `${t('sendVia')} ${c.name}.`));
    ta.focus();
  } catch { box.replaceChildren(el('p', null, t('error'))); }
}

// ---------- Open a problem: build its four steps ----------
function openTopic(r, pickedIssue) {
  const kitIds = r.kits || [];
  const kits = kitIds.map((id) => kitData.kits[id]).filter(Boolean);
  const hasPrepare = kits.length > 0;
  const tplIds = [...new Set(kits.flatMap((k) => k.templates))];
  const hasWrite = tplIds.length > 0;
  const steps = ['now', ...(hasPrepare ? ['prepare'] : []), 'call', ...(hasWrite ? ['write'] : [])];
  const title = pickedIssue ? topicLabel(pickedIssue) : (t('needs')[r.classification.needs[0]] || t('boardHome'));
  topic = { r, issue: r.classification.issue, title, art: ART[pickedIssue] ? pickedIssue : null, steps, kitIds, tplIds, primaryKit: kitIds.find((id) => stagesOf(id).length) || null };
  letterUpdaters.length = 0;

  $('#s-now').replaceChildren(...nowPanel(r), ...(topic.primaryKit ? [progressCard(topic.primaryKit)] : []), shareRow(), nextRow('now'));
  $('#s-prepare').replaceChildren(...(hasPrepare ? kitIds.flatMap(prepareParts) : []), ...(hasPrepare ? [nextRow('prepare')] : []));
  $('#s-call').replaceChildren(...callPanel(r, kitIds), nextRow('call'));
  $('#s-write').replaceChildren(...(hasWrite ? writePanel(tplIds) : []), ...(hasWrite ? [nextRow('write')] : []));
  renderHome();
  setView('topic', 'now');
}

function nowPanel(r) {
  const u = r.classification.urgency;
  const out = [];
  const urg = el('article', `flyer urg ${u}`);
  const head = el('div', 'urg-head'); head.append(icon(URG_ICON[u]), el('strong', null, t('urgency')[u]));
  const body = el('div', 'urg-body');
  r.classification.needs.forEach((n) => { const c = el('span', 'needs-chip', t('needs')[n] || n); c.dataset.need = n; body.append(c); });
  urg.append(head, body); out.push(urg);
  const steps = el('article', 'flyer steps'); steps.dataset.need = r.classification.needs[0] || '';
  steps.append(el('h3', null, t('firstSteps')));
  if (r.stepsFallback) steps.append(el('p', 'muted', t('englishOnly')));
  const ol = el('ol'); r.steps.forEach((s) => ol.append(textWithNumbers('li', s))); steps.append(ol);
  out.push(steps);
  if (r.explanation) { const ai = el('article', 'flyer'); ai.dataset.need = r.classification.needs[0] || ''; ai.append(el('h3', null, t('aiTitle')), textWithNumbers('p', r.explanation)); out.push(ai); }
  return out;
}

// Live programs load after the checked answer, so people never wait for them.
// Only issue types and the area are sent, never what the person typed.
let liveRun = 0;
async function loadLive(box, issueIds) {
  const run = ++liveRun;
  box.replaceChildren(el('h3', 'section-title', t('liveTitle')), el('p', 'note', t('liveLoading')));
  try {
    const r = await post('/api/live', { issueIds, lang, area });
    if (run !== liveRun) return; // a newer report replaced this one
    if (!r.cards?.length) return box.replaceChildren(el('h3', 'section-title', t('liveTitle')), el('p', 'note', t('liveNone')));
    box.replaceChildren(el('h3', 'section-title', t('liveTitle')), el('p', 'live-note', t('liveNote')), ...r.cards.map((c) => flyer(c, { badge: 'liveBadge' })));
  } catch (e) {
    console.error(e);
    if (run === liveRun) box.replaceChildren();
  }
}

function callPanel(r, kitIds) {
  const out = [];
  kitIds.forEach((id) => {
    const kit = kitData.kits[id]; if (!kit) return;
    const sc = el('article', 'flyer script'); sc.append(el('h3', null, t('kitScript')));
    const pre = el('pre', null, pickL(kit.script)); pre.dir = 'auto'; sc.append(pre);
    const cp = el('button', 'act'); cp.type = 'button'; cp.textContent = t('copyScript'); cp.onclick = () => copyText(cp, pickL(kit.script));
    const acts = el('div', 'acts'); acts.append(cp); sc.append(acts);
    out.push(sc);
  });
  out.push(el('h3', 'section-title', t('contactsTitle')));
  out.push(...(r.contacts.length ? r.contacts.map((c) => flyer(c, { withDraft: true })) : [el('p', 'note', t('noOffices'))]), speakBox());
  const liveBox = el('div', 'live-section');
  out.push(liveBox);
  loadLive(liveBox, [r.classification.issue, ...(r.classification.related || [])]);
  const refs = [];
  if (r.sources?.length) {
    const s = el('p', 'sources', t('sources') + ' ');
    r.sources.forEach((src, i) => {
      let label = src.title; try { if (!label || label.startsWith('http')) label = new URL(src.url).hostname.replace('www.', ''); } catch {}
      const a = el('a', null, src.trusted ? label : `${label} (${t('community')})`); a.href = src.url; a.target = '_blank'; a.rel = 'noopener';
      s.append(a); if (i < r.sources.length - 1) s.append(' · ');
    });
    refs.push(s);
  }
  out.push(...refs);
  return out;
}

// ---------- Action kit pieces ----------
const pickL = (o) => (o ? (o[lang] ?? o.en ?? '') : '');
const kitLangOk = () => lang === 'en' || lang === 'es';
const MULTILINE = new Set(['problems', 'household', 'medicines', 'conditions']);
const loadChecks = () => { try { return JSON.parse(localStorage.getItem('checks') || '{}'); } catch { return {}; } };
let checks = loadChecks();
const saveChecks = () => localStorage.setItem('checks', JSON.stringify(checks));
const QUALIFY_KITS = new Set(['eviction', 'rent_help', 'food', 'health', 'utility']);
const KIT_NEED = { eviction: 'housing', rent_help: 'housing', repairs: 'housing', utility: 'services', food: 'basics', health: 'health', legal: 'legal', report: 'environment', work: 'work', pets: 'basics', general: '' };

function todayText() {
  try { return new Date().toLocaleDateString({ zh: 'zh-CN' }[lang] || lang, { year: 'numeric', month: 'long', day: 'numeric' }); } catch { return new Date().toDateString(); }
}
// Fill [[field]] with what the resident typed, or a visible blank like [Your name].
function fillLetter(tpl) {
  return pickL(tpl.body).replace(/\[\[(\w+)\]\]/g, (_, k) => {
    if (k === 'today') return todayText();
    const v = (formVals[k] || '').trim();
    if (v) return v;
    const label = pickL(kitData.fields[k]).replace(/\s*\(.*$/, '');
    return `[${label || k}]`;
  });
}
async function copyText(btn, text, doneKey = 'copied') {
  try { await navigator.clipboard.writeText(text); } catch { return; }
  const old = btn.textContent; btn.textContent = t(doneKey);
  setTimeout(() => { btn.textContent = old; }, 1600);
}
function printText(text) { $('#printSheet').textContent = text; window.print(); }

function kitProgress(box, kitId, total) {
  const done = Object.keys(checks).filter((k) => k.startsWith(kitId + ':') && checks[k]).length;
  box.textContent = t('kitProgress').replace('{done}', done).replace('{total}', total);
  box.style.setProperty('--pct', `${total ? Math.round((done / total) * 100) : 0}%`);
}

// Prepare: what usually happens, what to gather, what not to do, and the qualify tool.
function prepareParts(kitId) {
  const kit = kitData.kits[kitId];
  const out = [];
  const head = el('article', 'flyer kit-head'); head.dataset.need = KIT_NEED[kitId] || '';
  head.append(el('h2', null, pickL(kit.title)), el('p', 'lead', pickL(kit.intro)));
  if (!kitLangOk()) head.append(el('p', 'meta', t('kitEnglishOnly')));
  out.push(head);

  if (kit.timeline.length) {
    const tl = el('article', 'flyer paperish'); tl.append(el('h3', null, t('kitTimeline')));
    const ol = el('ol', 'timeline'); kit.timeline.forEach((s) => ol.append(el('li', null, pickL(s)))); tl.append(ol);
    if (kit.timelineNote) tl.append(el('p', 'meta', pickL(kit.timelineNote)));
    out.push(tl);
  }

  // Ticks are remembered on this device. Only "kit:group:item" keys are stored: no text, no personal data.
  const total = kit.checklist.reduce((n, g) => n + g.items.length, 0);
  const cl = el('article', 'flyer paperish checklist');
  const progress = el('p', 'progress'); progress.setAttribute('aria-live', 'polite');
  cl.append(progress);
  kit.checklist.forEach((g, gi) => {
    const grp = el('fieldset', 'group'); grp.append(el('legend', null, pickL(g.group)));
    g.items.forEach((item, ii) => {
      const key = `${kitId}:${gi}:${ii}`;
      const row = el('label', 'tick'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = Boolean(checks[key]);
      cb.onchange = () => { if (cb.checked) checks[key] = 1; else delete checks[key]; saveChecks(); kitProgress(progress, kitId, total); };
      row.append(cb, el('span', null, pickL(item))); grp.append(row);
    });
    cl.append(grp);
  });
  kitProgress(progress, kitId, total);
  out.push(cl);

  if (kit.dont.length) {
    const d = el('article', 'flyer dont'); d.append(el('h3', null, t('kitDont')));
    const ul = el('ul'); kit.dont.forEach((s) => ul.append(el('li', null, pickL(s)))); d.append(ul);
    out.push(d);
  }
  if (QUALIFY_KITS.has(kitId)) {
    const q = el('button', 'tool qualify'); q.type = 'button';
    const txt = el('span', 'tool-text'); txt.append(el('strong', null, t('toolCheck')), el('span', null, t('toolCheckSub')));
    q.append(icon('list'), txt, icon('forward')); q.onclick = () => setView('check');
    out.push(q);
  }
  if (kit.sources?.length) {
    const s = el('p', 'sources', t('kitSources') + ': ');
    kit.sources.forEach((src, i) => { const a = el('a', null, src.label); a.href = src.url; a.target = '_blank'; a.rel = 'noopener'; s.append(a); if (i < kit.sources.length - 1) s.append(' · '); });
    out.push(s);
  }
  return out;
}

// Write: letters and forms, filled in live as the resident types.
const letterUpdaters = [];
function writePanel(tplIds) {
  const out = [el('p', 'note', t('kitFill'))];
  tplIds.forEach((tid) => out.push(letterForm(tid)));
  out.push(el('p', 'note small', t('kitNote')));
  return out;
}
function letterForm(tid) {
  const tpl = kitData.templates[tid];
  const card = el('article', 'flyer letter-card');
  card.append(el('h3', null, pickL(tpl.title)), el('p', null, pickL(tpl.help)));
  const grid = el('div', 'fields');
  const preview = el('pre', 'letter'); preview.dir = 'auto';
  const refresh = () => { preview.textContent = fillLetter(tpl); };
  tpl.fields.forEach((f) => {
    const lab = el('label', MULTILINE.has(f) ? 'wide' : ''); lab.append(el('span', null, pickL(kitData.fields[f])));
    const input = MULTILINE.has(f) ? el('textarea') : el('input');
    if (!MULTILINE.has(f)) { input.type = f.includes('phone') ? 'tel' : 'text'; if (/amount|owed|rent_amount|can_pay|income|amount_due/.test(f)) input.inputMode = 'decimal'; }
    else input.rows = 3;
    input.value = formVals[f] || ''; input.dataset.field = f; input.autocomplete = 'off';
    input.addEventListener('input', () => {
      formVals[f] = input.value;
      document.querySelectorAll(`#s-write [data-field="${f}"]`).forEach((o) => { if (o !== input) o.value = input.value; });
      letterUpdaters.forEach((u) => u());
    });
    lab.append(input); grid.append(lab);
  });
  const sheet = el('div', 'sheet');
  sheet.append(el('h4', null, t('letter')), preview);
  const acts = el('div', 'acts');
  const copy = el('button', 'act'); copy.type = 'button'; copy.textContent = t('copy'); copy.onclick = () => copyText(copy, preview.textContent);
  const prt = el('button', 'act primary-act'); prt.type = 'button'; prt.textContent = t('print'); prt.onclick = () => printText(preview.textContent);
  const em = el('button', 'act'); em.type = 'button'; em.append(icon('mail'), document.createTextNode(t('emailLetter'))); em.onclick = () => openMail(pickL(tpl.title), preview.textContent);
  acts.append(copy, prt, em);
  card.append(grid, sheet, acts);
  letterUpdaters.push(refresh); refresh();
  return card;
}

// ---------- Tool: what may I qualify for ----------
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
  const cards = out.map(([id, badge]) => [entry(id), badge]).filter(([en]) => en && inArea(en)).map(([en, badge]) => flyer(en, { badge }));
  $('#results').replaceChildren(el('p', 'note', t('resultsNote')), ...cards, speakBox());
};

// ---------- Tool: directory and updates ----------
async function loadDirectory() {
  directory = await (await fetch(`/api/directory?lang=${lang}`)).json();
  const todo = el('details', 'todo');
  todo.append(el('summary', null, t('notVerified')), ...directory.todo.map((x) => el('p', 'muted', x)));
  $('#dirList').replaceChildren(...directory.entries.filter(inArea).map((e) => flyer(e)), todo);
}

$('#runCheck').onclick = async () => {
  const box = $('#freshness');
  box.replaceChildren(el('p', 'muted', t('checking')));
  try {
    const data = await (await fetch('/api/freshness', { method: 'POST' })).json();
    box.replaceChildren(...data.checks.map((c) => {
      const row = el('div', 'fresh-row');
      const a = el('a', null, c.url.replace(/^https?:\/\//, '').slice(0, 60)); a.href = c.url; a.target = '_blank'; a.rel = 'noopener';
      row.append(a, el('span', 'status-' + c.status, c.status));
      return row;
    }));
  } catch { box.replaceChildren(el('p', null, t('error'))); }
};

// ---------- Language ----------
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#lang').value = lang;
  document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((n) => { n.placeholder = t(n.dataset.i18nPlaceholder); });
  $('#reviewNote').textContent = NEEDS_REVIEW[lang];
  $('#knownChanges').replaceChildren(...t('known').map((k) => el('li', null, k)));
  $('#reportForm .send').setAttribute('aria-label', t('send'));
  renderAreaChip();
}

function startChat() {
  userTurns = []; topic = null;
  log.replaceChildren();
  field.placeholder = t('placeholder');
  sayBot(t('hello'));
  renderHome(); setView('home');
  if (area) { setComposer(true); renderStarters(); } else askArea();
  updatePeek();
}

$('#lang').onchange = async (e) => {
  lang = e.target.value; localStorage.setItem('lang', lang);
  applyLang(); await loadDirectory(); setSheet(false); startChat();
};

// ---------- Boot ----------
const [dir, sc, status, kitsRes] = await Promise.all([
  fetch(`/api/directory?lang=${lang}`).then((r) => r.json()),
  fetch('/api/scenarios').then((r) => r.json()),
  fetch('/api/status').then((r) => r.json()),
  fetch('/api/kits').then((r) => r.json()),
]);
serviceArea = dir.serviceArea; directory = dir; scenarios = sc.scenarios; kitData = kitsRes;
$('#mode').textContent = `Tavily ✓ · Claude ${status.ai ? '✓' : 'off'}`;
applyLang();
await loadDirectory();
startChat();
