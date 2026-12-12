# Design

## Context

`app/lib/handlers.js` `report()` currently does this: `checkArea` → `classifyByRules` (+ optional `claude.classify`, merged so urgency can only go up) → one `tavily.search` → `claude.explain`. `explain` is guarded by `assertOnlyKnownPhones` against the registry. The app has no npm dependencies, Claude is called through raw `fetch` with an injectable `fetchFn`, and spend is capped by `Budget`. Tests use `node --test` with fake Tavily/Claude. See proposal.md for why this changes.

## Goals / Non-Goals

**Goals:**
- Claude-driven research loop with a hard search cap, where every safety and grounding check is enforced in code, not only in the prompt.
- ZIP → county lookup with no network call.

**Non-Goals:**
- No live geocoding API, no address capture.
- No LLM-written answers in languages other than English and Spanish (those keep the rule steps and directory).
- No automated reading-level scoring in production (it is checked in the eval set only).
- `/api/draft` and `/api/freshness` behavior is unchanged, except that they take the ZIP-based area.

## Decisions

**1. Tool-use loop in `claude.js` over raw `fetch` (`agent()` replaces `explain()`).**
A Messages API loop with one tool, `tavily_search`. The loop stops after 4 tool calls. On the next turn it is called with `tool_choice: none`, so the model must answer. It uses the strong model, `Budget` is checked before every turn, and `LimitError` makes the request fall back to the directory. Alternative: the Agent SDK. Rejected because it adds a dependency, and the loop is about 30 lines.

**2. The model picks the need; the server builds the query.**
The tool input is `{ need: enum(rent, shelter, eviction_legal, medical, disability, food, utilities, other), scope: "trusted" | "open" }`. The server builds `"<need query> <city or county> County Texas"` from a fixed `NEED_QUERIES` map, and sets `include_domains` (trusted list for `trusted`), `search_depth: basic`, and `max_results: 5`. This makes "queries contain no personal details" true by construction, not by prompt. Alternative: a free-text `query` run through `redact()`. Rejected because `redact()` does not catch names. Trade-off: research is coarser. A `program` enum can be added later if answers come back thin.

**3. Verified phones = registry ∪ tier-1/2 result text from this request.**
Phone numbers are extracted with the existing `PHONE_RE` from the `content` of tier 1 and tier 2 results returned in this request, and added to a per-request copy of `allowedPhones`. `assertOnlyKnownPhones` runs on the final answer, unchanged. Tier-3 phones are never added, which enforces "blog-only phone not shown" in code.

**4. Tiers come from splitting `TRUSTED_DOMAINS`.**
`TIER1` holds .gov, state, federal, `austinecho.org`, and 2-1-1/United Way. `TIER2` holds the nonprofits already listed. Everything else is tier 3. `search()` tags each result with `tier`, which replaces the `trusted` boolean (`trusted = tier <= 2` stays for the UI).

**5. Injection: results go to the model as tool_result data, inside `<search_result tier=.. url=..>` tags.**
The system prompt says tag contents are data. The real backstop is decision 3: injected phone numbers fail verification, and decision 6: format violations fail.

**6. Output contract is checked in code, with one repair turn.**
After the loop: the answer must have at most 200 words, 5–7 lines starting `N.`, and a final line ending in `?` before the sources. A format failure gets one rewrite turn (`tool_choice: none`, asking for at most 170 words); if that also fails, the directory is used. A phone-number failure is never repaired. During the live acceptance run every first plan came back at 212–244 words, so the repair turn the risks section anticipated was added.

**6a. Thinking off, larger per-turn cap.**
Sonnet 5.5 and Haiku 5.5 think by default; at the old 700-token cap the agent's turns came back `max_tokens` with only thinking blocks. Thinking is turned off per model (`between_tools` on Sonnet 5.5, which rejects `disabled`; `disabled` on Haiku 5.5), and the per-turn cap is 2000 tokens. Other models configured through env keep their default thinking.

**7. ZIP table: `app/data/zips.json` built by `app/scripts/build-zips.js` from the Census 2020 ZCTA-to-county and ZCTA-to-place relationship files.**
Format: `{ "78613": { "counties": ["Williamson", "Travis"], "city": "Cedar Park" } }`. Counties are listed most land first. A county holding under 5% of a ZIP's land is ignored. The city is the largest of the 14 service cities covering 25% or more of the ZIP's land, and it is used only when it belongs to the chosen county (city-only directory entries such as Austin 311 depend on it). `checkArea(serviceArea, zips, { zip, county })` returns resolved, `ask: [counties]`, `invalid`, or outside. Alternative: county only. Rejected during apply because city-only entries would disappear.

**9. Reach: local, county, or region.**
The tool input gains `reach: "local" | "county" | "region"` (default local). `buildQuery` uses the city and county for local, the county only for county, and "Austin area Central Texas" for region. The prompt tells the agent to start local, widen only when nothing matching is found, and name the city of every resource outside theirs. This is still server-built text, so queries still hold no message text. Alternative: always search the region. Rejected: it buries local programs under Austin results.

**10. Domestic violence: rule issue, search need, county-matched directory entries.**
A red `domestic_violence` issue in `triage.js` (English and Spanish keywords, translated safety steps in all 5 languages) with contacts `911`, `@dv`, `211`. Directory entries with role `dv` are verified from each program's own site and scoped by county: the national hotline (all), SAFE Alliance (Travis), Hope Alliance (Williamson), Hays-Caldwell Women's Center (Hays, Caldwell), and the Bastrop County program if verifiable. `NEED_QUERIES` gains `domestic_violence`. "Sleeping in my car" and Spanish forms join `homeless_risk`.

**11. Today's date in the prompt.**
`agentPrompt` takes the current date (injectable for tests) and tells the agent to call any window that ended before it closed.

**12. Toll-free numbers.**
Phone comparison strips a leading US country code on both sides, so "1-800-…" on a page matches "800-…" in an answer. Found in the live run: every toll-free number was rejected before this.

**8. Rules triage stays first and unchanged.**
`classifyByRules` runs before the ZIP gate. When the issue is red, its steps are returned even when the ZIP is missing (spec: safety without ZIP). `claude.classify` stays, and its merged `needs` are passed to the agent as hints.

## Risks / Trade-offs

- ZCTA is not the same as a USPS ZIP; a few PO-box ZIPs are missing → they get the out-of-area message, which includes 2-1-1. Unknown Central Texas ZIPs are listed in `registry.todo`.
- Strict output checks may reject a lot of answers → log the rejection reason in `aiNote` and track the rate in evals. Add a repair turn if it goes over about 20%.
- Higher token spend (up to 5 strong-model turns) → existing `Budget` caps; `maxOutputTokens` stays per turn.
- A phone number that appears in a tier-1 page about a *different* county would pass verification → accepted: the number is still real and official. The prompt requires the answer to state which area it covers.

## Migration Plan

Users with the old `localStorage.area` (`{city, county}`) are asked for a ZIP again: the front end drops the old shape. To roll back, revert the commit; there is no data migration.
