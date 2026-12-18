# 002 — Jobs and calls: calls live inside a job, end-call steps, waiting with reminders, calls to sort

Status: tested (scripted browser run in this session; not yet verified by the owner against TEST-LOG)
Date: 2026-12-11

## Why
In real use (spec 001 trial) ending a call also left the job: Keep open →
Reached parked the task and went home. Incoming calls were asked "did you get
through?". There was no "waiting" state, no reminder, no counts, no place for
calls that are not yet a task, and the two timers moved around the screen.

## What the user can do
- Work on a job (one customer + one task = one sheet row). Add calls to it;
  ending a call never leaves the job.
- After End call: outgoing asks Reached / No answer; then "What now for this
  job?" Keep working (default) / Done / Waiting / Pause.
- Set a job to Waiting with a reason and a reminder chosen on a slider.
- Get reminded when a waiting job is due.
- See counts (Open, Done today, Calls to sort) and a home list grouped Due now /
  Waiting / Paused, with calls count and last contact.
- Call back from the list onto the same job.
- Sort calls that had no task: New task, Link to a job, Sort later, No task.
- Type part of a name and see that customer's last or open job.
- Start a new call while on a job; the job is paused and comes back afterwards.

## Acceptance criteria
- [x] The job screen always shows the task (icon, name, job time) on the left
      and the call on the right: a green pill with IN/OUT and the call time, or
      a Call button when no call is on.
- [x] While a call is on, Done, Waiting and Pause are greyed and do nothing;
      a red End call button is shown.
- [x] Ending an outgoing call asks Reached / No answer; ending an incoming call
      asks nothing and logs it as reached.
- [x] Then, for a job with a task, the app asks What now: Keep working (selected,
      Enter takes it), Done, Waiting, Pause. Keep working stays on the job.
- [x] For a job with no task it asks What is this call about: New task, Link to
      a job, Sort later, No task.
- [x] Every call is listed on the job and written into NOTE ("14:30 out no
      answer"); COP is the first call's start, CD the last call's end, on the
      same sheet row.
- [x] Waiting asks a reason (No answer, Customer reply, DA / insurer,
      Documents) and a reminder on a slider (none, 15 min … 4 h, tomorrow);
      TASK_STATUS becomes "Waiting" and NOTE gets the reason and reminder time.
- [x] When a reminder is due the job moves to Due now, a Windows notification
      shows (if allowed) and the window comes to the front.
- [x] Home shows Open, Done today and Calls to sort counts; tapping one lists
      those entries. The list is grouped Due now, Waiting, Paused, each row with
      number of calls and last contact; its phone reopens the job with an
      outgoing call; its tick closes it (or opens it if name/task missing).
- [x] Link to a job moves the call onto the chosen job's row and removes the
      call's own row from the sheet.
- [x] Name suggestions show each customer's last job (open or closed). Picking a
      customer with an open job, during a fresh call, moves the call onto it.
- [x] Starting In/Out (button or Ctrl+Shift+L) while on a job pauses it (ending
      its call if one is on) and, when the new entry is finished, returns to it.
- [x] Done stays greyed until name and task are filled in.
- [x] Entries saved by earlier versions still show and are not re-sent.

## Out of scope (backlog)
- Incoming-call screen changes beyond the rule above, WhatsApp button, Cancel
  job with reasons, shortcut-keys screen and extra keys (O, E, H).
- Active-time tracking (job time counts from the job's start, as the sheet does).

## Data
Same Red data and places as spec 001 / decision 0001. New: the app can ask the
sheet script to delete a row it created itself (a call linked into another job);
the script only deletes a row whose TASK_ID and AGNT_CODE match.
Sheet change: TASK_STATUS dropdown gains "Waiting" (added by a menu item).

## Edge cases
- Starting a call while another call is on: the first call ends, noted "call".
- A reminder due while a call is on: notification only; the job waits in Due now.
- No internet: rows wait and send later (unchanged).
- Linking a call that was never sent: nothing to delete.

## Plan
- Files: `index.html` (app), `Code.gs` (script).
- Steps: data model + migration → row mapping → job screen + end-call steps →
  waiting + reminders → home counts/groups → sort/link → suggestions → return to
  paused job → script (Waiting menu, delete) → browser checks of each criterion.

## Notes after building
- Approved in chat: owner reviewed canvas rows 1–3 and said "update everything" (2026-12-11 04:39).
- Tested: 36 scripted browser checks covering every criterion plus migration of
  spec 001 entries. Not tested: the real send to Google (incl. the delete), the
  installed Windows app, Windows notifications and the window coming to front.
- Owner decisions taken as defaults: "Waiting" added to the sheet dropdown (by
  hand, see below); job time counts from the job's start.
- The script does not edit the dropdown: rebuilding it from a script can drop the
  chip colours. The owner adds "Waiting" by hand; until then the script writes
  "On Process" and keeps "waiting: …" in NOTE.
- Ctrl+Shift+L during a live call only brings the window up (so a stray key
  press never ends a call). The In / Out / +Task buttons in the title bar do
  pause the job and end its call.
- Name suggestions only move a call onto a job that is paused or waiting, not
  onto another call to sort (found in review).
- Fix after owner's first use (2026-12-11): Discard now removes the entry
  completely (not Done, not counted) and deletes its sheet row if it was sent;
  the script logs it in EVENTS_LOG as "deleted (discarded by agent)". Button
  icons no longer shrink over their text. 43 checks pass.
- Fix after 12 Dec use: the sheet refused rows whose task was not in its
  TASK_AT_HAND dropdown, and one refused row blocked all others. Now: the script
  reads (never changes) the TASK_AT_HAND / TASK_STATUS / CALL_STATUS dropdowns on
  connect; the app's task list follows them (22 values built in until then).
  Tasks the sheet lacks ("Price update", the owner's extras) are sent with
  TASK_AT_HAND blank and "[task: …]" in NOTE; the script applies the same guard.
  "On casuality info" is renamed to the sheet's "On casualty info". A refused
  row stays in the app with its reason, the others keep sending, and it retries
  once edited. Owner keeps the sheet unchanged. All checks pass.
