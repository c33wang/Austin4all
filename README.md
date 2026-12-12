# Austin4all

**Free help in Central Texas, in your language.**

Many people who need help with rent, shelter, food, bills or safety don't know which office to call. Programs differ from county to county, websites change, and most of them are only in English. Austin4all closes that gap. A resident types their ZIP code and their problem in their own words. The app answers in seconds with:

- **how urgent it is** (red, orange, yellow, green)
- **what to do first**, with safety steps always on top (911, 988)
- **a short plan** of 5–7 steps: who to call, what to say, and where each place is
- **checked contacts** from a verified directory, with the official link and the date each was checked
- **a draft message** to the office, which the resident edits and sends themselves

It covers **Travis, Williamson, Hays, Bastrop and Caldwell counties**: Austin, Round Rock, Georgetown, Cedar Park, Leander, Pflugerville, Hutto, Taylor, Manor, Kyle, Buda, San Marcos, Bastrop, Lockhart and nearby towns.

Built on **Claude**, which writes the plan, and **Tavily**, which searches official websites live. Plain Node.js, with nothing to install.

## Examples

| ZIP (town) | The resident types | What they get |
|---|---|---|
| 78641 (Leander; pick Williamson) | I have nowhere to sleep tonight. Is there a shelter? | "No shelter was found in Leander. The closest options are in Georgetown and Austin." Then shelters to call, with the city of each one. |
| 78681 (Round Rock) | My boyfriend hit me and I need to get out with my kids. | **Red.** 911 first, then the Williamson County 24-hour domestic violence hotline (Hope Alliance) and the national hotline. |
| 78640 (Kyle; pick Hays) | No tengo comida para mis hijos y no puedo pagar la renta este mes. | A plan in Spanish that covers both food and rent, for Hays County. |
| 78701 (Austin) | I'm behind on rent and my power will be shut off Friday. | One plan for both problems: a payment plan for the power bill, then rent help. |
| 78613 (Cedar Park) | Where can I get free groceries this week? | This ZIP is in two counties, so the app first asks which one (so do 78641 and 78640). Then it lists the closest food pantries. |
| 78628 (Georgetown) | My electric bill is way too high and I am behind. | The resident's own utility payment plan and local bill help. |
| 77002 (Houston) | Anything | "We only cover Central Texas for now," plus 2-1-1 and 911. Nothing is saved or searched. |

A shortened real answer (Leander shelter):

> This answer covers Leander, Williamson County. No shelter was found in Leander. The closest options are in Georgetown and Austin. Shelters fill up, so call more than one.
>
> 1. Call 2-1-1 now (free, 24/7) and say: "I have nowhere to sleep tonight in Leander."
> 2. Call the Salvation Army in Georgetown. Ask about emergency housing help and motel vouchers.
> 3. With children, call the Rathgeber Center family shelter in Austin. It is often full, so call early.
> 4. …
>
> Are you alone, or do you have children with you?
>
> Sources: wilcotx.gov · salvationarmyaustin.org · austintexas.gov

## Run it

You need **Node 20.12 or newer**. There is nothing to install.

```bash
git clone <this repo>
cd Austin4all/app
node server.js          # open http://localhost:3000
```

The app works without any keys. It then uses rule-based triage and the verified directory. To turn on the AI research plan, add keys:

```bash
cp .env.example .env    # then put your keys in .env (it is gitignored)
node server.js          # loads .env automatically
```

| Key | Where to get it |
|---|---|
| `ANTHROPIC_API_KEY` | platform.claude.com, under API keys |
| `TAVILY_API_KEY` | app.tavily.com |

Run the tests with `node --test` from the `app/` folder.

When the app is running:

- **User guide:** http://localhost:3000/guide.html, in English and Spanish, with example questions to copy
- **Demos:** open **Get help → Try a demo** in the app

## How it keeps answers safe

- **Safety first.** Rules, not AI, catch emergencies (crisis, violence, gas, flooding) and show 911 or 988 before anything else, even before a ZIP is entered.
- **No made-up numbers.** Every phone number in a plan must come from the verified directory or from an official or nonprofit page found in this search. Otherwise the plan is thrown away and the directory is shown.
- **Short and clear.** Plans have 5 to 7 steps, at most 200 words, a closing question and a sources line.
- **Private.** The app asks only for a ZIP code, never a name or address. It removes phone numbers, emails and addresses before the text reaches the AI. Web searches use only the type of need and the town, never the resident's words.
- **Always answers.** If the AI or the search is down, or the spending limit is reached, the resident still gets the first steps and the directory.

## Where to read more

| Document | What's in it |
|---|---|
| [app/README.md](app/README.md) | How a report flows, settings, files, languages ([Español](app/README.es.md)) |
| [app/public/guide.html](app/public/guide.html) | The guide for residents: how to use the app, with examples |
| [app/DEMO.md](app/DEMO.md) | A step-by-step demo script with tested questions |
| [openspec/changes/civic-assistance-agent/](openspec/changes/civic-assistance-agent/) | The spec and design for the research agent |
| [austin-resources-and-use-cases.md](austin-resources-and-use-cases.md) | Research on Austin resources and languages, with sources |

## Status

This is a prototype. Every phone number, program and translation should be checked by a person before real use; see `todo` in `app/data/registry.json`. All Spanish, Vietnamese, Chinese and Arabic text was machine-written and needs review by a native speaker. This is not a government site.
