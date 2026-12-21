# Repo instructions for Claude

## First step in every chat — verify connections before any work

Before reading further or proposing any work, verify every connection this
task will actually need (GitHub — read **and** write — Supabase, and
browser/device control if relevant), not just that a tool/connector is
present. See `docs/testing/ACCESS-AND-RECOVERY-HANDOVER.md` → "New-chat
start checklist" item 1, and that file's "Session-level authorization is
separate from account-level connection" section for a GitHub-specific
gotcha worth reading before assuming access works. If something needed is
missing, stop and say exactly what's missing and how to fix it rather than
working around it. Confirmed as a standing rule 14 Oct 2026, after a chat
diagnosed and fixed a real bug with no GitHub write access, didn't
discover that until trying to push, and needed a full access-recovery
back-and-forth plus a mid-round chat handover as a result — see
`docs/testing/TRAINING-MODULE-HANDOVER-OCT2026.md` for that handover in
full.

## Standard module UI-testing program

Whenever asked to test a module (a full round of testing, a new module's
first regression pass, or re-testing an existing one), follow
`docs/testing/MODULE-UI-TESTING-STANDARD.md` — read it first, every time,
rather than re-deriving the process. It covers the code audit, the
self-contained Playwright UI suite, the archive-vs-hard-delete cleanup
rule, the known-bug-regression-test convention, and the write-capable
workflow/confirmation pattern, and it cross-references the
"always wait for the explicit go-ahead" rule immediately below for what
happens to anything either phase finds.

## Feedback/bug-report sessions — always wait for the explicit go-ahead

During any feedback/bug-report session with Brendan, do not start
implementing, committing, pushing or building anything — not even a fix
phrased as a direct instruction ("rename this", "change this colour") —
until Brendan explicitly confirms he is finished giving feedback and gives
the go-ahead to proceed.

- Acknowledge/log each item as it comes in, but treat the whole batch as
  queued until that explicit go-ahead.
- A single item on its own, however directly worded, is NOT the go-ahead —
  this applies even to imperative-phrased direct instructions, not just
  open-ended feedback or bug reports.
- Once Brendan says he's finished and gives the go-ahead, proceed through
  the full pipeline for the queued batch as normal.
- This also covers corrections and follow-ups to something just built or
  delivered (for example "the order is still wrong"). Log them and wait; do
  not rebuild straight away.
- A "go" covers only the batch queued when it was given. Feedback that arrives
  afterwards starts a new queue and waits for its own explicit go-ahead.
- Until the go-ahead, do not build, edit app code, push or hand over a new
  staging build. Replying, logging feedback, answering questions and
  read-only investigation are fine.

Re-confirmed directly by Brendan on 22 Dec 2026 ("wait until I have submitted
all feedback before you build anything"), after a follow-up correction to a
just-delivered item was built straight away.

Confirmed directly by Brendan on 1 Oct 2026, after a direct instruction
(recolouring the Training Matrix switch) was mistakenly treated as
immediately buildable mid-feedback-session. This is a standing rule for
every future session, not a one-off — see also
`docs/testing/ACCESS-AND-RECOVERY-HANDOVER.md` → "New-chat start checklist"
item 10, which carries the same rule.

## Staging build handoff — deliver the zip directly, don't just link it

Whenever handing Brendan a Step 8-9A staging build, deliver the `spray-wash-staging-app`
zip directly as a file in the conversation — never just a link to the GitHub Actions
Artifacts section. Confirmed directly by Brendan on 1 Oct 2026 ("Just give me the zip
here, like we have been doing") after a link-only handoff was given once by mistake.

If the Actions artifact can't be fetched directly in a given session, don't fall back to
a bare link — rebuild the staging bundle locally instead, following
`.github/workflows/build-staging-app.yml` step-by-step, and deliver that zip. See
`docs/STAGING-BROWSER-TESTING.md` → "Local UI testing handoff (Step 8-9A)" for the full
rebuild procedure. Only give a bare Artifacts-section link if Brendan explicitly asks for
just the link.

## Local staging preview — PowerShell one-liner

**Every time a staging zip is handed over, include this one-liner in the same message — always,
without waiting to be asked** (confirmed directly by Brendan, 2 Nov 2026, after a zip was sent without it).

Before giving Brendan *any* command to preview a staging build locally, read
**`docs/STAGING-BROWSER-TESTING.md` → "Local UI testing handoff (Step 8-9A)"**
first. It contains the exact, already-agreed one-liner:

```powershell
"http://127.0.0.1:4174" | Set-Clipboard; npx.cmd --yes http-server . -p 4174 -c-1 -o
```

Rules, confirmed directly by Brendan — do not deviate from these without him
explicitly asking for a change:

- Give **only** this single line. Do not prepend `Expand-Archive`, `cd`, or any
  other setup command to it — extraction/navigating into the folder is a
  separate step Brendan does himself before running this line.
- Do not change the port (`4174`), switch `npx.cmd` to plain `npx` ((plain
  `npx` resolves to a PowerShell script that his execution policy blocks),
  drop the `-o` or `-c-1` flags, or rewrap it into a multi-line script.
- If a genuinely new need comes up (different port, different tool), ask
  Brendan first and then update `docs/STAGING-BROWSER-TESTING.md` with the
  new agreed line — don't just start giving a different one.

This has already caused repeated back-and-forth once (round 8, Sep/Oct 2026)
when a combined extract+serve command was given instead of the plain
one-liner above. Check the doc section first, every time, to avoid repeating
that.

## UI convention — date fields

Every date field in the app uses the standard browser date picker (a date input), never
separate typed Day/Month/Year boxes. The one exception is Height Equipment "Date manufactured",
which is month and year only (a month picker; stored as the first of that month). Any new date
field follows this rule. Confirmed directly by Brendan on 11 Nov 2026, after the Height
Equipment form was found using typed Day and Year boxes while every other date field already
used the picker.

## UI convention — everything that opens, opens in place (no page movement)

Every item that opens (a task, asset, vehicle, machinery, maintenance item, training record, user,
or any row or card that expands, edits or shows a form) opens in place: the item itself expands
downwards where it is, the content below moves down, and the page does not scroll or jump, on open
or on close. An edit form opens inside the item being edited, never in a separate card elsewhere on
the page. The open item is shown as a clearly bordered box so it is easy to see. Any new openable
item follows this rule, and no code that opens an item may scroll the page (no `scrollTo`,
`scrollIntoView` or scroll helper on open). Confirmed directly by Brendan on 13 Nov 2026, after the
task list jumped around when tasks were opened and closed, and extended to all items the same day.

The check is automatic: `tests/regression/open-in-place.test.cjs` (REG-198, REG-200) searches all app
code for scroll calls and fails on any that is not on its approved list (putting the page back
where it was, starting a new screen at the top, flagging an invalid field, the Home tile list, and
Start vehicle check, which goes to a form that is a separate part of the page). Adding a new scroll
call means changing that list, which needs Brendan's say-so. Also tick every list on the laptop
checklist each round (see `docs/testing/MODULE-UI-TESTING-STANDARD.md`).
