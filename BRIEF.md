# Brief

Status (3:00 PM, 12 December): **near-date food**, team Morning List, solo. The tool, the README and the video are finished.
Left for the user: share the claude.ai pages, send the form by 3:30 PM, and demo live at 4:00 PM if chosen as a finalist.

## Where we are
**Links** (the claude.ai pages are private until the user clicks Share)
- Public repo: https://github.com/n1ftyn1k/near-date-food . Update it only with `private/publish.sh "message"`.
- Tool: https://claude.ai/artifact/JdwKu8S8ZkyqUGWokZx4eA
- Demo video, 85 seconds: https://claude.ai/artifact/CYHn3iybsP2BnNjQ62kA1S , same file as `docs/morning-list-video.mp4`
- Explainer: https://claude.ai/artifact/EDaQ8QTrEWtB9kqFProEHN (from `docs/explainer.html`)
- Click-through video scenes, replaced by the video: https://claude.ai/artifact/3jec4M1ueGhHLFffi7RHgz (from `docs/video-scenes.html`)
- Food bank conversation: https://claude.ai/artifact/HE7eE1b52r5f52NcGUKg39 (from `docs/food-bank-conversation.html`)

**What the tool does:** opens the morning's lists, ranks the pallets, names the best partner and why, writes the message, records
yes, only some or no, offers the rest to the next partner, and makes the dock sheet and a spreadsheet. Claude rewrites a message
in English or Spanish and reads replies.

**Checked**
- 35 tests, the type check and the build pass.
- In the published tool, with real Claude: friendlier rewrite, Spanish rewrite, reading a reply ("We can take a dozen" became 12),
  yes, partial and no answers, the dock sheet, and starting the day over.
- Layout at 390, 1000, 1280 and 1700 px. Two reviews by Fable; the headline numbers were worked out again and matched.
- The video: length, sound level, and the frames around every click. It plays on its claude.ai page.

**Not checked**
- No one from operations has tried the tool.
- **Download the sheet to print** asks for permission on claude.ai, and that step has not been allowed yet. The spreadsheet download gave no
  error, but nobody confirmed the file arrived.
- The video's voice has only been checked by the user listening, not by Claude.

**To republish the tool:** `cd app && npm test && npm run build`, copy `app/dist/index.html` to `near-date-food.html`,
then publish `app/dist/index.html` to the same artifact
(slug 8ed39cc8-208d-4e51-9416-d1cc6cd67f4f). It declares `sample` (ask Claude) and `downloads`.

**How it is built:** rules in `app/src/logic/plan.ts`, messages and AI checks in `app/src/logic/offers.ts`, screens in
`app/src/`. Code does all the arithmetic. Claude runs on the viewer's own account, so there is no API key. Opened as a
plain file it still works, with the standard message in place of Claude.

**After today, in order**
1. Let one operations person try it, and write down where they stop.
2. Get answers to the open questions below, then correct the guessed rules.
3. See a real pallet export and the real extra-food list, and match the columns.
4. Compare the tool's list with what staff chose on a real morning.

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
Staff said the flow looks good (about 11:40).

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
