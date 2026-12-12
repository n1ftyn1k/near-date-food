---
name: fact-check
description: Check every claim and number before anyone sees it. Use before showing the food bank staff, before recording the demo, and whenever I ask "is this right?" or "did you verify?".
---

# Fact check

Try to prove the work wrong. Report problems first.

1. List every number and factual claim in the app, `README.md` and the demo script.
2. Give each one a source: a data file and rule, `BRIEF.md`, a named staff answer, or "estimate" with the sum.
   Remove or relabel anything with no source.
3. Recalculate the numbers on screen with a separate Python script, without reusing the app's code. Report matches and
   differences.
4. Run the tests and the build now. Paste the real result lines.
5. Open the built app in the browser. Do the main flow as the user would. Then try: an empty file, a file with a
   missing column, a very long name, and a phone width of 390 px. Check the console for errors.
6. Search the code and git history for keys, passwords and real personal details.
7. Reply with a table: claim, source, result. Then "Not checked" with anything you could not test.

Fix what is wrong, then run the failed checks again.
