# spaced-recall-academy

> Build an education platform for spaced-repetition flashcards and mastery progress analytics

**Created by RepoForge AI** — Autonomous 12-Agent Software Engineering Platform.

## Features
- REST API CRUD & Search endpoints for modules (/api/modules, PATCH /:id, DELETE /:id)
- Real-time analytics & AI recommendation insights endpoint (/api/insights)
- Atomic JSON schema-validated persistence layer in backend/db.js
- Responsive dark-mode frontend in frontend/ with filtering, status updates, and mobile layout
- Automated HTTP + DB integration tests in tests/app.test.js

## Installation & Quick Start

```bash
npm start
npm test
```

## Environment Variables
- `PORT` (optional, default `3000`): HTTP server port

## Documentation
- [Research Report](docs/RESEARCH.md)
- [Architecture Specification](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
