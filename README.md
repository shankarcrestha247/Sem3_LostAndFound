# Lost & Found

- Sprint 1 – User Story #8: Lost Item Report Submission
- Sprint 2 – User Story #6: Found Report
- Sprint 3 – User Story #8: Private Item Ownership Verification
- Sprint 4 – User Story #8: Forgot Password
- Sprint 5 – Download Report

## Run
```
cd backend
npm install
copy .env.example .env      (then fill in your PostgreSQL details)
npm run migrate             (creates/updates the tables, safe to repeat)
npm start
```
Pages are served by the backend: http://localhost:5000/lost-found/index.html, `/lost-found/found.html`,
`/report-item/report.html`, `/login/forgot-password.html`, `/download-report/download.html`.

## Folder structure
```
backend/
  sql/            migrations (000 base tables, 001 lost/found + verification, 002 report downloads)
  scripts/        migrate.js, create-user.js
  src/            config/  controllers/  middleware/  models/  routes/  utils/  server.js
  tests/          unit/ (no database)   integration/ (needs a *_test database)
frontend/         lost-found/  report-item/  login/  download-report/
```

## API
| Area | Routes |
|---|---|
| Lost / found reports | `POST /api/lost-found/lost`, `POST /api/lost-found/found` (multipart, optional `image`), `GET /api/lost-found/lost`, `GET /api/lost-found/found`, `GET /api/lost-found/categories` |
| Ownership verification | `GET /api/verification/found/:id/question`, `POST /api/verification/found/:id/claims`, `GET /api/verification/detail-types` |
| Forgot password | `POST /api/auth/forgot-password`, `GET /api/auth/reset-password/:token`, `POST /api/auth/reset-password` |
| Download reports | `GET /api/downloads/types`, `GET /api/downloads/generate?type=lost\|found\|claims\|system&startDate=&endDate=&status=`, `GET /api/downloads/recent?limit=5`, `GET /api/downloads/recent/:id/file` |

Reports are items in the shared `items` table (type "Lost Item" / "Found Item"). Contact details and the private
verification question live in `item_private`, so the team's `SELECT * FROM items` APIs can never expose them.
Claims go in the shared `claims` table (`claim_reason` = type of detail, `proof_details` = the answer), so the admin claims page shows them.
Approving or rejecting a claim is done by the existing admin claims API.

### Download reports
CSV files that open in Excel. Lost/found: filter by date (the item date) and status (Open, Claimed, Returned).
Claims: filter by claim date and status (Pending, Approved, Rejected). System: summary + all items + all claims, date range only.
Reports never include contact details, claimant emails, proof details or verification questions. Every download is logged
in `report_downloads` for the "Recent Downloads" table.

### Forgot password
Reset links work once and expire after 15 minutes; only a hash of the token is stored; max 5 requests per email per 15 minutes.
Users are read from `backend/data/users.json` (the login feature's file, bcrypt hashes). No mail service yet: the link is printed
in the server terminal; set `APP_URL` in `.env` for the link's base address. To make a test user:
`node scripts/create-user.js you@example.com "Password1!" "Your Name"`

## Tests
```
npm test        # unit tests, no database needed
npm run test:db # database tests: create an empty database whose name ends in _test (default lostfound_test) first
```
The database tests refuse to run on any database whose name does not end in `_test`, because they empty the tables.
