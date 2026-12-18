# 003 — Related tasks, total call time, open-job banner, after-sale follow-ups

Status: tested (scripted browser run in this session; not yet verified by the owner against TEST-LOG)
Date: 2026-12-12

## Why
From real use: a second task for the same customer (Site, then Missing Info)
had nowhere to go; three calls on one job showed no total talk time; new calls
were not linked to a customer's open job because it was easy to forget one
existed; after a sale, follow-up jobs (Portal, Validation, Document) were not
created; a "cross-check before sending to DA" task was missing.

## What the user can do
- Start another task for the same customer in one tap, with name and number
  filled in; the current job is paused and comes back afterwards.
- See each job's total talk time in a new CALL_TIME column.
- Be told, during a new call, that this customer already has an open job, and
  move the call onto it in one tap.
- After closing a Sale, create follow-up jobs for the same customer.
- Pick "File cross-check" as a task.

## Acceptance criteria
- [x] On a job with a name, "+ Task for this customer" opens a new job with the
      same name and number, no task yet; the first job is paused and comes back
      when the new one is finished.
- [x] The sheet row has CALL_TIME = the sum of all ended calls on the job (e.g.
      0:42 + 0:38 + 4:12 = 0:05:32), shown as h:mm:ss. If the tab has no
      CALL_TIME header, the script adds it after the last column, once.
- [x] During a call on an entry with no task, if the typed name or the number
      matches a paused or waiting job, a banner shows that job and "Add call to
      it" moves the call onto it; the banner can be dismissed.
- [x] Closing a job whose task is Sale (Done, Ctrl+Enter, What now → Done, or the
      list's tick) first asks "Follow-up jobs?" with Portal, Validation and
      Document (as far as the sheet has them); Create makes one paused job per
      ticked task for the same customer; Skip just closes. Asked once per job.
- [x] "File cross-check" is in the task list (saved in NOTE as
      "[task: File cross-check]" until the sheet's dropdown has it).
- [x] Everything from specs 001–002 still passes.

## Out of scope
- Changing the sheet's dropdowns (the owner keeps them as they are).
- Showing CALL_TIME inside the app beyond the per-call lengths already listed.

## Data
No new kind of data. New column CALL_TIME (a duration) on the tab the app
writes to, added by the script with the owner's yes (chat, 2026-12-12 16:45).

## Plan
- Files: `index.html`, `Code.gs`.
- Steps: related-task button → CALL_TIME in the row + script column → banner →
  after-sale step → extra task → browser checks.

## Notes after building
- Approved in chat: "yes update everything" (2026-12-12 16:45).
- Tested: 17 new browser checks plus the 43 from specs 001–002, all passing.
  Not tested: the real sheet (the CALL_TIME column being added and formatted),
  the installed Windows app.
- CALL_TIME is sent as seconds; the script stores it as a sheet duration shown
  h:mm:ss, so it can be summed. It counts ended calls only.
- The banner only shows on an entry with no task yet (a fresh call), so it does
  not nag on jobs that already have their task. Dismissing it hides it for that
  call and that job only.
- Follow-up jobs are created as Paused, with the note "follow-up after sale";
  Portal is ticked by default.
