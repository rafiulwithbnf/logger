# 004 — Performance dashboard tab in the sheet

Status: implemented, calculations tested; sheet output not tested (needs the owner's sheet)
Date: 2026-12-12

## Why
Rafiul wants to measure his performance like a standard customer-service
team — calls, sales, tasks, per customer — over any dates, in the sheet his
manager already uses. "Files closed" is left out for now (no agreed meaning).

## What the user can do
- Open the DASHBOARD tab, type From and To dates (and pick agent and tab), and
  see headline numbers, a day-by-day table and chart, results by task type, by
  customer, call results, and open work oldest first.

## Acceptance criteria
- [ ] CRM Automation → "Build / refresh dashboard" creates a DASHBOARD tab (or
      refreshes it); no other tab is changed.
- [ ] Settings row: From, To, Agent, Tab (TEST-LOG or AGENT-ACTIVITY-LOG).
      Editing any of them refreshes the numbers. Defaults: last 7 days, MRi324,
      TEST-LOG. Settings are kept on refresh.
- [ ] Headline numbers for the dates: jobs started, jobs done, sales, calls
      (in / out), reached %, talk time, average call, average time to done,
      customers, calls per sale; and now: open, waiting.
- [ ] Day-by-day table (calls, done, sales, started, in, out, reached, no
      answer, talk time) with a chart of calls, done and sales.
- [ ] By task type: done, started, average time to done, calls, talk time, with
      a chart. Tasks the dropdown lacks are counted under their "[task: …]" name.
- [ ] Call results (reached, no answer, other) with a chart.
- [ ] By customer: jobs, done, open, sales, calls, talk time, last contact, last
      task, most recent first.
- [ ] Open work (all dates): customer, task, Waiting or On Process, started,
      days open, calls, last contact, oldest first.
- [ ] Calls are read from NOTE ("14:30 out no answer 0:42"); older rows without
      that use their INCOMING/OUTGOING and COP–CD times; talk time uses
      CALL_TIME when the row has it. Discarded rows are not counted.
- [ ] The dashboard refreshes when the sheet is opened and within about a
      minute of the app sending rows.

## Out of scope
- "Files closed" (meaning not agreed yet). Team comparisons. Targets.

## Data
Reads AGENT-ACTIVITY-LOG / TEST-LOG; writes only the new DASHBOARD tab, which
shows customer names (Red data) to everyone who can open the sheet — the same
people who can already see the log tabs.

## Edge cases
- A call's date is taken from its job's first call, rolling to the next day
  when a later call's time is earlier (calls only store HH:MM).
- Rows with no TIMESTAMP (AG) are skipped.

## Plan
- Files: `Code.gs` only.
- Steps: pure calculation (`computeStats_`) → writing tables, formats and
  charts → settings + triggers (menu, onEdit, onOpen, after app writes) → node
  tests of the calculation with sample rows.

## Notes after building
- Approved in chat: owner chose a new tab in the same sheet, all measures, any dates.
- Tested: the calculation (computeStats_) with 17 node checks over sample rows:
  app rows with calls in NOTE, spec-001 notes, manual rows, CALL_TIME, discarded,
  other agents, "[task: …]", waiting, ranges with nothing, calls past midnight.
- Not tested: writing the tab, its formats and charts, and the triggers, which
  only run inside Google Sheets.
- The DASHBOARD tab is inserted as the first tab.
- After the app writes, the refresh runs at most once a minute (cache), so a
  burst of rows can leave it up to a minute behind; opening the sheet or editing
  row 3 refreshes it at once.
- Simplified at the owner's request (2026-12-14 13:00, "too much info"): the tab
  now shows one summary line, 3 call numbers (calls, reached %, talk time), 3 task
  numbers (jobs done, sales, work time) and one chart of calls and jobs done per
  day. The by-task, by-customer, call-result and open-work tables are gone; the
  calculation behind them is unchanged and still tested (31 node checks).

## Change 14 Dec: cards layout (owner approved the mockup)
- Five big cards: Calls (avg call), Reached % (of outgoing), Jobs done (open now), Sales (calls per sale), Work time (time on calls).
- Calls breakdown: incoming/outgoing, reached/no answer, total talk time, average call.
- Jobs breakdown: done/open/waiting, average work per job, time on files (not calls), top 3 tasks done.
- One chart: calls and jobs done per day.
- Work time shows "—" and "tracking started 14 Dec" when no job in the dates has WORK_TIME, never 0.
Status: implemented. Numbers tested in node; the sheet layout is only tested in Google Sheets.
