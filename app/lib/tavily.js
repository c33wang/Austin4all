// Tavily search and extract. Uses TAVILY_API_KEY if set, otherwise the signed-in `tvly` CLI.
import { execFile } from 'node:child_process';

// Source tiers (see the assistance-agent spec):
//   1 = government, public agencies, ECHO, 2-1-1: any fact, including contacts and rules
//   2 = established nonprofits and companies: contacts and details for their own programs
//   3 = everything else: leads only, never the only source for a phone number or rule
export const TIER1 = [
  // Cities and city utilities
  'austintexas.gov', 'austinenergy.com', 'roundrocktexas.gov', 'georgetowntexas.gov', 'sanmarcostx.gov', 'cedarparktexas.gov',
  // Counties, health districts, local mental health authorities
  'traviscountytx.gov', 'wilcotx.gov', 'wcchd.org', 'hayscountytx.gov', 'bastropcounty.gov', 'co.caldwell.tx.us', 'centralhealth.net', 'apply4map.com',
  'integralcare.org', 'bbtrails.org', 'hillcountry.org',
  // Regional public agencies
  'capmetro.org', 'wfscapitalarea.com', 'austincc.edu',
  // State
  'hhs.texas.gov', 'yourtexasbenefits.com', 'twc.texas.gov', 'tceq.texas.gov', 'sll.texas.gov',
  // Federal
  'benefits.gov', 'usa.gov', 'healthcare.gov', 'uscis.gov', '988lifeline.org',
  // Continuum of care and 2-1-1
  'austinecho.org', 'unitedwayaustin.org',
];
export const TIER2 = [
  'texasgasservice.com', 'texaslifeline.org', 'texaslawhelp.org', 'centraltexasfoodbank.org', 'trla.org', 'communitycaretx.org',
  'caritasofaustin.org', 'salvationarmyaustin.org', 'immigrationlawhelp.org', 'americangateways.org',
];
export const TRUSTED_DOMAINS = [...TIER1, ...TIER2];

const matches = (host, list) => list.some((d) => host === d || host.endsWith('.' + d));
export function tierOf(url) {
  try {
    const h = new URL(url).hostname;
    if (matches(h, TIER1) || h.endsWith('.gov')) return 1;
    return matches(h, TIER2) ? 2 : 3;
  } catch { return 3; }
}
export const isTrusted = (url) => tierOf(url) <= 2;

const KEY = () => process.env.TAVILY_API_KEY;

// The agent picks a need; the query is built here from fixed words plus the place,
// so no text from the resident's message ever reaches the search engine.
export const NEED_QUERIES = {
  rent: 'emergency rental assistance program',
  shelter: 'emergency shelter how to get in',
  eviction_legal: 'free eviction legal help tenants',
  medical: 'low cost clinic health coverage uninsured',
  disability: 'disability services Medicaid waiver interest list',
  food: 'food pantry SNAP application help',
  utilities: 'utility bill assistance shutoff help',
  domestic_violence: 'domestic violence hotline emergency shelter',
  other: 'help for low income residents',
};
export const NEEDS = Object.keys(NEED_QUERIES);

// reach: 'local' = their city (or county if no city), 'county' = their county, 'region' = the Austin area.
export const REACHES = ['local', 'county', 'region'];
export function buildQuery(need, area, reach = 'local') {
  const place = reach === 'region' ? 'Austin area Central Texas'
    : reach === 'local' && area.city ? `${area.city} ${area.county} County Texas` : `${area.county} County Texas`;
  return `${NEED_QUERIES[need] || NEED_QUERIES.other} ${place}`;
}

// Trusted sites first; top up from the open web if fewer than 3 results (unless scope is 'trusted').
export async function search(query, { scope = 'open' } = {}) {
  const tag = (r) => ({ ...r, tier: tierOf(r.url), trusted: tierOf(r.url) <= 2 });
  const trusted = (await raw(query, TRUSTED_DOMAINS)).map(tag);
  if (trusted.length >= 3 || scope === 'trusted') return trusted;
  const open = await raw(`${query} Central Texas`, null).catch(() => []);
  const seen = new Set(trusted.map((r) => r.url));
  return [...trusted, ...open.filter((r) => !seen.has(r.url)).map(tag)];
}

async function raw(query, domains) {
  if (KEY()) {
    const r = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY()}` },
      body: JSON.stringify({ query, ...(domains ? { include_domains: domains } : {}), max_results: 5, search_depth: 'basic' }),
    });
    if (!r.ok) throw new Error(`Tavily search ${r.status}`);
    return (await r.json()).results || [];
  }
  const args = ['search', '--json', '--depth', 'basic', '--max-results', '5'];
  if (domains) args.push('--include-domains', domains.join(','));
  const data = JSON.parse(await cli([...args, query]));
  const first = Array.isArray(data) ? data[0] : data;
  if (first?.error) throw new Error(first.error);
  return first?.results || [];
}

export async function extract(url) {
  if (KEY()) {
    const r = await fetch('https://api.tavily.com/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY()}` },
      body: JSON.stringify({ urls: [url] }),
    });
    if (!r.ok) throw new Error(`Tavily extract ${r.status}`);
    return (await r.json()).results?.[0]?.raw_content || '';
  }
  const data = JSON.parse(await cli(['extract', '--json', url]));
  return data.results?.[0]?.raw_content || '';
}

function cli(args) {
  return new Promise((resolve, reject) => {
    execFile('tvly', args, { maxBuffer: 20 * 1024 * 1024, timeout: 60000 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`tvly failed: ${stderr || err.message}`));
      else resolve(stdout);
    });
  });
}
