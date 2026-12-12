---
version: 1
slug: "app-public"
primary_target: "app/public"
related_targets: []
---

# Surface brief: Austin4all chat + dashboard (app/public)

Mode: Operate. Audience: Central Texas residents, mostly phone, stressed, multilingual (en/es/vi/zh/ar-RTL). Job: describe a problem in chat, see urgency, steps and verified offices in a topic dashboard beside the chat, keep chatting.
Proof: verified registry contacts with source and check date; rule-based safety steps; real demo scenarios. No invented claims.
Scope: full replacement of app/public UI (index.html, styles.css, app.js, i18n additions). Backend untouched. Vanilla, no build step.
Constraints: emergency bar always visible; RTL; phone numbers LTR; WCAG AA; dashboard is a slide-up sheet on mobile; chat continues while dashboard open.

## Direction contract
THESIS: A community bulletin board you can talk to. The category default is a generic blue-and-white chat app with a card grid; this refuses it by making the dashboard the pinned board and every office a flyer with tear-off phone tabs.
OWN-WORLD: Light, daylight scene (phone at a bus stop or laundromat). Chat pane on warm-white paper with ink-blue text; the dashboard is a deep teal felt board. Flyers are photocopy-bright paper: goldenrod, tomato, sky, lime, rose, one colour per need category. Ink near-black blue. Atkinson Hyperlegible Next for everything; Barlow Condensed 700 only for flyer headlines. Pushpin SVGs, perforated tear-off tabs, hairline paper edges, soft offset shadows with blur.
STORY: The resident types the problem, sees an urgency flyer and numbered first steps at once, then the offices pinned as flyers; tears a phone tab to call or drafts a message; keeps chatting and the board re-pins.
FIRST VIEWPORT: Desktop 1440x900: 3.5% vermilion emergency strip (911 / 988 / 2-1-1) full width; below it chat pane 420-480px left with greeting, area picker bubble and starter prompts, composer pinned at the bottom; board pane fills the rest with tabs (Plan, Offices, Eligibility, Directory) and an empty board that teaches ("pin a problem and it appears here"). Mobile: chat full screen, peek bar above composer opens the board as a slide-up sheet.
FORM: bulletin-board flyer wall (pick card, seed: d72a4111f5b02577, position: IMPECCABLE'S PICK).
SIGNATURE: Tear-off phone tabs. Tapping a tab dials (tel:) and the strip tears away (150-250ms ease-out, rotate+drop), leaving a gap and a "called" mark; reduced-motion shows the mark only.
FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
