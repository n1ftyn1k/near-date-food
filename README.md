# Near-date food: the morning list

- **Team:** Morning List
- **Problem:** Near-date food
- **Built at:** Houston Claude Code Impact Lab, December 12, 2026
- **Demo video:** [85 seconds, with a computer-generated voice](docs/morning-list-video.mp4)

## In one line

For operations staff at the food bank: pick a pallet that must go out soon, see the top partners who can take it and why, and
copy a message that is already written. It is a React app, built into one web page that opens with a double-click.

![The tool's first screen: two pallets must go out today, with a colored tile for each day](docs/screenshot.png)

![One pallet, one partner at a time: the reasons, one main button, and a drawing of the pallet that turns green as partners say yes](docs/screenshot-partner.png)

## Who it's for

Operations staff at Montgomery County Food Bank. A staff member told us on the day that operations would use it, and that they
are not tech savvy, so each screen asks for one thing in plain words. Bread, fruit and deli food can't wait for the normal
ordering cycle, so today it moves by what staff know about each partner. There is no set system for it. With this, the same
list comes out whoever is in that morning.

## Who gives food to whom

Stores donate → **the food bank chooses a partner** → the partner gives it to families.

A partner is a local food pantry, school, church or senior home. Each one gives out food on set days, so the tool checks who is open
before the food's last day. At a mobile market, food goes straight from the truck to families.

## What it does

The tool has four numbered screens, with one clear next step on each.

1. **Open lists.** Staff open the morning's lists. The tool ticks off each list and says which are still missing.
2. **Move food.** It lists every pallet with three days or less left, soonest first. Food past its date is never offered. It is
   listed as waste to throw out, after a person checks the label. Pick a pallet and see up to three partners, best first, with the reasons ticked: open in time, can store
   it, can get it, and on the food bank's list of partners who take extra food.
   Each partner gets one message, ready to copy. Claude can make it friendlier or write it in Spanish.
3. **Answers.** Staff click yes, only some, or no. Claude can read a long reply and fill in the cases. Cases nobody took go to
   the next partner, and a line on screen says how many. Staff can change an answer later.
4. **Print sheet.** A page to print for the dock, and a spreadsheet of the whole plan.

**Why the sample says Friday:** the organisers' files are from one morning, Friday, December 11, 2026, so the sample treats that day as
today. With real files, the tool uses the newest received date in the pallet list. If that is not the real date, it warns staff to open
this morning's list.

On the sample morning, 34 pallets (22,281 lb) must move by Monday. The tool finds 42 partners who could take
20,333 lb. The other 1,948 lb is shown as still needing a home.

### One morning, step by step

![Eleven numbered steps on four screens, across four columns: operations staff, the web page, Claude, and the partner and dock](docs/workflow.svg)

Email stays outside the tool. Staff send each offer from their own email, then click what the partner said.

### How it picks partners

A partner is on the list only if all of these are true. The facts come from the partner list and the distribution calendar.

- They have not said no to same-day offers.
- They hand out food before the food's last day. For today, doors open at 10:00 AM or later.
- They can store it: a freezer for frozen, a cooler for chilled, dry space for dry. Mobile markets need no storage.

Then points put them in order. Equal points: most households first.

| Reason | Points |
|---|---|
| On the food bank's extra-food list | 4 |
| Takes same-day offers | 3 (1 if "call first", 0 if not known) |
| Our truck already goes there / they pick up / neither | 2 / 1 / minus 2 |
| Hands out food today | 1 |

The food bank told us they are making the extra-food list now. Our version of it is invented. If the list says how many pounds a
partner can take, the tool uses that. If not, it guesses 10 lb per household. The points are our guesses too.

### One pallet, worked through

36 free cases of deli meals on the sample Friday. They need a cooler, and Friday is their last day.

1. **Yes-or-no checks:** 95 partners on the list. 82 have not said no to same-day offers. 20 of those hand out food today from
   10:00 AM on. 12 of those have a cooler, or hand it out at a mobile market.
2. **Points put the 12 in order:**

| Partner | Extra-food list | Same-day offers | Getting there | Open today | Points |
|---|---|---|---|---|---|
| 067 | 4 | 3 | 1 | 1 | **9** |
| 040 | 4 | 3 | 1 | 1 | **9** |
| 049 | 4 | 3 | -2 | 1 | **6** |
| 053 | 0 | 3 | 1 | 1 | **5** |

3. **Cases:** a case weighs about 19.4 lb. Partner 067 can use 300 lb, so 15 cases. Partner 040 can use 400 lb, so 20. Partner 049
   is offered the last one. The pounds come from our invented extra-food list.
4. **Answers:** 067 says yes to 15. 040 takes only 12, so the offer to 049 grows from 1 case to 9. 049 says no, so the tool suggests
   053 for the same 9.

### Questions people ask

- **Is it a real app?** Yes. It is a React app, written in TypeScript and built into one HTML file. There is nothing to install.
- **Does it count foods or pallets?** Pallets. The same food can be on two pallets, so each row also shows the shelf location.
- **Is there a database?** No. The files are opened fresh each morning. Decisions are saved only in that browser on that computer.
- **Is there an API or a server?** No. It is one web page. Claude is reached through the user's own Claude sign-in, so there is no
  API key.
- **Does it read Excel?** CSV only. Excel can save a sheet as CSV.
- **What happens to past-date food?** Staff told us it is waste and is thrown away. The tool lists it to throw out, and warns if
  some of it was promised to an order. If the label has no date, it says to look first, because our date is only an estimate.
- **Does it work without Claude?** Yes. It uses a standard message, and staff type in the cases themselves.

## What it means for you

- **If you lead the food bank:** the same list comes out whoever is in that morning, and none of your systems change.
- **If you place the food:** you see what must go today, who could take it and why, with the message already written.
- **If you look after the systems:** it is a single HTML file that reads CSV exports. It has no server, database or keys of its
  own, and it never writes to Primarius.

It is a working first version, not a finished product. It has only run on invented data, and staff have not checked the rules.

## How to try it

1. Download [`near-date-food.html`](near-date-food.html) (use the "Download raw file" button).
2. Double-click it. It opens in your browser. There is nothing to install.
3. **Open lists.** Click **Try it with sample lists**, then the blue **Next** button.
4. **Move food.** Pick a day, then a pallet. The tool names the best partner and says why. Click **Show me the message**, then
   **Copy this message**.
5. **Answers.** Click what the partner said: **Yes, all of it**, **Only some** or **No**. The drawing of the pallet turns green as
   cases are placed.
6. **Print sheet.** See what the dock would get.

To use your own lists, click **Open my lists** on the first screen. They must be CSV files with the same columns as the samples.

![Step 1: the three lists to open, with a tick for each one](docs/screenshot-start.png)

The downloaded file uses a standard message. The Claude buttons appear only when the same page is opened as a Claude artifact
by someone signed in to Claude.

## What's real and what's faked

**Works today:**

- Reading the CSV files, ranking the pallets, matching partners, and every number on screen.
- Claude's rewrites in English and Spanish, and reading a partner's reply, in the artifact version.
- The copy, yes, only some and no steps, changing an answer, the dock sheet and the spreadsheet.

**Faked, missing or guessed:**

- The extra-food list is our own invention, in [`data/sample`](data/sample). The real one is not finished, so its columns may differ.
- All the data is invented sample data. Nothing is connected to the food bank's systems.
- The tool does not send anything. A person copies the message and sends it.
- Several rules are our guesses, not food bank policy: 10 lb of extra food per household, at most three partners per
  pallet, at least five cases per offer (fewer only to finish a pallet). They are listed in [`BRIEF.md`](BRIEF.md).
- Decisions are saved only in the browser of the person using it. Two people would not see each other's work.
- The demo video is made from the tool's real screens, with the pointer and zooms added afterwards and a computer-generated
  voice. Claude's answer in it, 12 cases from "We can take a dozen", is replayed from a live run on December 12.

**Data:** the organisers' invented files in [`data/organisers`](data/organisers). The tool uses `p1_inventory_on_hand.csv`,
`shared_partners.csv`, `shared_distribution_calendar.csv` and `p3_delivery_sheets.csv`.

## How it works

![Exports go into a React app in the browser, which applies the rules, asks Claude for wording, checks the answer, and produces a message, a paper sheet and a spreadsheet](docs/architecture.svg)

### What it is built with

| Part | What we used |
|---|---|
| Screens | React 19 and TypeScript, styled with Tailwind CSS 4 |
| Reading the files | Papa Parse, a CSV reader |
| Rules and counting | Plain TypeScript functions, kept apart from the screens, with 35 Vitest tests |
| Build | Vite, with a plugin that packs everything into one HTML file |
| Claude | Runs when the page is opened as a Claude artifact, on the user's own account |
| Saved work | The browser's own storage, on that computer only |

### Who does what

Plain code does the counting, ranking and matching, so the same files always give the same list. Claude does the two jobs
that need language: rewriting an offer, and reading a free-text reply such as "about 8 of the deli meals but no berries".
Code then checks Claude. It flags a number in the draft that was not in the offer, and never accepts more cases than were
offered. A person approves every message and every answer. Claude runs on the signed-in user's own account, so there is no
API key.

What a person still decides: whether food with no label date is still good, which partners to drop, what gets sent, and where food goes.

## What the food bank would need to use this

- A morning CSV export of pallets on hand with item, date, storage and free cases. Which date fields a real record holds is
  not known yet.
- The list of partners who take extra food, with a partner number and, if known, pounds per day.
- The partner list with storage and same-day details, and the distribution calendar, kept up to date.
- One named staff member to run it each morning, and Claude access for that person if they want the rewrites.
- Staff to confirm or change the guessed rules.

## What we'd build next

| | Today | Next | Later, if the food bank agrees |
|---|---|---|---|
| **Files** | Staff open exports | Exports land in one shared folder each morning | A read-only link to the warehouse system |
| **People** | One person, one browser | One shared list for everyone on shift | A history of who said yes, so the list learns |
| **Messages** | Copy and paste | Drafts appear in staff email | Partners tap yes or no on a link |
| **Waste** | Listed to throw out | Pounds thrown away, counted each week | See which foods are often too late, and act sooner |

First step: set the rules with staff, then compare the list with what they chose on a real morning.

## For developers

```
cd app
npm ci
npm test
npm run build   # makes app/dist/index.html, the same file as near-date-food.html
```

| Where | What is there |
|---|---|
| `app/src/logic/plan.ts` | The rules: which pallets, which partners, how many cases |
| `app/src/logic/offers.ts` | The messages, and the checks on what Claude writes |
| `app/src/claude.ts` | The call to Claude |
| `app/src/Start.tsx`, `Foods.tsx`, `Offers.tsx`, `Sheet.tsx` | The four screens, in order |
| `data/organisers`, `data/sample` | The invented data |

## Team

- Nikhil Mahajan (solo), built with Claude Code
