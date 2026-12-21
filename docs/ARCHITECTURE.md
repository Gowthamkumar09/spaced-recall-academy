# Software Architecture — spaced-recall-academy

> Created by **RepoForge AI** (Software Architect Agent)

## Folder Structure
- `frontend/`: Responsive web UI (`index.html`, `styles.css`, `app.js`)
- `backend/`: HTTP REST API (`server.js`), persistence engine (`db.js`), schema (`schema.json`)
- `tests/`: Automated end-to-end verification suite (`app.test.js`)
- `docs/`: Research, Architecture, API, and Deployment specs

## API Contracts
- `GET /api/health` — Health status & RepoForge attribution
- `GET /api/modules?q=&category=&status=` — Search & filter records
- `POST /api/modules` — Create validated record
- `PATCH /api/modules/:id` — Update record status/fields
- `DELETE /api/modules/:id` — Remove record
- `GET /api/insights` — Domain analytics & AI recommendations

## Requirements
1. REST API CRUD & Search endpoints for modules (/api/modules, PATCH /:id, DELETE /:id)
2. Real-time analytics & AI recommendation insights endpoint (/api/insights)
3. Atomic JSON schema-validated persistence layer in backend/db.js
4. Responsive dark-mode frontend in frontend/ with filtering, status updates, and mobile layout
5. Automated HTTP + DB integration tests in tests/app.test.js
