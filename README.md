# Sprints

One folder per sprint, each with the same layout as the running app (`backend/src/controllers`, `models`, `routes`, `frontend/...`).
Every file appears in exactly one sprint folder: the sprint that first added it.

| Sprint | Story | Hours | Files |
|---|---|---|---|
| [Sprint 1](sprint-1-lost-report/README.md) | Lost Item Report Submission (User Story #8) | 18 h: backend 12, frontend 4, testing 2 | 16 |
| [Sprint 2](sprint-2-found-report/README.md) | Found Report (User Story #6) | 9 h: backend 7, frontend 1, testing 1 | 2 |
| [Sprint 3](sprint-3-ownership-verification/README.md) | Private Item Ownership Verification (User Story #8) | 18 h: backend 12, frontend 4, testing 2 | 6 |
| [Sprint 4](sprint-4-forgot-password/README.md) | Forgot Password (User Story #8) | 8 h: backend 5, frontend 2, testing 1 | 9 |
| [Sprint 5](sprint-5-download-report/README.md) | Download Report | 8 h: backend 5, frontend 2, testing 1 | 12 |

## Used by every sprint (only in the project root)
- `backend/package.json`
- `backend/package-lock.json`
- `backend/.env.example`
- `backend/scripts/migrate.js`
- `backend/src/config/db.js`
- `backend/src/middleware/errorHandler.js`
- `backend/src/middleware/notFound.js`
- `backend/src/utils/httpError.js`
- `backend/src/server.js`
- `package.json`
- `.gitignore`
- `README.md`

The app runs from `backend/` and `frontend/` in the project root. These folders only show what each sprint added.
