# 005 — Work time, "still working?" check, home without pausing, clearer calls

Status: tested (browser checks for the app, node checks for the dashboard; not yet verified by the owner)
Date: 2026-12-14

## Why
Calls are short; the file work around them is long, and it was not measured.
Paused time must not count. While on a job the home screen could not be seen.
"10:51 in reached 10:49" read like two clock times.

## Acceptance criteria
- [x] Work time runs only while a job is Working (on screen, or behind ⌂ Home).
      Pause, Waiting, Done, Discard or switching to another job stops it;
      reopening starts it again. Calls inside the job are part of it.
- [x] The job screen's main timer is work time; the time since the job started
      is shown small on the info line ("open 2h 10m"), not in the top row.
- [x] After 45 minutes of work time on a job with no press or typing in the app
      (and no call on), the app asks "Still working on <name · task>?" with a
      notification and the window brought up. Yes keeps going; Pause pauses.
      With no answer in 5 minutes the job is paused and the work time since
      the question is not counted.
- [x] ⌂ Home in the title bar shows the home screen without pausing; a strip at
      the top ("Now: name · task, work time, call time") goes back to the job.
      Opening or starting another job from there pauses the current one.
- [x] Calls are written "10:51 in · 10m 49s", "14:30 out · no answer · 42s",
      "16:05 out · reached · 1h 02m" in the app and in NOTE (incoming has no
      result, it is always reached).
- [x] The sheet gets WORK_TIME (seconds of work, shown h:mm:ss); the script adds
      the column once, like CALL_TIME.
- [x] Dashboard: headline work time, call time and time on files (work − call),
      average work per finished job; work time by task type (total and average
      per finished job, plus average call time per job), by customer and by day
      (jobs finished that day). It reads both the old and new call formats.
- [x] Entries saved before this version still load; their work time is unknown
      (blank), except a job open on screen, which starts counting now.
- [x] Everything from specs 001–004 still passes.

## Out of scope
- Knowing whether the agent is at the desk (no idle detection in the app).
- Splitting one job's work time across days in the dashboard.

## Data
New column WORK_TIME (a duration) on the tab the app writes to, added by the
script. No new kind of data.

## Plan
Files: `index.html`, `Code.gs`. Steps: work segments + migration → timer and
info line → still-working check → home peek → call format → WORK_TIME column →
dashboard parsing and work time → browser + node checks.

## Notes after building
- Approved in chat (2026-12-14 12:46): 45-minute check yes; timer = work time,
  elapsed shown small.
- Tested: 18 new browser checks + 60 earlier (specs 001–003), all passing;
  31 node checks of the dashboard calculation incl. both call formats and work
  time. Not tested: the real sheet (WORK_TIME column, dashboard output), the
  installed Windows app, notifications.
- Work time keeps running while the agent is in other programs (that is the file
  work); only Pause / Waiting / Done / switching job stops it. The app saves a
  heartbeat each minute, so if it is closed mid-job the work time stops at the
  last heartbeat, not at reopening.
- Any press or typing in the app counts as "still here". The 45-minute question
  is not asked during a call. Without Windows notifications allowed it shows
  only in the window (brought to the front).
- Dashboard work time is per job (not split by day): headline and by task /
  customer count jobs active in the dates; "by day" counts jobs finished that
  day. Rows from before this version have no WORK_TIME and are left out of work
  time (not counted as zero).
- Found while checking: strip icons took text space ("Paused: Checking f…");
  fixed for both strips.
