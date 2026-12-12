// Tavily search and extract. Uses TAVILY_API_KEY if set, otherwise the signed-in `tvly` CLI.
import { execFile } from 'node:child_process';

export const TRUSTED_DOMAINS = [
  // Cities
  'austintexas.gov', 'austinenergy.com', 'roundrocktexas.gov', 'georgetowntexas.gov', 'sanmarcostx.gov', 'cedarparktexas.gov',
  // Counties and health districts
  'traviscountytx.gov', 'wilcotx.gov', 'wcchd.org', 'hayscountytx.gov', 'bastropcounty.gov', 'co.caldwell.tx.us', 'centralhealth.net', 'apply4map.com',
  // Regional and utilities
  'capmetro.org', 'texasgasservice.com', 'integralcare.org', 'bbtrails.org', 'hillcountry.org',
  // State
  'hhs.texas.gov', 'yourtexasbenefits.com', 'twc.texas.gov', 'tceq.texas.gov', 'texaslifeline.org', 'texaslawhelp.org', 'sll.texas.gov',
  // Federal
  'benefits.gov', 'usa.gov', 'healthcare.gov', 'uscis.gov', '988lifeline.org',
  // Nonprofits
  'unitedwayaustin.org', 'centraltexasfoodbank.org', 'trla.org', 'communitycaretx.org', 'caritasofaustin.org', 'salvationarmyaustin.org',
  'austinecho.org', 'immigrationlawhelp.org', 'americangateways.org', 'wfscapitalarea.com', 'austincc.edu',
];

export const isTrusted = (url) => {
  try { const h = new URL(url).hostname; return TRUSTED_DOMAINS.some((d) => h === d || h.endsWith('.' + d)); }
  catch { return false; }
};

const KEY = () => process.env.TAVILY_API_KEY;

// Trusted sites first; top up from the open web if fewer than 3 results.
export async function search(query) {
  const trusted = (await raw(query, TRUSTED_DOMAINS)).map((r) => ({ ...r, trusted: true }));
  if (trusted.length >= 3) return trusted;
  const open = await raw(`${query} Central Texas`, null).catch(() => []);
  const seen = new Set(trusted.map((r) => r.url));
  return [...trusted, ...open.filter((r) => !seen.has(r.url)).map((r) => ({ ...r, trusted: isTrusted(r.url) }))];
}

// Live program finder: trusted sites only, deeper search. Never tops up from the open web.
export async function searchTrusted(query, { max = 6 } = {}) {
  const results = await raw(query, TRUSTED_DOMAINS, { depth: 'advanced', max });
  return results.filter((r) => isTrusted(r.url)).map((r) => ({ ...r, trusted: true }));
}

// Extract several pages in one call. `query` asks Tavily to put the most relevant parts first.
export async function extractMany(urls, query) {
  if (!urls.length) return [];
  let data;
  if (KEY()) {
    const r = await fetch('https://api.tavily.com/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY()}` },
      body: JSON.stringify({ urls, ...(query ? { query } : {}) }),
    });
    if (!r.ok) throw new Error(`Tavily extract ${r.status}`);
    data = await r.json();
  } else {
    data = JSON.parse(await cli(['extract', '--json', ...(query ? ['--query', query] : []), ...urls]));
  }
  if (data?.error) throw new Error(String(data.error).slice(0, 200));
  return (data.results || []).map((r) => ({ url: r.url, title: r.title || '', text: r.raw_content || '' }));
}

async function raw(query, domains, { depth = 'basic', max = 5 } = {}) {
  if (KEY()) {
    const r = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY()}` },
      body: JSON.stringify({ query, ...(domains ? { include_domains: domains } : {}), max_results: max, search_depth: depth }),
    });
    if (!r.ok) throw new Error(`Tavily search ${r.status}`);
    return (await r.json()).results || [];
  }
  const args = ['search', '--json', '--depth', depth, '--max-results', String(max)];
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
