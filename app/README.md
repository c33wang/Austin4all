# Austin4all

Community help for **Central Texas**, built on **Claude** and **Tavily**. A resident describes a problem in plain words, in any language. The app tells them:

- how urgent it is
- what to do first
- which office to contact and why
- how to follow up, with a draft message they review and send themselves

**Service area:** Travis, Williamson, Hays, Bastrop and Caldwell counties. Cities: Austin, Round Rock, Georgetown, Cedar Park, Leander, Pflugerville, Hutto, Taylor, Manor, Kyle, Buda, San Marcos, Bastrop and Lockhart. Anyone outside the area gets a short message in English and Spanish (call 911 in an emergency), and nothing is processed or saved.

Guía en español: [README.es.md](README.es.md)

## Run it

Needs Node 18 or newer. There is nothing to install.

```bash
cd app
node server.js        # http://localhost:3000
node --test           # unit tests
```

| Setting | What it does |
|---|---|
| `ANTHROPIC_API_KEY` | Turns on Claude. Without it, the app runs on the verified directory and rule-based triage. |
| `CLAUDE_FAST_MODEL` | Model that classifies the problem. Default `claude-haiku-5-5`. |
| `CLAUDE_STRONG_MODEL` | Model that writes explanations and message drafts. Default `claude-sonnet-5-5`. |
| `CLAUDE_MAX_OUTPUT_TOKENS`, `CLAUDE_MAX_INPUT_CHARS` | Limits per request (defaults 700 and 1500) |
| `CLAUDE_DAILY_TOKEN_LIMIT`, `CLAUDE_MONTHLY_TOKEN_LIMIT` | Spending limits (defaults 200,000 and 3,000,000 tokens). Usage is tracked in `data/usage.json`. |
| `TAVILY_API_KEY` | Tavily API key. Without it, the app uses your signed-in `tvly` CLI. |

Model names were checked on the Claude models overview (platform.claude.com/docs/en/models/overview) on December 12, 2026.

## How a report flows

1. **Area check.** The resident picks a city or county. The app never stores an address.
2. **Triage.** Rules in `lib/triage.js` find the issue, the need categories and the urgency (red, orange, yellow, green). If Claude is on, the fast model also classifies the report, using **redacted** text: phones, emails and street addresses are removed first. Claude can raise urgency but never lower it below what the safety rules found.
3. **First steps** come from `lib/triage.js`, not from AI. Safety steps (gas, flooding, crisis, downed lines) are in all 5 languages.
4. **Contacts** come only from the verified registry `data/registry.json`, filtered to the resident's county or city. Each card shows who to contact, why, coverage, who qualifies, what to have ready, the official link, the source and the date it was checked.
5. **Tavily** searches about 40 trusted official and nonprofit sites for live sources. If those return fewer than 3 results, it searches the open web and labels those links "community source, double-check."
6. **Explanation (Claude, optional).** The strong model rewrites the steps in plain language in the resident's language. If its answer contains any phone number not in the registry, the answer is thrown away.
7. **Draft message.** Claude, or a template when AI is off, drafts a message to the office with placeholders like `[your name]`. The resident edits and sends it; the app never sends anything.

**Fallback:** if Claude is off, fails, returns invalid output or hits a spending limit, the app still answers from the directory. The emergency bar (911, 988, 2-1-1) is always shown.

## Action kits

Besides contacts, each problem gets an **action kit** (tab "Action kit"): what usually happens next, a checklist of what to do and which papers to gather (ticks are remembered on the device), what to say on the phone, and letters the resident fills in on screen and can copy or print. What they type stays in the page: it is never saved or sent.

Kits live in `data/kits.js` (`KITS`, `TEMPLATES`, `FIELDS`), written in English and Spanish; other languages show the English text with a note. `kitsForIssues()` picks up to two kits per report from the triage issue. Letters use `[[field]]` placeholders, and `node --test` checks that every placeholder has a field and a Spanish version.

**Keep it accurate.** Kits give general information, never a deadline stated as law (eviction rules changed in 2026). Check any change against the sources listed in each kit and ask a legal-aid organization to review before real use.

## Need categories

Housing · Money and basics · Health · Mental health and crisis · Legal help · Utilities and city services · Environment and safety · Jobs and English. A report can fall into more than one.

## Demo scenarios

On the board's home screen, under **Try a demo**. All names and places are made up and marked "(demo)".

1. Oily sheen and dead fish in a creek (Round Rock)
2. Blocked storm drain after heavy rain (Kyle)
3. Cracked condo entrance stairs (Austin)
4. Pothole on a neighborhood street (Cedar Park)
5. Gas smell in the kitchen: red (San Marcos)
6. Eviction notice on the door (Pflugerville)
7. No insurance, running out of a prescription (Georgetown)
8. Power shutoff notice, can't pay the bill (Austin)
9. Single mom about to lose housing (Round Rock)

## Files

- `server.js`: HTTP server and routes
- `lib/area.js`: service area check
- `lib/triage.js`: issues, urgency, first steps, contact rules
- `lib/claude.js`: Claude calls, spending limits, output checks
- `lib/redact.js`: removes contact details before AI calls
- `lib/tavily.js`: Tavily search and extract, trusted domain list
- `lib/handlers.js`: report, draft, directory and freshness logic
- `data/registry.json`: the verified directory (40 entries) and the list of open TODOs
- `data/scenarios.json`: demo scenarios
- `public/`: the phone-style interface (`i18n.js` holds all interface text)
- `test/app.test.js`: unit tests for the area check, triage, scenarios, directory, redaction, spending limits and the API fallback

## Languages

The interface is in English, Spanish, Vietnamese, Simplified Chinese and Arabic (right to left). Spanish, Vietnamese, Chinese and Arabic are among the most spoken languages in Austin homes in Census data. Directory details are in English and Spanish; other languages fall back to English unless Claude is on. **Every non-English text was machine-written and needs review by a native speaker.** The app shows that note on screen.

## Still to verify by a person

See `todo` in `data/registry.json` and the entries marked `"status": "verify"`. Every phone number, source and translation should be checked by a person before real use.
