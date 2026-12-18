# Spec 008: standalone Windows app (no Claude needed)

Status: approved (owner, 18 Dec); implemented; tested here on Linux (app opens on top, sends to a
test sheet with the agent's code and tab, backup file, pin). Not tested on Windows yet.

Also done: sheet menu "Create agent tab"; script accepts any tab with the log's headers (never
DASHBOARD); the app's "Send to tab" is a box you can type in.

## Why
The owner wants to share the call logger with team mates who don't have Claude.
Start with 2 people; if it goes well, 30–50.

## What the user gets
- A normal Windows installer ("Call Logger Setup.exe"). Install once; it starts like any app.
- Same app, same look and features as the owner's: small always-on-top window, Ctrl+Shift+L,
  notifications, sending to the Google Sheet, local backup on the PC.
- Updates itself: when the owner releases a new version, the app downloads it in the
  background and installs it on the next restart. No new file to send.
- First run asks for: sheet link, secret, agent code, tab (as today in Settings).

## Sheet setup for the team
- One shared team sheet, **one tab per person** (owner's choice). Each person's Settings point to
  their own tab. The owner keeps his own separate sheet.
- The dashboard already has a "Tab" picker, so each person's numbers can be viewed.

## How it is built (technical, decided by Claude; see decision 0002)
- One copy of the app page (`app/index.html`) for both versions. A small "standalone layer" gives
  the page the same window/file/sending abilities the Claude app gives it today.
- Packaged with Electron (the engine many desktop apps use, e.g. VS Code, Slack).
- Built and published by GitHub Actions on a Windows machine, free for a public repository.
- Updates via GitHub Releases.

## Not in this spec (backlog)
- Mac version. Code signing (removes Windows' "unknown publisher" warning; costs money).
- Separate secrets per person (today everyone on the team sheet shares one secret).
- Script speed-ups (fewer sheet trips, batch sending): needed before 30–50 people, see Risks.

## Acceptance criteria
1. Installer runs on Windows 10/11 without Claude; app opens always-on-top, frameless, resizable.
2. Ctrl+Shift+L shows/hides it. Notifications work.
3. With a test sheet link + secret, entries reach the sheet; when offline they wait and send later.
4. Backup file is written to Documents\Call Logger\log.json.
5. A new GitHub release is picked up by an installed copy and applied on restart.
6. The owner's Claude version keeps working unchanged (all existing tests pass).

## Risks (plain words)
- **Many people at once:** the sheet script handles one save at a time. Others wait up to ~30 s;
  if they still can't get in, the app keeps the entry and retries, so nothing is lost, only delayed.
  At 30–50 people the script speed-ups (backlog) should be done first.
- **Google limit:** all saves run as the owner's Google account; Google allows about 30 at the
  very same moment. Fine for a team logging calls; batch sending makes it safer.
- **Unsigned app:** Windows shows "unknown publisher" the first time. Click More info → Run anyway.
- **Public code:** the app's code is public on GitHub (needed for free updates). It contains no
  data, links or secrets; those stay in each person's Settings.
