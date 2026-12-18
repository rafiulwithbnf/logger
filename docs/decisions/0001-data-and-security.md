# 0001 — Where the call logger keeps and sends data

Status: proposed
Date: 2026-12-09

## Decision
- Customer file names, optional phone numbers and notes (Red data) are kept in
  two places only: the app on Rafiul's work PC (its own storage, plus a backup
  file in `Documents/MRi324 Call Log`) and the company Google Sheet
  (TEST-LOG / AGENT-ACTIVITY-LOG), where this data already lived.
- The app sends rows to an Apps Script web app owned by Rafiul's Google
  account. The link is set to "Anyone" so the app can reach it without a
  sign-in; every request must carry a secret code, stored in the script's
  properties and in the app's settings. Without the code the script refuses.
- The secret and the link are not written in any code, repo, chat log or spec.
- No other service receives the data.

## Why
The sheet is already the team's record; this only removes manual typing.

## Risks and how to undo
- Anyone with both the link and the secret could add rows. Change the secret
  (CRM Automation → Show app secret after deleting the APP_SECRET property)
  and update the app.
- Anyone who uses this PC's account can open the app and its backup file.
- To stop: archive the web app deployment in Apps Script; the app keeps rows
  locally until it is set up again.
