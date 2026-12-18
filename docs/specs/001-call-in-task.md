# 001 — One row per job: calls inside tasks, call results, name suggestions

Status: tested (in a browser in this session; not yet verified by the owner against TEST-LOG)
Date: 2026-12-09

## Why
Rafiul often starts a task (e.g. Price Delivery) and then has to call the
customer. The app made that two rows, which splits one job in the sheet and
says nothing about whether he got through. Entries were also saved without a
task, the discard control was hard to find, and repeat customers' names were
retyped (with typos).

## What the user can do
- Press 📞 Call on the running task, or on an open task, and the call goes on
  that task's row.
- When pressing Done or Keep open during a call, choose Reached or No answer;
  each attempt is written into NOTE.
- Press a visible Discard button.
- Type part of a name and pick the customer from a list.
- Done only works once a name and a task are filled in; Keep open always works.
- Tap an open entry to reopen and edit it.

## Acceptance criteria
- [x] Given a running Task-only entry, when I press 📞 Call, then the same
      sheet row gets OUTGOING, CALL_STATUS "On Process" and TIMESTAMP (COP).
- [x] Given an open entry in the list, when I press its 📞, then it becomes the
      running entry with a call on, on the same row.
- [x] Given a call is on, when I press Done or Keep open, then I am asked
      Reached / No answer; after choosing, NOTE gains "HH:MM reached" or
      "HH:MM no answer", CALL_STATUS becomes Done and TIMESTAMP (CD) is set.
- [x] Given two calls on one job, then COP keeps the first call's start, CD is
      the last call's end, and NOTE lists both attempts.
- [x] Given no call is on, when I press Done or Keep open, then no question is
      asked.
- [x] Given name or task is empty, then Done is greyed out; Keep open works.
- [x] A Discard button is visible during an entry. Discarding an entry not yet
      sent removes it; one already in the sheet is closed as Done with
      "(discarded)" in NOTE.
- [x] Typing any part of a name ("nas") lists up to 5 previous customers whose
      name contains it, most recent first; Enter, Tab or a click fills the name,
      and the number if it was empty.
- [x] Tapping an open entry reopens it for editing; changes update its row.
- [x] Entries saved by the earlier version still show and are not re-sent.

## Out of scope
- Changing the sheet's columns or dropdowns, or the Apps Script.
- Editing entries that are already Done.
- A separate "end call but keep working" button (use Keep open, then tap the
  entry to carry on).

## Data
Reads/stores customer file names, optional phone numbers and notes (Red data).
Same places as before: the app on this PC (plus the backup file in Documents)
and the company Google Sheet. See decision 0001. Nothing new is sent anywhere.

## Edge cases
- A call comes in for a different customer while a job is running: In/Out
  starts a new row; the running job goes to Open tasks (its call, if any, is
  ended and noted as "HH:MM call").
- Choosing a result and then Cancel: nothing changes.
- No internet: rows wait and send later (unchanged).
- Discard during a call: the call is ended too.

## Plan
- Files: `index.html` only.
- Steps: data migration for old entries → row mapping (call fields, NOTE with
  attempts) → actions (call, finish with result, discard, reopen) → name
  suggestions → layout → run checks in a browser.
- How we will know: scripted browser run of each criterion against the row
  data the app would send; owner tries it against TEST-LOG.

## Notes after building
- Approved in chat as a bullet list (15:14); this spec was written from it.
- Tested with a scripted browser run: all 10 criteria plus migration of old
  entries (19 checks). Not tested: the real send to Google, and the installed
  Windows app. The owner verifies those against TEST-LOG.
- Found and fixed while testing: the name list could close itself a moment
  after reopening if you moved quickly between entries.
- A call that is still on when you start a different entry is ended and noted
  as "HH:MM call" (no result asked), so the new entry starts straight away.
- TASK_ID now uses NONE in place of a missing task or name (old LIVE-CALL IDs
  are no longer made).
