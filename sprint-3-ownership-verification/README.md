# Sprint 3: Private Item Ownership Verification (User Story #8)

**Hours:** 18 h: backend 12, frontend 4, testing 2
**Figma screens:** View Item Details popup and Verify Ownership popup, plus the private question on the Report Item form

This folder shows the files this sprint added, in the same folder layout as the running app.
The app itself runs from `backend/` and `frontend/` in the project root. Do not run the code from this folder.

## Files
- `backend/sql/001_lost_found_verification.sql`
- `backend/src/models/verificationModel.js`
- `backend/src/controllers/verificationController.js`
- `backend/src/routes/verificationRoutes.js`
- `backend/tests/integration/verification.test.js`
- `frontend/lost-found/details.js`

## Notes
The private question field on the report form is part of `frontend/report-item/` (Sprint 1 folder). Approving or rejecting a claim uses the existing admin claims API from the team.
