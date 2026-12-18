# 0002: How the standalone app is packaged, published and updated

Status: approved (owner, 18 Dec 2026)

## Decision
- **Electron** wraps the existing app page into a Windows program. A preload file provides the same
  `desktop` abilities the Claude app gives (window options, always-on-top, shortcut, notifications,
  files, sending), so the page code stays one copy.
- **Sending** uses Electron's built-in network request instead of `curl`.
- **electron-builder** makes the installer; **electron-updater** does automatic updates.
- **GitHub**: a new public repository (e.g. `rafiulwithbnf/call-logger`). GitHub Actions builds the
  installer on Windows and attaches it to a Release. Free.
- No Vercel or other server needed: the Google Sheet stays the backend.

## Why
- Keeps one app for the owner (Claude) and the team (standalone): every fix reaches both.
- Free, no server to run, updates without sending files.

## New dependencies (owner said yes, 18 Dec). Pinned versions: electron 45.8.2, electron-builder 26.18.0, electron-updater 6.8.11
- `electron` – the desktop engine. Without it: no standalone always-on-top window.
- `electron-builder` – makes the installer. Without it: hand-made zips, no auto-update.
- `electron-updater` – automatic updates. Without it: send a new installer each time.

## Data
No new place receives data: entries still go only to each person's Google Sheet, backups only
to their own PC. GitHub holds code only.

## Undo
Delete the repository and uninstall the app; the owner's Claude version is unaffected.

## Security notes (kit-security, 18 Dec)
- The standalone layer only runs the app's own sending command (curl); anything else is refused.
- Remaining `npm audit` findings are in the installer-building tools (run only on GitHub's build
  machine, never shipped) and one moderate one in electron-updater's version parsing (reads version
  numbers from our own GitHub releases). Accepted for now; recheck at each release.
- Team sheet: everyone shares one secret, so any agent could write to another agent's tab.
  Separate secrets per person is on the backlog.
