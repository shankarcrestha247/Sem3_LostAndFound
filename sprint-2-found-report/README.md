# Sprint 2: Found Report (User Story #6)

**Hours:** 9 h: backend 7, frontend 1, testing 1
**Figma screens:** Found Items list (the found form is the same Report Item page as Sprint 1, opened with "I found something")

This folder shows the files this sprint added, in the same folder layout as the running app.
The app itself runs from `backend/` and `frontend/` in the project root. Do not run the code from this folder.

## Files
- `frontend/lost-found/found.html`
- `frontend/lost-found/found.js`

## Notes
The Sprint 2 backend is `POST /api/lost-found/found` and `GET /api/lost-found/found`. They live in the shared `lostFoundModel.js`, `lostFoundController.js` and `lostFoundRoutes.js` inside the Sprint 1 folder, because lost and found reports use the same code.
