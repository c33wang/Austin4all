# Checked-list review: the 10 open to-do items

Researched 2026-12-12 with Tavily (search + extract) on official sites. **Nothing here has been added to `app/data/registry.json` yet.** Per the 2026-12-12 decision, a person approves each change first. Mark each item ✅ approve / ❌ reject / ✏️ change.

Legend: **Confirmed** = seen on the organization's own official page. **Partial** = official source, but something is still missing.

---

## 1. Caldwell County indigent health care — Partial

- The official page (co.caldwell.tx.us/page/Indigent_care) still lists **no phone number**.
- The only Caldwell County number found nearby is the County Judge's office (512-398-1808), which is not the program's line.
- **Proposal:** keep `status: "verify"`. Change `how` to: "Visit or call the Caldwell County Justice Center and ask for Indigent Health Care, or call 2-1-1." Don't publish the judge's number.

## 2. Volunteer Legal Services of Central Texas — Confirmed (phone), Partial (area)

- Official site: https://www.vlsoct.org/get-help-2 — "Main Line (512) 476-5550", 1812 Centre Creek Drive, Ste. 215, Austin.
- Free legal advice clinics and representation for people who meet income rules. Clinics are listed at Austin and San Marcos libraries (texaslawhelp.org events).
- Their site says eligibility depends on "service area" but doesn't list it.
- **Proposal:** add a new entry, needs `legal` and `housing`, role `legal-aid`, phone (512) 476-5550, coverage **Travis and Hays** (where clinics are held), `status: "verify"` until the service area is confirmed by phone.

## 3. City service lines for 9 cities — Confirmed (8 of 9) + Round Rock

| City | Number | What it is | Source |
|---|---|---|---|
| Leander | 512-259-2640, press 3 (roadway/drainage) | Public Works | leandertx.gov/532/Who-to-Contact |
| Pflugerville | 512-990-6400 | Public Works (potholes, streets, drainage) | pflugervilletx.gov/streets-drainage |
| Hutto | 512-759-4023 (after 5 pm: 512-759-4016) | Public Works, Streets & Drainage; also "Solve It" app | huttotx.gov/371/Streets-Drainage |
| Taylor | 512-352-3675 | City Hall (no direct Public Works line listed) | taylortx.gov/46/Public-Works |
| Manor | 512-272-5555 | City Hall (Public Works page says report potholes to Public Works) | manortx.gov/312/Streets |
| Kyle | **3-1-1** from a phone in Kyle, or Kyle311.com / app | Kyle 3-1-1, 8 am–5 pm Mon–Fri | cityofkyle.com/directory |
| Buda | (512) 312-0084 | City Hall main line | budatx.gov/419/Contact-Us |
| Bastrop | (512) 332-8920; after hours (512) 332-8830 | Streets & Drainage | cityofbastrop.org/page/city.streets |
| Lockhart | (512) 398-3461 | City Hall (Public Works page didn't load) | lockhart-tx.org/page/article/166 |

- **Proposal:** add one `city-services` entry per city with coverage `{ "cities": [city] }`. Kyle's entry should say "Dial 3-1-1 from a phone in Kyle" (the registry already allows 311). Taylor, Manor, Buda and Lockhart get `status: "verify"` because they're City Hall lines, not a streets desk.

## 4. County offices for rent and utility help — Partial

- **Williamson:** the county's own Resources page (wilcotx.gov/1734/Resources) says to **call 2-1-1** for rent and utility help. No separate county office found. **Proposal:** no new entry; 2-1-1 already covers it.
- **Bastrop:** found **Indigent Health Care** at (512) 581-7170 (bastropcounty.gov/page/co.indigent_health), which is health, not rent. **Proposal:** add it to the existing `bastrop-health` entry if that entry has no phone; no rent office found.
- **Caldwell:** only **veterans** rent and utility help (Caldwell County Veteran Services, 512-398-6492, by appointment). **Proposal:** add as a new entry for veterans only, `qualifies: "Veterans and their families in Caldwell County."`

## 5. Round Rock streets and drainage — Confirmed

- Transportation Division, (512) 218-7044, 8 am–5 pm Mon–Fri (roundrocktexas.gov/city-departments/transportation/traffic-operations). The city services page also has an online form for "Transportation – Streets, signs and signals".
- **Proposal:** add (512) 218-7044 to the `round-rock` entry for streets and drainage, and mark it `open`.

## 6. ECHO Coordinated Entry — Confirmed (phone options)

From austinecho.org/gethelp, a Coordinated Assessment can be done **over the phone**:
- Sunrise Homeless Navigation Center: **512-522-1097**, Mon–Fri 8 am–8 pm
- HOST (Homeless Outreach Street Team): 512-804-3720 (a team comes to you)
- Integral Care PATH: 512-804-3700

**Proposal:** set the `echo` entry's phone to 512-522-1097, with `how`: "Call Sunrise at 512-522-1097 (Mon–Fri 8 am–8 pm) to do your housing assessment by phone."

## 7. Austin Tenants Council outside Travis County — Not confirmed

- TRLA says ATC serves "Austinites and surrounding area tenants" but gives no county list.
- **Proposal:** keep coverage at Travis County. Outside Travis, the app already shows TRLA (statewide) and Volunteer Legal Services (item 2).

## 8. Bluebonnet Trails counties — Confirmed

- Official: "eight counties (Bastrop, Burnet, Caldwell, Fayette, Gonzales, Guadalupe, Lee and Williamson)" (bbtrails.org IDD page and RFP).
- Our entry (Williamson, Bastrop, Caldwell) is **correct**. Crisis line 800-841-1255 confirmed; appointments 844-309-6385.
- **Proposal:** remove this to-do item. No change to the entry.

## 9. Central Texas Food Bank in all five counties — Confirmed

- 21-county service area. Home delivery in Bastrop, Hays, Travis and Williamson; partner pantries in Caldwell County (Caldwell County Christian Ministries, Lockhart).
- **Proposal:** mark the `foodbank` entry `open` and remove the to-do item.

## 10. Texas Gas Service is not the gas company everywhere — Confirmed problem ⚠️

Texas Gas Service's own tariff (Central-Gulf territory) lists Austin, Buda, Cedar Park, Georgetown, Hutto, Kyle, Lockhart and Pflugerville. It does **not** list **Round Rock, San Marcos, Leander, Manor, Taylor**, and Bastrop is "environs only".

- Atmos Energy leak line: **866-322-8667** (atmosenergy.com/safety/recognizing-leak). Which of our cities Atmos serves was not confirmed.
- The **San Marcos gas-leak demo** currently shows Texas Gas Service. 911 is still shown first, so the resident is safe, but the second number may be the wrong company.
- **Proposal:**
  - Change `texas-gas` coverage to the 8 confirmed cities only.
  - Add an "Other gas companies" entry for the rest of the area: "Call 911 first. Then call the emergency number on your gas bill. Atmos Energy: 866-322-8667." `status: "verify"`.

---

## Summary

| # | Item | Result |
|---|---|---|
| 1 | Caldwell indigent health | Still no phone; keep "verify" |
| 2 | Volunteer Legal Services | Phone confirmed; add entry (area to confirm) |
| 3 | 9 city service lines | 9 numbers found; add entries |
| 4 | County rent/utility offices | Williamson → 2-1-1; Bastrop health line; Caldwell veterans only |
| 5 | Round Rock streets | Confirmed (512) 218-7044 |
| 6 | ECHO | Phone assessment line confirmed |
| 7 | ATC outside Travis | Not confirmed; keep Travis |
| 8 | Bluebonnet Trails | Confirmed correct |
| 9 | Food Bank coverage | Confirmed |
| 10 | Gas company | Problem confirmed; fix coverage + add Atmos |
