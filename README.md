# Lost & Found

## Folder Structure
```text
Sem3_LostAndFound/
├── backend/                  # Active Express + PostgreSQL server (started by npm start)
│   ├── data/                 # JSON data files for legacy prototype
│   ├── src/
│   │   ├── config/           # Database connection & auto table setup (+ legacyDb.js)
│   │   ├── controllers/      # API logic (+ legacy*Controller.js)
│   │   ├── middleware/       # Auth checks, file uploads, error handling
│   │   ├── models/           # PostgreSQL queries (+ legacy*Model.js)
│   │   ├── routes/           # Express API routes (+ legacy*Routes.js)
│   │   ├── scripts/          # Seed & user scripts (+ createLegacyUser.js)
│   │   └── utils/            # Validation & helper functions (+ legacy*.js)
│   ├── test/                 # Unit tests (+ legacy.test.js, legacyAuth.test.js)
│   ├── uploads/              # Uploaded item and claim images
│   ├── .env                  # Local PostgreSQL & admin credentials (keep private)
│   ├── env.example           # Template for .env
│   ├── legacyServer.js       # Legacy JSON-file server (ESM)
│   └── server.js             # Main server entry point
├── frontend/                 # All web pages (HTML, CSS, JS)
│   ├── login/                # Login & forgot-password pages
│   ├── register/             # Account registration page
│   ├── claims/               # My claims & review page
│   ├── mylisting/            # User's own listings
│   ├── notifications/        # Claim status notifications
│   ├── Report Submission Confirmation/  # Report lost/found item form
│   ├── report_status_tracking/          # Track report by ID
│   ├── Item and Claim Status Management/# Admin management dashboard
│   ├── Item Listing Display/ # Alternative item listing view
│   ├── item-details/         # Standalone item details view
│   ├── my_listing/           # Edit listing view
│   ├── dashboard.html        # Main dashboard after login
│   ├── index.html            # Lost items board
│   └── found.html            # Found items board
├── package.json              # Root scripts (start, dev, test, test:legacy)
└── README.md                 # Project guide
```

## Run
```bash
npm install
npm start
```
Open http://localhost:5000 to create an account or sign in. After signing in, the app opens the dashboard. The main navigation connects the dashboard, lost and found items, reporting, your listings, claims, and notifications.
Use **Report Item** and pick *I lost something* or *I found something*.
Sign-in sessions are isolated per browser tab. To test with two accounts, open a fresh tab from the browser's new-tab button, visit the login page, and sign in as the second account; avoid duplicating an already signed-in tab.
The **Track Report** page accepts the numeric report ID shown on the submission confirmation.

The app uses PostgreSQL through `backend/.env`. Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` there. The current database name is `lost_and_found`. Keep `.env` private. The server creates missing tables and adds the app's report and claim columns when it starts. Run `npm start` from the project root; the site and API run together on port 5000.
Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `backend/.env` to configure the admin login. On startup, the app creates that admin if missing and promotes an existing non-admin account with that email; an already-admin account keeps its current password. Use a unique password and keep `.env` private.

## Tests
- Active backend unit tests: `npm test` (runs `node --test backend/test/*.test.js`)
- Legacy JSON backend tests: `npm run test:legacy` (runs `node backend/test/legacy.test.js`)

## API
| Method | Route | Purpose |
|---|---|---|
| POST | /api/reports | Submit lost item report (multipart/form-data, optional `image`) |
| GET | /api/reports?type=lost | List reports |
| POST | /api/found | Submit found item report (multipart/form-data, optional `image` and `storedAt`) |
| GET | /api/found | List found reports |
| GET | /api/reports/:id | Single report (lost or found) |
| GET | /api/found/:id/verification | The finder's private question (for the claimant) |
| POST | /api/found/:id/claims | Signed-in user submits an ownership claim: `detailType`, `answer`, optional `image`; account email is taken from the session |
| GET | /api/found/:id/claims | Item reporter reviews claims for a found item (signed-in account) |
| POST | /api/reports/:id/found-claims | Signed-in user reports finding a lost item; stores the report as a pending claim and locks the item while it is reviewed |
| GET | /api/reports/:id/claims | Item reporter reviews claims for a lost or found item |
| PATCH | /api/claims/:id | Finder approves/declines: `{"decision":"approve"}` or `"decline"` |
| GET | /api/my/claims | Claims submitted by or received by the signed-in account |
| GET | /api/my/notifications | Claim status updates for the signed-in account |
| GET | /api/categories | Category list |
| POST | /api/auth/register | Create an account with `name`, `email`, and `password` |
| POST | /api/auth/login | Sign in and receive a session token |
| GET | /api/auth/me | Return the current account (`Authorization: Bearer <token>`) |
| GET | /api/my/reports | List reports for the signed-in account |

Privacy: public lists never include the verification question or contact details. A claimant's email is shown to the finder only after approval.

The root `npm start` command runs `backend/server.js`. Reports and claims are stored in PostgreSQL: item records are in the `items` table and claim records are in the `claims` table. Claim rows include the related item ID, claimant details, proof, status, and optional image path. Uploaded images are stored under `backend/uploads/`. The older `backend/legacyServer.js` uses JSON files under `backend/data/` and is not started by the root `npm start` command.
The older `/api/items` write endpoints also use the signed-in account: only the report owner can edit, delete, or view its claims. Report status is changed by approving or declining a claim, not by editing the status field. Older duplicate found-item and claim pages redirect to the live pages so they do not create browser-only sample claims.

## Forgot password
Page: http://localhost:5000/login/forgot-password.html (the login page's "Forgot password?" link opens it).

| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/forgot-password | `{ "email" }` – same answer whether or not the account exists; max 5 requests per email per 15 min |
| GET | /api/auth/reset-password/:token | Checks that a reset link is still valid |
| POST | /api/auth/reset-password | `{ "token", "newPassword", "confirmPassword" }` – sets the new password; each link works once and expires after 15 minutes |

- Password rules match the register page: 8+ characters with an uppercase letter, a lowercase letter, a number and a special character.
- Only a hash of the reset token is stored. The active PostgreSQL backend hashes passwords with bcrypt.
- No mail service yet: the reset link is printed in the server terminal. Set `APP_URL` for the link's base address.
- Accounts are stored in the PostgreSQL `users` table used by the root `npm start` app. The older JSON backend files are separate and are not used by that command.
