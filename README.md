# Lost & Found

- Sprint 1 – User Story #8: Lost Item Report Submission
- Sprint 2 – User Story #6: Found Report
- Sprint 3 – User Story #8: Private Item Ownership Verification
- Sprint 4 – User Story #8: Forgot Password

## Run
```
npm install
npm start
```
Open http://localhost:5000 (Lost Items) or http://localhost:5000/found.html (Found Items).
Use **Report Item** and pick *I lost something* or *I found something*.

## API
| Method | Route | Purpose |
|---|---|---|
| POST | /api/reports | Submit lost item report (multipart/form-data, optional `image`) |
| GET | /api/reports?type=lost | List reports |
| POST | /api/found | Submit found item report (multipart/form-data, optional `image` and `storedAt`) |
| GET | /api/found | List found reports |
| GET | /api/reports/:id | Single report (lost or found) |
| GET | /api/found/:id/verification | The finder's private question (for the claimant) |
| POST | /api/found/:id/claims | Submit ownership claim: `detailType`, `answer`, `claimantEmail`, optional `image` |
| GET | /api/found/:id/claims | Finder reviews claims (header `x-user-email` = finder) |
| PATCH | /api/claims/:id | Finder approves/declines: `{"decision":"approve"}` or `"decline"` |

Privacy: public lists never include the verification question or contact details. A claimant's email is shown to the finder only after approval.
| GET | /api/categories | Category list |

Data is stored in `backend/data/reports.json`, images in `backend/uploads/`.
Tests: `npm test`

## Forgot password (Sprint 4)
Page: http://localhost:5000/login/forgot-password.html (the login page's "Forgot password?" link opens it).

| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/forgot-password | `{ "email" }` – same answer whether or not the account exists; max 5 requests per email per 15 min |
| GET | /api/auth/reset-password/:token | Checks that a reset link is still valid |
| POST | /api/auth/reset-password | `{ "token", "newPassword", "confirmPassword" }` – sets the new password; each link works once and expires after 15 minutes |

- Password rules match the register page: 8+ characters with an uppercase letter, a lowercase letter, a number and a special character.
- Only a hash of the reset token is stored. Passwords are hashed with scrypt (`backend/auth.js`), so the login API can reuse `verifyPassword`.
- No mail service yet: the reset link is printed in the server terminal. Set `APP_URL` for the link's base address.
- Users live in `backend/data/users.json` (git-ignored). Until register is connected to the backend, create one with:
  `node backend/create-user.js you@example.com "Password1!" "Your Name"`
  The register API must store emails in lower case and use `hashPassword` from `backend/auth.js`.
