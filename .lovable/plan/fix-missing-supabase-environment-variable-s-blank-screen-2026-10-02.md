# Fix "Missing Supabase environment variable(s)" blank screen

## What's happening
The connection settings file exists in the workspace and the local build is fine, but the hosted preview builds from the saved project files — and that file is being excluded from saving. So every hosted build ships without the backend address and public key, and the app crashes on load (home, sign-in, everything).

Confirmed findings:
- `.env` contains all six values (URL, publishable key, project ID, plus `VITE_` copies).
- `.gitignore` lists `.env`, `.env.local`, `.env.production`, `.env.development`, `.env.*.local`.
- `git ls-files .env` returns nothing — the file is not tracked, so the hosted build never sees it.
- The crash is in the browser bundle (`assets/dist-*.js`), where `import.meta.env.VITE_SUPABASE_URL` / `_PUBLISHABLE_KEY` are undefined — exactly what happens when the build has no `.env`.
- Last time's fix (re-binding secrets + restart) only refreshed the sandbox, which is why the error came back.

## Fix
1. Remove the `.env` lines from `.gitignore` so the file is saved with the project. It only holds the public backend address and publishable key (safe to ship in the browser anyway; no private keys are in it).
2. Re-bind the backend connection once more so the sandbox values are fresh.
3. Verify: load `/`, `/auth`, `/services` in a headless browser and confirm no "Missing Supabase" error and that sign-in renders; check the build log is clean.

## Technical details
- No changes to the auto-generated backend client file.
- Private keys (service role) stay in managed secrets, never in `.env`.
- Record in AGENTS.md: "`.env` must stay tracked (not gitignored) — hosted builds inline `VITE_SUPABASE_*` from it; without it the client bundle crashes."
