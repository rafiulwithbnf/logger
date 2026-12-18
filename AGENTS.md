# B&F Logger: project rules

Follows aidlc-kit global rules. Project specifics:
- `app/index.html` is the single source for both versions: the owner's Claude artifact and the
  standalone app. A change must keep both working (run the page tests and `tests/standalone.test.js`).
- Red data: customer names, numbers and notes. Never in this repo, tests or screenshots; tests use
  made-up names only. The sheet link and secret live only in each person's settings.
- Releases (tags `v*`) go to every agent automatically: always ask the owner first.
