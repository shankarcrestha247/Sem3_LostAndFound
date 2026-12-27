# Sprint 4: Forgot Password (User Story #8)

**Hours:** 8 h: backend 5, frontend 2, testing 1
**Figma screens:** Forgot Password

This folder shows the files this sprint added, in the same folder layout as the running app.
The app itself runs from `backend/` and `frontend/` in the project root. Do not run the code from this folder.

## Files
- `backend/src/utils/tokens.js`
- `backend/src/models/passwordResetModel.js`
- `backend/src/controllers/passwordResetController.js`
- `backend/src/routes/passwordResetRoutes.js`
- `backend/scripts/create-user.js`
- `backend/tests/unit/passwordReset.test.js`
- `frontend/login/forgot-password.html`
- `frontend/login/forgot-password.css`
- `frontend/login/forgot-password.js`

## Notes
Users are read from the same `backend/data/users.json` as the login feature, with bcrypt hashes.
