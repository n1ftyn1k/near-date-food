# Brief

Status (14:27): **near-date food** chosen; tool works end to end on sample data, Claude buttons tested live. An 85-second narrated video is made. Left: watch it, share the links, submit.

## Where we are (saved 1:00 PM, 12 December)
**Links (private to the user until they share them)**
- Tool: https://claude.ai/artifact/JdwKu8S8ZkyqUGWokZx4eA (built from `app/`, file `app/dist/index.html`)
- Explainer: https://claude.ai/artifact/EDaQ8QTrEWtB9kqFProEHN (from `docs/explainer.html`)
- Food bank conversation: https://claude.ai/artifact/HE7eE1b52r5f52NcGUKg39 (from `docs/food-bank-conversation.html`). The user taps
  in staff answers, copies them and pastes them into the chat. Record them under "Answers from staff".

**Done:** ranking, matching, one screen per food with its top partners, extra-food list, waste list, reply reading, dock sheet, spreadsheet, opening your own files. 35 tests pass.
Checked in a browser at 1280 and 390 px.

**Checked with real Claude** in the user's Chrome, about 10:50: English rewrite, Spanish rewrite, and reading a partial reply
("about 8 of the deli meals but no berries" became 8 of 12 and 0 of 11). No API key or credits needed.

**Also checked** from a clean copy: install, 27 tests, build, copy message, spreadsheet download, printed sheet (2 pages).

**Redesigned at noon for operations staff:** day tiles, one partner and one main button at a time, a pallet drawing that turns green,
"Next food" at the end. Checked on laptop, phone and keyboard only.
Then step 1 "Open lists" was added, the four steps were numbered, and a separate Fable review led to one blue "next" button per screen. Counts now say "pallets", not "foods": Saturday has 8 pallets but 5 different foods.

**Tested live at 12:45** in the user's Chrome: a yes, a partial reply read by Claude ("a dozen" became 12 of 20), and a no. This found a blank
page when an earlier answer was changed after others took the cases. Fixed, with a test. Each answer now says what it did.
The explainer is now one page: the problem, what changed, the four screens, the logic on one pallet, and both pictures.

**Final review by Fable, 1:15 PM:** nothing broken, every headline number recomputed and correct. Its fixes are in. The sample now says
everywhere that its day is Friday, December 11, and the tool warns when a pallet list is from another day.

**Not checked:** no one from operations has tried it yet, and the download buttons inside the published Claude page.

**Next, in order**
1. Done: Claude works in the published tool.
2. Done: public repo https://github.com/n1ftyn1k/near-date-food (team "Morning List", solo). Update it with `private/publish.sh`.
3. Lunch, 12:30: show the tool to food bank staff and ask the questions below. Useful, not blocking.
4. 14:00 freeze. 14:30 `/fact-check`, then `/demo-and-submit`. Submit by 15:15.

**To republish the tool:** `cd app && npm test && npm run build`, copy `app/dist/index.html` to `near-date-food.html`,
then publish `app/dist/index.html` to the same artifact
(slug 8ed39cc8-208d-4e51-9416-d1cc6cd67f4f). It declares `sample` (ask Claude) and `downloads`.

**How it is built:** rules in `app/src/logic/plan.ts`, messages and AI checks in `app/src/logic/offers.ts`, screens in
`app/src/`. Code does all the arithmetic. Claude runs on the viewer's own account, so there is no API key. Opened as a
plain file it still works, with the standard message in place of Claude.

## Organisers' repo (read 12 December 2026, about 9 AM) - this replaces the older wording below
Source: https://github.com/Houston-Claude-Community/impact-labs-december-2026 (main, commit 9b3dc1e).
Full briefs, judging and submission pages: `docs/organisers/`. Sample data: `data/organisers/`, every column
explained in its `README.md`. All of it is invented. The answer keys (problem 4 only) were left out on purpose.

**The four problems, as they stand now**
1. **Near-date food.** Get food close to its date to the right place while it is still good.
2. **Donors to call.** Which 15 to 25 donors to contact this week, and why. Donor IDs only, never names.
3. **Partner ordering.** Make ordering easier, beside the portal (part of Primarius, the warehouse system).
4. **Sensitive records.** Track A: check monthly partner reports. Track B: match mailed checks to donors.

**Limits that apply to every problem**
- Start from an export. Nothing writes into Primarius, Raiser's Edge, Airtable or Link2Feed.
- Hand back something usable on Monday: spreadsheet, email draft, printed sheet.
- Staff approve anything that goes out. Food safety and "where does it go" stay with staff.
- Office staff have Claude. Warehouse staff and drivers do not: paper, email or a screen they already use.
- Use IDs, not names. Name the staff member who would own the tool.
- Demo shows what went in, what came out, and what a person still decides.

**Judging:** Impact, Works, Scale, Innovation. 1 to 5 each, equal weight. A tie goes to the higher Impact score.

**Submitting (closes 3:30 PM):** https://forms.gle/TWQzDJJZhM32Wtwo8 . Can be sent more than once; the latest counts.
- Public GitHub repo with a README made from `docs/organisers/TEAM-README-TEMPLATE.md`. No keys, even in old commits.
- Video link anyone can open: about 90 seconds, never over 2 minutes.
- The form asks how Claude powers the solution, and what is real and what is faked.
- Team of up to five.

## The four problems (public event page, https://luma.com/claude-anex)
1. **Partner agency ordering.** "Pantries order through a system that gets the job done but isn't easy to use.
   Build a simpler front door without replacing what's underneath."
2. **Donor outreach.** "A small team has more donors than hours in the day. Help them see who to reach next and how."
3. **Retail pickups.** "Food rescued from grocery partners comes in every day, and what arrives changes constantly.
   Help decide where each day's pickups should go while the food is still fresh."
4. **Consistent reporting.** "Monthly numbers have depended on who built the report. Create one repeatable way to
   produce them."

## Event rules (same page)
- Sample and made-up data only, never real personal records.
- Teams form after the kickoff at 10:15. Working alone is allowed.
- Every team submits a short demo video by 15:30. Judges pick finalists from the videos; finalists demo live at 16:00.
- Food bank staff present the problems, answer questions during the day and sit on the judging panel.
- "This is not a demo day": what is built goes to the food bank to use.

## Food bank facts (mcfoodbank.org, read 11 December 2026)
- More than 90 partner agencies: faith partners, food pantries, schools, nonprofits and senior living facilities.
- Mobile markets are drive-through distributions serving up to 150-250 families each.
- School distributions: 80+ schools in all six county school districts, 1,500 children each school week.
- Seniors get groceries delivered at several locations, mostly low-income senior apartments.
- The site gives two monthly service figures for 2025: "3,900+" (home page) and "4,282" (impact page).
  They may count different things. Ask before using either.
- Not known: what the ordering system is, what the donor records look like, how pickups are routed today.

## Our problem in one sentence
**Problem 1, Near-date food.** Every morning some food has days left, and where it goes depends on which staff member
is in and who they know. We give staff one list of what must move, who could take it and why, with the offers drafted.
Status: staff said the flow looks good (about 11:40).

## The one user
**Operations staff**, named by food bank staff on the day. Not tech savvy, so screens must be very simple. Exact owner not known.
The warehouse lead gets a printed sheet. The partner gets an ordinary text or email.

## The main flow (3 to 5 steps)
1. **Open the morning exports.** Pallets, partners, distribution calendar, and today's delivery sheet if there is one.
2. **See what must move,** nearest date first. Food already past its date is held apart for a staff food safety check
   and is never offered.
3. **See who could take it and why:** they hand out food in time, can store it, and a truck is going or they pick up.
   Staff can drop any partner.
4. **Approve the offers.** One message per partner. Claude drafts it and can read the reply. A person copies and sends
   it. A "no" moves the food to the next partner.
5. **Print the warehouse sheet** and download the list as a spreadsheet.

## Not building today
Logins, sending messages, writing to Primarius, route planning, live data, surplus offers to other food banks.

## Data files and what each column means
In `data/organisers/`, explained in its `README.md`: `p1_inventory_on_hand.csv` (309 pallets),
`shared_partners.csv` (95), `shared_distribution_calendar.csv` (437), `p3_delivery_sheets.csv` (optional, 141).
The export is from 6:30 AM on Friday 11 December 2026, so "today" in the app is that day.

## Our working assumptions (guesses until staff confirm)
| Rule | Value used | Why |
|---|---|---|
| Which pallets are urgent | 3 days or less left | Covers a Friday to Monday gap; the calendar has no Sunday distributions |
| Past the label date | Never offered, listed as "take out" | Staff said it is thrown away; a person confirms |
| No label date, past our estimate | Never offered, listed as "look first" | The date is only an estimate |
| On the extra-food list | 4 points, and its `extra_lb` replaces the 10 lb guess | Our guess at how to use the coming list |
| Extra food a partner can hand out | 10 lb per expected household | Guess |
| Most partners per pallet | 3 | Guess, keeps picking simple |
| Smallest offer | 5 cases, or all that is left | Guess, nobody drives for one case |
| Earliest distribution that can still get food today | Doors open 10:00 or later | Guess, the list is ready at 6:30 |
| Partner marked "no" for same-day offers | Never suggested | Their own data |
| Partner marked "call first" or blank | Suggested after the "yes" partners, and marked | Blank means nobody knows |
| Mobile markets | Need no storage, food goes out the same afternoon | Brief says staff already do this |

## Questions for staff
1. When you place short-life food today, who do you call first, and what makes you pick them?
2. How much extra can a partner take at short notice? Is 10 lb per household far off?
3. What do you do with food past its date: is it thrown away, or checked and still used?
4. Which date fields does a real pallet record hold, and how often is the date blank?
5. Who would own this tool and run it each morning?

## Answers from staff
From a food bank staff member the user spoke to, reported at about 11:40 AM, 12 December. Name and role not noted.
- The flow looks good.
- **Who would use it:** Operations, probably not him. They are not tech savvy, so it must be very easy to understand.
- **What they need to see:** for each food, the top partners it can go to.
- **Coming soon:** they are working on a list of partners who can take extra food. Its columns are not known. We assume
  `partner_id` and `extra_lb`, and use an invented sample in `data/sample/extra_food_partners.csv`.
- **Food past its date** is waste and is thrown away.
Still open: how much extra a partner can take (10 lb per household is our guess), who exactly runs it, how many people at once.
