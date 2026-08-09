# SmartStore AI — PHP / InfinityFree Edition

A PHP port of the original React + Node + Express **SmartStore AI** inventory
app. Rewritten to run on **InfinityFree**, which only supports PHP (no Node, no
build step). The data is stored locally in **JSON files**, exactly as the
original design intended.

## What changed vs. the React version
- **Backend:** Node `server.ts` + Express replaced by `php/api.php` — every
  `/api/*` route is replicated 1:1.
- **Storage:** `JsonStorageEngine` (TypeScript) → `php/storage.php`. Atomic
  writes via a `.tmp` file + `rename()` (the same "LOCK_EX swap" strategy),
  with an in-memory cache and auto-seeding on first run.
- **Matching engine:** `php/match.php` ports all 5 stages
  (exact / normalized / alias / fuzzy Jaccard / Gemini semantic).
- **AI endpoints:** `php/gemini.php` calls Google's Gemini REST API over curl
  (image scan, voice/NLP, semantic match). Works on InfinityFree's outbound
  HTTPS.
- **Frontend:** React components → a single vanilla-JS SPA (`js/app.js`) styled
  with Tailwind (Play CDN). No npm, no bundler.

## Project layout
```
/index.php          SPA shell (Tailwind + bento UI)
/js/app.js          Vanilla-JS front end (all views)
/php/
  config.php        Paths + Gemini config
  config.sample.php Template for your local key
  storage.php       JSON storage engine + transactions
  seed.php          Seed data (first-run)
  match.php         5-stage matching engine
  gemini.php        Gemini REST helper (curl)
  api.php           API router (all endpoints)
/storage/
  /.htaccess        Blocks public web access to JSON files
  /data/*.json      Auto-created on first run (items, categories, ...)
/.htaccess          Routing: /api/* -> php/api.php, SPA fallback
```

## Deploy to InfinityFree
1. In the InfinityFree control panel, open **File Manager** and go to `htdocs/`.
2. Upload the **entire** contents of this project into `htdocs/` (so
   `index.php`, `js/`, `php/`, `storage/` all sit at the root of `htdocs`).
3. (Optional but recommended) enable the AI features:
   - Create `php/config.local.php` from `php/config.sample.php`.
   - Paste your Gemini API key (free from https://aistudio.google.com/app/apikey).
   - The file is git-ignored and blocked from web access.
4. Visit your InfinityFree subdomain. The app auto-seeds demo data on first load.

## Local development
```bash
php -S localhost:8000 -t .   # serves with .htaccess via built-in router? 
# The built-in server ignores .htaccess. Use a real Apache, OR:
php -S localhost:8000        # then visit http://localhost:8000/php/api.php/...
# For a faithful test, run Apache locally (e.g. XAMPP, MAMP, `phpstudy`).
```

For the SPA + clean `/api/*` URLs, use Apache locally so `.htaccess` applies.
The data files live in `storage/data/` and are created automatically.

## API endpoints (unchanged from the original)
| Method | Route | Purpose |
|--------|-------|---------|
| GET  | `/api/system/health` | Stats + AI accuracy |
| GET  | `/api/inventory` | Items + categories |
| POST | `/api/inventory/item` | Create / update item |
| POST | `/api/inventory/alias` | Register alias |
| POST | `/api/inventory/transaction` | IN / OUT / ADJUST |
| GET  | `/api/inventory/stock-card/{id}` | Ledger for item |
| POST | `/api/ai/match` | Test matching engine |
| POST | `/api/ai/scan-image` | Gemini vision extraction |
| POST | `/api/ai/process-voice` | Gemini NLP command |
| GET  | `/api/audit-logs` | Audit trail |
| GET  | `/api/backup` | JSON database backup |

## Security notes
- `storage/` and `php/config.local.php` are denied from public web access via
  `.htaccess`.
- All JSON writes use atomic temp-file + rename; reads fall back to seed data if
  the disk is ever unavailable.
- The AI image/voice endpoints send data to Google's Gemini API only when a key
  is configured; without a key the app still works for all manual inventory ops
  and the local 4-stage matching.

## Notes / differences
- Tailwind is loaded via the Play CDN (`cdn.tailwindcss.com`) to avoid a build
  step. For production you can download the compiled CSS and reference it locally
  (InfinityFree allows static assets) to remove the CDN dependency.
- The Gemini model defaults to `gemini-2.0-flash` (fast/cheap). Override via
  `GEMINI_MODEL` in `config.local.php` if you prefer a different model.
