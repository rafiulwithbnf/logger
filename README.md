# B&F Logger

A small always-on-top Windows app for logging calls and tasks. Every entry goes to a Google Sheet.

## For agents: install
1. Download **BnF-Logger-Setup-x.y.z.exe** from the latest
   [Release](https://github.com/rafiulwithbnf/logger/releases/latest).
2. Run it. Windows may say "Windows protected your PC" (the app isn't signed yet):
   click **More info → Run anyway**.
3. In the app, click the settings button and fill in what your manager gives you:
   sheet link, secret, your agent code and your tab. Save.
The app updates itself when a new version is released.

Your entries are kept on your PC (Documents\B&F Logger\log.json) until the sheet confirms them.

## For the manager: set up the team sheet
1. Make a copy of the sheet (File → Make a copy); the script comes with it.
2. Extensions → Apps Script → Deploy → New deployment → Web app,
   Execute as **Me**, Who has access **Anyone**. Copy the /exec link.
3. CRM Automation → **Show app secret**.
4. For each agent: CRM Automation → **Create agent tab** (name it with their code).
5. Give each agent: the link, the secret, their code and their tab name.

## What's in here
| Path | What |
|---|---|
| `app/index.html` | The app page (same page as the owner's Claude version) |
| `electron/` | The standalone layer: window, shortcut, notifications, files, sending, updates |
| `apps-script/Code.gs` | The Google Sheet script |
| `docs/` | Specs, decisions, backlog |
| `tests/` | Test that runs the real app against a fake sheet |

## Releasing a new version (owner)
Change `version` in `package.json`, commit, then tag it `vX.Y.Z` and push the tag.
GitHub builds the installer and publishes the Release; installed apps update on next restart.
