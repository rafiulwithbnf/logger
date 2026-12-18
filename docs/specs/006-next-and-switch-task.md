# Spec 006: next task and switch task

Status: implemented and tested (15 Dec). Owner approved the picture; Switch task replaces "+ Task for this customer". If a paused job is waiting, Done goes straight back to it (no next-task step).

## Why
One file often needs several tasks: Site (20m), then Admin work (2m), then Price Delivery.
Sometimes a new task comes up before the current one is finished.
The owner wants the real time spent on each task. Each task is already its own job with
its own work time; moving between them takes too many taps.

## What changes
1. **Next task (after Done).** The "What now?" step after Done shows
   "Next task for <name>" with task buttons: the last few tasks used, plus "Other…".
   One tap closes the current job and starts the new one with the same name and number.
   Work time starts fresh for the new job. "No, back home" stays as it is.
2. **Switch task (without finishing).** A "Switch task" button on the job screen.
   It pauses the current job (its work time stops), starts the chosen task for the
   same customer, and when that job is Done the app returns to the paused one
   (same as a new call mid-job does today).
3. **Dashboard: time per task.** The Jobs breakdown gets "Time per task":
   average work time per job for the top tasks done, e.g. "Site 20m · Admin work 2m".

## Not changing
- One job = one sheet row. Calls stay inside their job.
- No new sheet columns.

## Checks
- Done → Next task: old row Done with its own work time; new row same name/number, new task, own work time.
- Switch task: first job paused (work stops), second job runs, Done on second returns to first.
- Dashboard per-task averages only count jobs that have WORK_TIME.
