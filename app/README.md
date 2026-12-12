# Austin4all

Community help for **Central Texas**, built on **Claude** and **Tavily**. A resident describes a problem in plain words, in any language. The app tells them:

- how urgent it is
- what to do first
- which office to contact and why
- how to follow up, with a draft message they review and send themselves

**Service area:** Travis, Williamson, Hays, Bastrop and Caldwell counties. Cities: Austin, Round Rock, Georgetown, Cedar Park, Leander, Pflugerville, Hutto, Taylor, Manor, Kyle, Buda, San Marcos, Bastrop and Lockhart. The resident gives a **ZIP code** only. Anyone outside the area gets a short message in English and Spanish (call 911 in an emergency), and nothing is processed or saved.

Guía en español: [README.es.md](README.es.md) · Demo walkthrough: [DEMO.md](DEMO.md) · Guide for residents: [public/guide.html](public/guide.html) (served at /guide.html)

## Run it

Needs Node 20.12 or newer. There is nothing to install.

```bash
cd app
node server.js        # http://localhost:3000
node --test           # unit tests
```

| Setting | What it does |
|---|---|
| `ANTHROPIC_API_KEY` | Turns on Claude. Without it, the app runs on the verified directory and rule-based triage. |
| `CLAUDE_FAST_MODEL` | Model that classifies the problem. Default `claude-haiku-5-5`. |
| `CLAUDE_STRONG_MODEL` | Model that researches with Tavily, writes the action plan and drafts messages. Default `claude-sonnet-5-5`. |
| `CLAUDE_MAX_OUTPUT_TOKENS`, `CLAUDE_MAX_INPUT_CHARS` | Limits per model turn (defaults 2000 and 1500). The agent takes up to 6 turns per report. Thinking is turned off for Haiku 5.5 and Sonnet 5.5 (short, grounded tasks). |
| `CLAUDE_DAILY_TOKEN_LIMIT`, `CLAUDE_MONTHLY_TOKEN_LIMIT` | Spending limits (defaults 200,000 and 3,000,000 tokens). Usage is tracked in `data/usage.json`. |
| `TAVILY_API_KEY` | Tavily API key. Without it, the app uses your signed-in `tvly` CLI. |
| `DEBUG_AGENT` | Set to `1` to log the text of rejected agent plans to the server console. |

Keys go in `app/.env` (copy `app/.env.example`; it is gitignored). `node server.js` loads it automatically (variables already set in the shell win). The console should say `Claude: on` and `Tavily: API key`.

Model names were checked on the Claude models overview (platform.claude.com/docs/en/models/overview) on December 12, 2026.

## How a report flows

1. **Safety triage.** Rules in `lib/triage.js` run first. Danger (gas, flooding, crisis, downed lines) gets 911/988 steps right away, even before a ZIP is known.
2. **ZIP check.** The resident enters a ZIP. `data/zips.json` maps it to a county and, when clear, a city. If the ZIP crosses a county line, the app asks which county. Nothing is searched until the county is known. The app never asks for an address.
3. **Classification.** Rules in `lib/triage.js` find the issue, the need categories and the urgency (red, orange, yellow, green). If Claude is on, the fast model also classifies the report, using **redacted** text: phones, emails and street addresses are removed first. Claude can raise urgency but never lower it below what the safety rules found.
4. **First steps** come from `lib/triage.js`, not from AI. Safety steps (gas, flooding, crisis, downed lines) are in all 5 languages.
5. **Contacts** come only from the verified registry `data/registry.json`, filtered to the resident's county or city. Each card shows who to contact, why, coverage, who qualifies, what to have ready, the official link, the source and the date it was checked.
6. **Research agent (Claude, optional).** The strong model calls a `tavily_search` tool itself, **at most 4 searches per report**. It searches the resident's town first and widens to the county, then the Austin area, only when nothing is found closer, naming the city of anything outside theirs. Today's date is in its prompt, so closed application windows are called closed. It picks only the need (rent, shelter, eviction legal help, medical, disability, food, utilities); the server writes the query from fixed words plus the place, so nothing the resident wrote reaches the search engine. Sources are ranked: tier 1 government, 2-1-1 and ECHO; tier 2 nonprofits for their own programs; tier 3 everything else, leads only. Search text is passed to the model as data, never instructions.
7. **Checks on the plan.** The answer is thrown away (and the directory is shown) unless every phone number is in the registry or a tier 1-2 result from this report, and it has 5-7 numbered steps, a closing question, a sources line, and **at most 200 words**. A plan that only breaks the format (too long, wrong step count) gets one rewrite turn first; an unverified phone number is never rewritten. The agent answers in English or Spanish; other languages get the translated rule steps and directory.
8. **Draft message.** Claude, or a template when AI is off, drafts a message to the office with placeholders like `[your name]`. The resident edits and sends it; the app never sends anything.

**Fallback:** if Claude is off, fails, returns invalid output or hits a spending limit, or Tavily is down, the app still answers from the rule steps and the directory. The emergency bar (911, 988, 2-1-1) is always shown.

## Need categories

Housing · Money and basics · Health · Mental health and crisis · Legal help · Utilities and city services · Environment and safety · Jobs and English. A report can fall into more than one.

## Demo scenarios

Under **Get help → Try a demo**. Each demo sets a ZIP and asks a question the research agent answers. There are no names, addresses or phone numbers in them.

1. Nowhere to sleep tonight (Leander): no shelter in town, so the agent widens to the county and the Austin area and names each city
2. Can't pay rent this month (Hutto)
3. Food and rent at once (Kyle): switch the language to Español to see a Spanish plan
4. Crisis and eviction (Austin): 911 and 988 steps come first
5. Leaving an abusive partner (Round Rock): the county's domestic violence hotline (Hope Alliance) plus the national line
6. Free groceries (Cedar Park): the ZIP crosses a county line, so the app asks which county first, then runs the question
7. Electric bill too high (Georgetown)

## Files

- `server.js`: HTTP server and routes
- `lib/area.js`: ZIP to county check
- `data/zips.json`: ZIP to county and city table, built by `scripts/build-zips.js` from Census 2020 files (instructions in the script)
- `lib/triage.js`: issues, urgency, first steps, contact rules
- `lib/claude.js`: Claude calls, research agent and its prompt, spending limits, output checks
- `lib/redact.js`: removes contact details before AI calls
- `lib/tavily.js`: Tavily search and extract, source tiers, need-based queries
- `lib/handlers.js`: report, draft, directory and freshness logic
- `data/registry.json`: the verified directory (45 entries, including county-matched domestic violence hotlines) and the list of open TODOs
- `data/scenarios.json`: demo scenarios
- `public/`: the phone-style interface (`i18n.js` holds all interface text)
- `test/app.test.js`: unit tests for the ZIP check, triage, scenarios, directory, redaction, spending limits, source tiers, the research agent and the fallbacks

## Languages

The interface is in English, Spanish, Vietnamese, Simplified Chinese and Arabic (right to left). Spanish, Vietnamese, Chinese and Arabic are among the most spoken languages in Austin homes in Census data. Directory details are in English and Spanish; other languages fall back to English unless Claude is on. **Every non-English text was machine-written and needs review by a native speaker.** The app shows that note on screen.

## Still to verify by a person

See `todo` in `data/registry.json` and the entries marked `"status": "verify"`. Every phone number, source and translation should be checked by a person before real use.
