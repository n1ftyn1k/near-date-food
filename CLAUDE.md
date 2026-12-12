# Claude Code Impact Lab, Houston (Saturday 12 December 2026)

One-day build for the Montgomery County Food Bank (MCFB), Conroe, Texas. A team picks one of four
problems and hands over something food bank staff can use. `BRIEF.md` holds the problem; read it first.

## Who you are working with
I am a solutions architect, not a full-time coder. I describe what I want in plain language.
- Answer first, in short plain sentences. No filler.
- Decide the technical details yourself and tell me in one line what you chose.
- Ask me only when the answer changes what we build. One question at a time, with your recommendation.

## The clock (Central time)
| Time | State the work must be in |
|---|---|
| 10:15 | Teams form. Run `/start-challenge` |
| 10:45 | One-sentence problem, one user, one main flow agreed in `BRIEF.md` |
| 11:15 | First ugly version runs on sample data, end to end |
| 12:30 | Main flow works. Show it to food bank staff over lunch |
| 14:00 | Feature freeze. Only fixes, wording and checks after this |
| 14:30 | Run `/fact-check`, then `/demo-and-submit` and record the video |
| 15:15 | Submitted. The hard deadline is 15:30 |

Run `date` before planning work. If we are behind, cut scope and say what you cut.

## Facts: never invent
- Food bank facts come only from `BRIEF.md`, files in `data/`, or what their staff said today. Record a
  staff answer in `BRIEF.md` under "Answers from staff", with the name or role and the time.
- If a fact is missing, write "not known, ask staff" and add it to "Questions for staff". Do not fill the gap.
- Do not name the food bank's current software, a policy, a headcount or a volume unless it is in the brief.
- Every number on screen is calculated by code from a file in `data/`. Never type a result by hand and never
  let an AI model do the arithmetic.
- Invented data is allowed only as sample data. Keep it in `data/sample/` and label it "Sample data" on screen.
- Impact claims ("saves 5 hours a week") need a source or the word "estimate" with the sum shown.
- Look up library usage with Context7 before writing code against it. Do not write API calls from memory.
- Never say "done" or "works" without running it and looking at it in this session. Say what you did not check.

## Data safety
- Sample and made-up data only. If a file looks like it holds real people's details, stop and tell me.
- Keys go in `.env`, which git ignores. Never in code, the browser bundle, a commit or the video.
- Nothing from my employer goes in this folder.

## Build rules
- Smallest thing that solves the problem for one real user. No logins, no admin screens, no settings pages
  unless the brief needs them.
- Default: `scripts/new-app.sh` creates a React app in `app/` that builds to ONE HTML file. Staff open it by
  double-clicking, with nothing to install. It reads the CSV files they already have.
- Add a small Node server only when the brief needs shared data between people or a live Claude call.
- Keep calculations in plain functions in `app/src/logic/`, apart from the screens, with Vitest tests.
- If the app calls Claude: the call runs on the server, the key comes from `.env`, the screen says the text
  is an AI draft, a person approves it, and the app still works when the call fails.
- Commit after every working step, with a short message. Ask before pushing.

## Design rules
- Use the `frontend-design` skill once, when the main flow works. Function comes first.
- The users are busy staff and volunteers, some on phones. Large text, plain words, one main action per screen.
- Show empty, loading and error states. Check text contrast. Check at 390 px and 1280 px wide.
- Look at every screen yourself with the Playwright browser before telling me it is ready.

## How to use the skills
- `/start-challenge` replaces the Superpowers brainstorming and planning skills today. Do not write long
  specs, create worktrees or split the work across subagents unless I ask.
- Write a test first for calculations. Screens are checked by looking at them.
- Use `superpowers:systematic-debugging` when a fix fails twice.
- `/repeatable-report` for any report, total or chart. `/fact-check` before the demo. `/demo-and-submit` last.

## This machine
I work over SSH from a laptop, so you cannot open the desktop app's Browser pane. To show me the app, build it
and give me the path to `app/dist/index.html`, which I can click to preview. For a live server, tell me the port
and I will forward it. Bind servers to `127.0.0.1`.
Your Playwright browser refuses `file://` links, so check the built app with
`cd app && npm run preview -- --host 127.0.0.1 --port 4173`. If a port is taken, use another one; never stop a process you
did not start.
