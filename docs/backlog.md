# Backlog

Ideas and fixes on hold. The owner picks what moves into a spec.

## Waiting (owner said "keep on backlog", 18 Dec)
- **Clean up the app's styles.** Many layered style overrides now fight each other, so one fix
  moves another part. Rewrite them as one tidy set of rules.
- **Test the look properly before sending.** Use the real Outfit font, the owner's window widths
  (220, 230, 260, 300 px), dark and light, and compare before/after pictures of all 16 screens.
- **Three look fixes (owner's screenshot, 18 Dec):**
  1. Top bar icons go off the edge of the window.
  2. Job timer and call timer are cramped together.
  3. The raised (3D) buttons don't look good.
- **aidlc-kit:** install it in this workspace (test the installer on a throwaway folder first),
  and add these lessons to the kit's `LESSONS.md` inbox for the owner to review:
  - test the look with the real font and window size before sending;
  - compare before/after pictures of every screen so a fix doesn't break another.

## Older backlog
- Incoming-call screen changes, WhatsApp button, Cancel job with reasons, shortcut keys screen.
- Call reasons list (owner will send categories) for the Recent calls tags.
- "Files closed" measure for the dashboard (needs a definition).
- Make the script faster: fewer sheet trips per row, send waiting rows in one request.

## Moved into a spec (19 Dec)
- Style clean-up, three look fixes and the 3D buttons are covered by spec 009 (compact strip).

## Colleague's feedback (owner, 23 Dec): done, tested on Linux, not on Windows
- Window opens at 201 x 316; a size someone sets themselves afterwards is kept.
- Home: Open and Done buttons removed; one Tasks list (Paused / Waiting) and Recent calls (back again).
- Opens by itself when Windows starts (set once; can be turned off in Windows Settings > Apps > Startup).
- The horizontal strip idea is parked: the owner wants the widget kept as it is for now.

## Dashboard code (23 Dec): tested on Linux, not on Windows
- Settings > Dashboard code: paste it from the dashboard; each task is then saved there as well as in the sheet.
- No customer name, number or note is sent. Test: `node tests/dashboard_sync.test.js`.
- 24 Dec: a failed save (sheet or dashboard) shows at the bottom of the small window. Not in an installer yet.
- 24 Dec: the customer's name is sent to the dashboard with each task (owner approved). Never the number or the note. The database ignores it until its names file is run. Not in an installer yet.
- 24 Dec (owner, to discuss; nothing decided): Price Delivery, Sale and Admin work are connected and the flow between them should be smoother. HC823's sale was missed because the task was Price Delivery, the customer said yes on the call, and the agent forgot to log the sale.
- 24 Dec (owner, to discuss; nothing decided): calls are forgotten mid-task. The agent copies the number from Outlook, pastes it into Vonage and calls, but does not press the call button on the widget.
- 25 Dec (owner, keep in mind): the Google Sheet link, secret and tab name should leave Settings once the sheet is dropped. Settle the backup first: the free Supabase plan makes none by itself.
