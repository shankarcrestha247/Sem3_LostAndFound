# Lost & Found

- Sprint 1 – User Story #8: Lost Item Report Submission
- Sprint 2 – User Story #6: Found Report
- Sprint 4 – User Story #8: Private Item Ownership Verification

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
