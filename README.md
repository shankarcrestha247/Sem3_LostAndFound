# Lost & Found – Sprint 1 (User Story #8: Lost Item Report Submission)

## Run
```
npm install
npm start
```
Open http://localhost:5000 (Lost Items list) → **Report Item** to submit a report.

## API
| Method | Route | Purpose |
|---|---|---|
| POST | /api/reports | Submit lost item report (multipart/form-data, optional `image`) |
| GET | /api/reports?type=lost | List reports |
| GET | /api/reports/:id | Single report |
| GET | /api/categories | Category list |

Data is stored in `backend/data/reports.json`, images in `backend/uploads/`.
Tests: `npm test`
