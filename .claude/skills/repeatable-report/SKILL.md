---
name: repeatable-report
description: Build a report, total, KPI or chart that gives the same answer whoever runs it. Use for the consistent reporting challenge and whenever a number or chart appears on screen.
---

# Repeatable report

Two people running the same month on the same files must get the same numbers.

1. **Define before calculating.** For each number write in `docs/metrics.md`: name, plain meaning, source file and
   columns, rows included and excluded, how duplicates and blanks are treated, date rule, and who confirmed it.
   Put open definitions in "Questions for staff". Do not settle them silently.
2. **Calculate in code.** One pure function per number in `app/src/logic/`. No hand edits, no AI arithmetic.
3. **Test each function** with a tiny made-up table whose answer you can work out by hand. Include a blank, a duplicate
   and a row on the last day of the month.
4. **Reconcile.** Parts must add up to the total. Compare with an independent count written in Python. Show the
   difference if it is not zero.
5. **Show problems on the page.** List rows that were skipped and why. Never drop them quietly.
6. **Make it traceable.** Every number opens to the rows behind it. The page shows source file names, the period
   and when it ran.
7. **Charts.** Title says the finding. Axis starts at zero for bars. Label units. Prefer a table for fewer than
   five values.
8. An AI-written summary may only use numbers passed to it, and the page checks that each number in the text exists
   in the results.
