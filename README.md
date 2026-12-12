# Near-date food: the morning list

- **Team:** Still Good
- **Problem:** Near-date food
- **Built at:** Houston Claude Code Impact Lab, December 12, 2026

## In one line

For the food bank staff member who places short-life food each morning: one list of what must move in the next three
days, which partners could take it and why, and a message to each partner ready to approve.

![The tool's first screen: 22,281 lb of food needs a home by Monday](docs/screenshot.png)

## Who it's for

The Retail Sourcing Coordinator at Montgomery County Food Bank. Bread, fruit and deli food can't wait for the normal
ordering cycle, so today it moves by what staff know about each partner. There is no set system for it. With this, the same
list comes out whoever is in that morning. We picked this person from the organisers' brief; staff have not confirmed
that they would own the tool.

## What it does

1. **What must move.** Reads the morning pallet export and lists food with three days or less left, soonest first. Food
   already past its date is held apart for a staff check and is never offered.
2. **Who could take it.** Suggests up to three partners per pallet, with the reason: they hand out food in time, they can
   store it, and a truck is going there or they collect.
3. **The offers.** One message per partner. Claude can rewrite it in English or Spanish, and can read the partner's reply
   and fill in the cases. If a partner says no, the food goes to the next partner.
4. **The warehouse sheet.** A page to print for the dock, and a spreadsheet of the whole plan.

On the sample morning, 34 pallets (22,281 lb) must move by Monday. The tool finds 40 partners who could take 22,051 lb.

### One morning, step by step

![Staff download files, the tool lists food and finds partners, Claude writes the offer, staff approve and send, the partner answers, and the dock gets a paper sheet](docs/workflow.svg)

## What it means for you

- **If you lead the food bank:** the same list comes out whoever is in that morning, and none of your systems change.
- **If you place the food:** you see what must go today, who could take it and why, with the message already written.
- **If you look after the systems:** it is a single HTML file that reads CSV exports. It has no server, database or keys of its
  own, and it never writes to Primarius.

It is a working first version, not a finished product. It has only run on invented data, and staff have not checked the rules.

## How to try it

1. Download [`near-date-food.html`](near-date-food.html) (use the "Download raw file" button).
2. Double-click it. It opens in your browser with the sample data. There is nothing to install.
3. Click **Write the offers to partners**, read a message, and click **Approve and copy message**.
4. Open **Warehouse sheet** to see what the dock would get.

To use other files, click **Change the files or see the rules** and choose CSV files with the same columns as the samples.

The downloaded file uses a standard message. The Claude buttons work only when the same page is opened as a Claude artifact
by someone signed in to Claude.

## What's real and what's faked

**Works today:**

- Reading the CSV files, ranking the pallets, matching partners, and every number on screen.
- Claude's rewrites in English and Spanish, and reading a partner's reply, in the artifact version.
- The approve, yes, part-yes and no steps, the warehouse sheet and the spreadsheet.

**Faked, missing or guessed:**

- All the data is invented sample data. Nothing is connected to the food bank's systems.
- The tool does not send anything. A person copies the message and sends it.
- Several rules are our guesses, not food bank policy: 10 lb of extra food per household, at most three partners per
  pallet, at least five cases per offer. They are listed in [`BRIEF.md`](BRIEF.md).
- Decisions are saved only in the browser of the person using it. Two people would not see each other's work.

**Data:** the organisers' invented files in [`data/organisers`](data/organisers). The tool uses `p1_inventory_on_hand.csv`,
`shared_partners.csv`, `shared_distribution_calendar.csv` and `p3_delivery_sheets.csv`.

## How it works

![Exports go into one web page in the browser, which applies the rules, asks Claude for wording, checks the answer, and produces a message, a paper sheet and a spreadsheet](docs/architecture.svg)

Plain code does the counting, ranking and matching, so the same files always give the same list. Claude does the two jobs
that need language: rewriting an offer, and reading a free-text reply such as "about 8 of the deli meals but no berries".
Code then checks Claude. It flags a number in the draft that was not in the offer, and never accepts more cases than were
offered. A person approves every message and every answer. Claude runs on the signed-in user's own account, so there is no
API key.

What a person still decides: whether past-date food is safe, which partners to drop, what gets sent, and where food goes.

## What the food bank would need to use this

- A morning CSV export of pallets on hand with item, date, storage and free cases. Which date fields a real record holds is
  not known yet.
- The partner list with storage and same-day details, and the distribution calendar, kept up to date.
- One named staff member to run it each morning, and Claude access for that person if they want the rewrites.
- Staff to confirm or change the guessed rules.

## What we'd build next

- Set the rules with staff, then compare its list with what they chose on a real morning.
- A shared record of who said yes, so the list learns which partners usually can.

## For developers

```
cd app
npm ci
npm test
npm run build   # makes app/dist/index.html, the same file as near-date-food.html
```

The rules are in `app/src/logic/plan.ts`. The messages and the checks on Claude are in `app/src/logic/offers.ts`.

## Team

- Nikhil Mahajan (solo), built with Claude Code
