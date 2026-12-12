# Proposal

## Why

Today `/api/report` runs one fixed Tavily search and has Claude explain contacts from `registry.json`. That cannot answer questions with several needs (rent + utilities + eviction), and it cannot use live program details the registry lacks. The Civic Assistance Agent spec (2026-12-12) asks for a resident question to become a short, sourced action plan, researched by Claude itself, without losing the app's safety and grounding guarantees.

## What Changes

- Replace the single classify → search → explain step in `report()` with a Claude tool-use loop: Claude calls a `tavily_search` tool itself, with a budget of **4 searches per request**.
- Keep the code-side safety triage (`classifyByRules`): red issues still return 911/988/shelter steps first, before or without the agent.
- Add a **ZIP gate**: no research runs until a ZIP is known. ZIPs resolve to county through a bundled static table covering the 5 service counties (Travis, Williamson, Hays, Bastrop, Caldwell). If a ZIP crosses a county line, the resident is asked to pick the county. ZIPs outside the table get the existing 2-1-1 fallback and no research.
- Add verification: every phone number in the agent's answer must appear in `registry.json` or in this request's tool results. Otherwise the answer is rejected and the app falls back to the directory. This extends `assertOnlyKnownPhones`.
- Add a three-tier source policy (gov/2-1-1/ECHO, program-running nonprofits, everything else as leads only), plus as-of dates for waitlist, open/closed, and funding facts.
- Add an output contract: grade 6–8, second person, 5–7 numbered steps with the most urgent first, one closing narrowing question, a sources list, and a **200-word** cap. Answers are in English or Spanish (queries go to Tavily in English). The other languages keep the existing rule-based safety steps.
- Harden privacy: Tavily queries contain only place and need type. Search result text is wrapped and treated as data (prompt-injection resistance).
- Search nearby on purpose: the search tool can look at the resident's city, their county, or the Austin area. It widens only when nothing is found locally, and names the city of anything outside theirs.
- Domestic violence becomes a red rule-based safety issue (English and Spanish), a search need, and a set of county-matched hotlines in the verified directory. "Sleeping in my car" joins the homelessness keywords.
- The agent prompt carries today's date, so past application windows are called closed.
- Demo buttons are replaced with questions that use the agent (Leander shelter, Hutto rent, Kyle in Spanish, a crisis, a Cedar Park border ZIP).
- Defined fallbacks: budget reached → answer with what was verified; Tavily error/empty → 2-1-1, 911, 988 only.
- **BREAKING** (UI/API): the area picker asks for a ZIP instead of city/county. `/api/report` takes `area: { zip, county? }`, and the city/county form is removed.

## Capabilities

### New Capabilities
- `service-area`: resolve a ZIP to a city/county in the service area, handle ZIPs that cross county lines, and route out-of-area ZIPs to 2-1-1.
- `assistance-agent`: turn a resident's question into a researched, verified action plan. Covers safety triage, the ZIP gate, need classification, the research budget, source tiers, verification, the output contract, privacy and injection rules, and failure fallbacks.

### Modified Capabilities
<!-- none: openspec/specs/ is empty -->

## Impact

- `app/lib/handlers.js` (`report`), `app/lib/claude.js` (new tool-use loop, prompt, phone check against tool results), `app/lib/tavily.js` (tier tagging, query sanitizing), `app/lib/area.js` (ZIP lookup).
- New data file `app/data/zips.json` (ZIP → counties).
- `app/public/app.js`, `i18n.js`, `index.html`: ZIP input and county prompt.
- `app/test/app.test.js`: the acceptance tests from the spec.
- No new npm dependencies. Token spend per request goes up (several model turns), but the existing `Budget` limits still apply.
