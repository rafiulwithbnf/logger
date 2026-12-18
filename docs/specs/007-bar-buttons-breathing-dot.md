# Spec 007: bigger bar buttons, breathing dot, no Calls to sort

Status: implemented and tested (17 Dec). Owner picked option B from three pictures.

## What changes
1. Top bar during a job: In / Out / Task become icon buttons (30x24) with coloured icons
   (In green, Out blue), next to Home. Bar is 30px tall.
2. Breathing dot by MRi324: green on a call, blue working on a job, amber (slower) when
   jobs are paused or waiting, none when nothing is going on. Paused/waiting jobs in the
   list and the "back to the job" strip have the dot too. No animation if Windows asks for
   reduced motion. The sync dot now shows only when sending fails (red).
3. Calls to sort removed. A call with no task (Later, Pause) is an open job with no task;
   it keeps a Link button in the list. Old "to sort" calls become paused jobs on load.
4. (17 Dec, owner) Home top made compact: In / Out / Task as icon buttons and Open / Done
   counters on one row. Whole app font: Google Sans Flex (Google Fonts), falls back to
   Segoe UI when offline.
5. (17 Dec, owner approved picture) Job screen: task name with "open 1h 18m" under it,
   work timer (light blue) and a square Call button on one row; Done / Waiting / Pause /
   Switch as four equal square buttons (icon + small label); Discard centred in red;
   task dropdown and fields the same height; Note grows as you type (Enter adds no new line).
   Working dot is a brighter light-blue glow. Glass look is now grey glass, not green.
6. (17 Dec, owner) Glass look restyled to the owner's Stitch design: frosted plates with
   hairline dividers (fields grouped in one plate, lists in one plate per group), tinted
   icon buttons (green in/call, blue out/done), counters as a segmented control, gradient
   fills for Done/Reached/main actions, red gradient End call, amber tints for paused and
   "Still working?". During a call and at "Got through?" the Done/Waiting/Pause/Switch row
   is hidden (only End call / the question, and Discard). Stitch's code was not pasted in:
   only its look was copied onto the app's own markup, so every button keeps working.
