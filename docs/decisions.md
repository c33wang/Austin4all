# Decisions

Short records of decisions that shape how Austin4all behaves. Newest first.

---

## 2026-12-12 — Live program finder (Tavily + Claude)

**Context.** The app only showed programs from a hand-checked list of 40 entries (`app/data/registry.json`). Tavily added a row of links but did not find programs. The project goal is to find *all* the help a resident can use, beyond what 3-1-1 knows about.

**Decision.** After the checked answer, the app runs a second request (`POST /api/live`):

1. Tavily searches about 40 trusted government and nonprofit sites (`TRUSTED_DOMAINS` in `lib/tavily.js`), one fixed search phrase per issue plus the city.
2. Tavily Extract reads the top pages.
3. Claude (Haiku) pulls up to 3 programs per page into the same fields as the checked list.
4. Code checks every card (`lib/live.js`) before it is shown.

### Approved by the project owner (critical)

1. **Live cards may be shown to residents, only with these safeguards:**
   - trusted sites only; open-web results stay as plain links
   - a phone number is shown only if it appears on the source page, and is not already a checked-list number
   - a field the page doesn't answer says "check the link", never a guess
   - cards are labelled "Found live today — double-check", with a dashed border, below the checked contacts and below emergency steps
   - never mixed into the checked list
2. **Live finds are cached for 24 hours and never added to `registry.json` automatically.** A person decides what gets promoted. The cache (`app/data/live-cache.json`, git-ignored) holds public program info only, never anything a resident typed.

### Recommended and adopted (important)

- **Separate request (`/api/live`) instead of extending `/api/report`.** The checked answer appears right away; live cards fill in 3–10 seconds later. The browser sends only issue types, the area and the language, never the resident's words.
- **Structured outputs for every JSON call to Claude**, with thinking off on Haiku. Before this, Haiku's thinking used up the token limit and cut off 4 of 12 classification replies. After: 0 of 12.
- **Claude also judges coverage** (`serves_resident: yes/no/unknown`). Code checks place names inside the service area; Claude catches places outside it (e.g. a Houston school district program shown to someone in Lockhart).

### What gets dropped, and why (from `stats.dropped` in logs)

| Reason | Meaning |
|---|---|
| `already_verified` | Same web page, same name or same phone as a checked-list entry |
| `staff_only` | Page is for government employees (benefit guides, HR, careers) |
| `not_program` | Page has no program a resident can contact (news, articles) |
| `unreadable` | Tavily couldn't read the page (with Claude on, no bare links are shown) |
| `wrong_area` | Coverage names another county or city, or Claude says it doesn't serve the resident |
| `invented_phone` | A text field has a phone number that isn't on the page |
| `duplicate` | Same program found twice |

### Alternatives considered

- **Claude web search tool instead of Tavily.** Rejected: the hackathon is Claude × Tavily, and Tavily's domain filter gives us a hard allow-list.
- **Auto-promote live finds into the checked list.** Rejected (decision 2): one bad extraction would become permanent and look checked.
- **One Claude call for all pages.** Rejected: one bad page would spoil the whole answer, and the reply limit is tight. Per-page calls run in parallel.

### Consequences and known limits

- Cost: about 8,000–10,000 Haiku tokens per fresh lookup (a fraction of a cent); repeats within 24 hours are free. The default daily cap (`CLAUDE_DAILY_TOKEN_LIMIT=200000`) allows roughly 15–20 fresh lookups a day; past it, live cards fall back to basic title-and-link cards.
- Many live cards have no phone number, because the page didn't list one. That is on purpose.
- Live cards sometimes come from a page *about* a program (a state guide, a news release) rather than the program's own site. The card links to where it was found.
- Changing extraction rules: bump `LIVE.version` in `lib/live.js` so old cached cards are ignored.

---

## 2026-12-12 — Repair problems as their own issue

**Context.** "My landlord won't fix the AC" was classified as *general, green* (lowest urgency, no tenant help). A report with an eviction notice plus no heat lost the repair part.

**Decision.** New `repairs` issue in `lib/triage.js` (housing + legal, yellow) with plain-language steps in English and Spanish, including "keep paying rent while you get help; in Texas, holding back rent can get you evicted." A report can carry up to 3 related issues (was 2). Claude can add related issues (`also`) but never remove ones the rules found, and never lower urgency.

**Evidence.** Evaluation set `app/data/evals.json` (12 reports): rules only went from 6/12 to 12/12; rules + live Claude 12/12 with 0 AI failures.
