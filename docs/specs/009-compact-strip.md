# Spec 009: compact strip and widget look

Status: proposed (19 Dec). Picture: `docs/design/009-compact-strip.png` (owner said "go ahead"
to the picture; this spec needs the owner's yes before code).

## Why
The Logger sits on top of the CRM, sheets and sites all day, so every pixel covers real work.
While a job runs the owner only needs the job, the timer and Done. Today the job screen is about
230 x 340 px. Calls are rare on site jobs (about 95% have none), and the big Call button caused
an accidental call that lost a job (fixed in the discard change, but the button stays a risk).

## What changes
1. **Strip while working** (about 230 x 48 px): coloured dot, task name, customer name under it
   (cut off with "…", full text on hover), work timer, green ✓ Done, ⌄ to open the card.
2. **Opened card** shows only when needed: starting a job, finishing one ("Got through?",
   "What now"), an incoming call, or when the person clicks ⌄ or presses Ctrl+Shift+L.
   ⌃ in the header closes it back to the strip.
3. **Card contents:** task name and big timer on one row; customer + task type on one line
   with ✎ (click opens the name and task fields); note box; one big green Done; Waiting, Pause
   and Switch as flat icon buttons with small labels under them.
4. **Header:** app icon and name, then ☎ Call (small icon), ⌂ Home, ⋯ menu, ⌃ close.
   The separate In / Out / Task icons during a job merge into the one ☎.
5. **⋯ menu:** Keep on top, Snap to corner, Settings, and Discard job… (red, still asks to
   confirm). Discard is no longer under Done.
6. **Incoming call:** the strip grows to show the call with Log call / Ignore, then shrinks back.
7. **Removed repeats:** "open 1h 18m" under the task name, the MRi324 footer row (agent code
   stays in Settings), the duplicate task title.
8. **Look:** flat Windows widget style (soft card, rounded corners, hairline borders, no raised
   or gradient 3D buttons). Dark and light. Font: Segoe UI Variable (built into Windows 11),
   falling back to Segoe UI, instead of Google Sans Flex, so it looks the same offline.
9. **Window size:** strip 230 x 48; card 230 wide, height fits its content (about 300 max).
   Minimum width 220. Home and Settings screens keep their layout but take the new look.

## How (technical, decided by Claude)
- Same single page `app/index.html` for both versions; no new dependencies.
- Standalone app: a new `resize` window ability so the window itself shrinks to the strip and
  grows for the card, keeping its top-right corner where the person put it. "Snap to corner"
  moves it to the top-right of the screen.
- Claude app version: assumed it cannot resize its own window the same way. There the strip
  sits at the top of the window and the owner sizes the window once. To check on the owner's PC.
- Style clean-up from the backlog is done as part of this: the old layered overrides are
  replaced by one set of rules for the new look.

## Not in this spec
- Changes to what is logged or sent to the sheet (none).
- Home and Settings redesign beyond the new look. Shortcut keys screen, WhatsApp button,
  cancel reasons (backlog).

## Acceptance criteria
1. With a job running and nothing else happening, the window is the 230 x 48 strip showing
   task, customer, timer, ✓ and ⌄.
2. ✓ on the strip does the same as Done today (including "Got through?" when on a call).
3. ⌄ or Ctrl+Shift+L opens the card; ⌃ closes it; the card opens by itself for a new job,
   finishing a job and incoming calls, and goes back to the strip afterwards.
4. Call is only reachable from the small ☎ icon; Discard only from the ⋯ menu, with confirm.
5. No raised/3D buttons; dark and light both readable; nothing overflows at 220 px wide.
6. Before/after pictures of every screen at 220, 230 and 260 px, dark and light, reviewed
   before sending to the owner.
7. All existing page tests and `tests/standalone.test.js` pass; the window shrink/grow works
   in the standalone app.

## Risks (plain words)
- **Hidden controls:** Waiting/Pause/Switch need one extra click (open the card). If the owner
  uses them often, we can add one of them to the strip.
- **Claude app version:** may not shrink by itself (see How). The standalone app will.
- **Bigger change than it looks:** most screens are restyled, so a mistake could hide a button.
  The before/after pictures and existing tests are there to catch that.
