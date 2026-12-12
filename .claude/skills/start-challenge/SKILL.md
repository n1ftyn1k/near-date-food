---
name: start-challenge
description: Turn the food bank's problem into a small agreed plan and a first running version. Use at the start of the build, when a challenge brief is pasted, or when the team changes problem.
---

# Start the challenge

Goal: an agreed plan within 30 minutes and a first running version within an hour.

1. Run `date`. Read `BRIEF.md` and list every file in `data/`. If I pasted a brief, save it word for word
   under "Full brief from the organisers".
2. Open each data file with code. Report rows, columns, date range, blanks, duplicates and odd values. Stop if it
   looks like real personal data.
3. If the problem is not chosen, compare the four in one table: who uses it, what we can finish by 14:00, what data
   we have, biggest risk. Recommend one.
4. Tell me in plain language: the problem, who has it, what they do today, and what would change. Mark anything you
   are guessing.
5. Give me at most five questions for the food bank staff, most important first. Ask about the real steps, the
   exceptions, and what they would stop doing if this worked.
6. Offer two ways to solve it, with your pick. Each gets: the main flow in 3 to 5 steps, and what it leaves out.
7. When I agree, fill in the empty sections of `BRIEF.md`.
8. Run `bash scripts/new-app.sh` unless the plan needs something else. Build the main flow on the sample data, plain and
   ugly, end to end. Open it in the browser, then show me.

Do not write a separate spec. `BRIEF.md` is the plan.
