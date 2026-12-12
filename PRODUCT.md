# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Central Texas residents (Travis, Williamson, Hays, Bastrop, Caldwell counties), mostly on a phone, many not native English speakers (English, Spanish, Vietnamese, Simplified Chinese, Arabic incl. right-to-left). Often stressed: an eviction notice, a gas smell, a bill they cannot pay. Job: describe the problem in their own words, learn how urgent it is, and reach the right free office with a message ready to send. Confirmed: residents directly; caseworker/volunteer use is not a design target.

## Product Purpose
Free help in Central Texas, in the resident's language. The app gives urgency (red/orange/yellow/green), first steps, the right office from a verified directory, and a draft message the resident edits and sends themselves. Success: the resident knows what to do next and who to call, without hunting through agency websites.

## Positioning
Contacts come only from a hand-verified registry (with source and check date), never invented by AI; safety steps are rule-based and available in all 5 languages; Claude can raise urgency but never lower it; Claude output containing an unverified phone number is discarded. A generic chatbot cannot truthfully make these claims.

## Operating Context
Node server, no npm dependencies. Claude (optional) classifies and explains; Tavily supplies live sources from trusted official sites. Without Claude the app still answers from the directory and rule-based triage. Emergency bar (911, 988, 2-1-1) is always visible. Nothing is stored except language and a city/county in localStorage; never an address. Phones/emails/addresses are redacted before text reaches Claude. Outside the service area: short English and Spanish message, nothing processed.

## Capabilities and Constraints
- Need categories: Housing, Money and basics, Health, Mental health and crisis, Legal help, Utilities and city services, Environment and safety, Jobs and English. A report can span several.
- Features: area check, report/triage, eligibility screener (household size, income, benefits), verified directory, draft message, freshness check of directory links.
- API: POST /api/report, POST /api/draft, POST /api/freshness, GET /api/directory, /api/scenarios, /api/status.
- Stack: vanilla HTML/CSS/JS, no build step, keep zero dependencies (confirmed).
- Layout: chat on the left, topic dashboard on the right on desktop; dashboard becomes a slide-up sheet over the chat on mobile (confirmed). The chat continues while the dashboard is open.
- Dashboard contents (delegated, user unsure): urgency and first steps, verified contacts, eligibility screener, draft message and sources, shown per detected topic.
- Phone numbers must stay left-to-right inside Arabic text.

## Brand Commitments
Name: Austin4all. No logo or brand assets exist. Voice in the current copy is plain, calm, second-person.

## Evidence on Hand
- Verified registry: `app/data/registry.json`.
- Six demo scenarios (names and places made up, marked "(demo)"): `app/data/scenarios.json`.
- Research on Austin resources and languages: `austin-resources-and-use-cases.md`.
- Translations: `app/public/i18n.js`.
- No testimonials, usage numbers or partner endorsements exist; do not fabricate any.

## Product Principles
1. Safety first: the emergency bar and red-urgency steps are never buried or hidden by layout.
2. Verified over generated: every contact shows its source and check date.
3. The resident stays in control: the app drafts, the resident reviews and sends.
4. Every language is a first-class layout, including right-to-left.
5. Low data and low effort: nothing stored beyond city/county; works without AI.

## Accessibility & Inclusion
Used by stressed, multilingual, mostly mobile users. Needs readable plain language, large touch targets, RTL support, and screen-reader-friendly structure. No formal standard stated; target WCAG AA.
