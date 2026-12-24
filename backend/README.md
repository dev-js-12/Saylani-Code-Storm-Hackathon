# WaterWatch AI Backend

Express + TypeScript REST API for **WaterWatch AI — Smart Water & Rain Intelligence Platform**.

Citizens submit location-aware water reports. The API stores evidence, fetches weather context, generates AI suggestions, and supports admin review plus field-worker resolution. AI output is advisory only. Weather values are forecast context, not confirmed flood predictions.

## Documentation sources

Requirements were taken from:

- `WaterWatch_AI_README.md` (project root)
- `WaterWatch_AI_Complete_Hackathon_Proposal.pdf`

If those documents differed, the more specific requirement was used:

| Topic | Choice |
| --- | --- |
| Frontend contract | Next.js origin via `CLIENT_URL` (README / task). Proposal mentioned React + Vite. |
| Photo | Optional (README + proposal). |
| Field workers | Implemented for MVP (README + task). Proposal listed the role as optional. |
| Duplicate detection | Implemented (README AI features + task). Proposal listed it as nice-to-have. |
| Folder name | `backend/` as requested. README examples used `server/`. |

## Stack

- Node.js, Express, TypeScript
- MongoDB + Mongoose
- JWT + bcrypt
- Zod validation
- Multer uploads
- Cloudinary image storage
- Gemini image/text analysis
- Open-Meteo weather

## Setup

```bash
cd backend
cp .env.example .env
# fill MONGO_URI, JWT_SECRET, and optional Cloudinary / Gemini keys
npm install
npm run seed
npm run dev
```

API base URL: `http://localhost:5000/api`

Health check: `GET /api/health`

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start with reload |
| `npm run build` | Compile TypeScript |
| `npm start` | Run compiled server |
| `npm run typecheck` | Type-check without emit |
| `npm test` | Run automated tests |
| `npm run seed` | Create demo citizen, admin, and field worker accounts |

## Testing credentials (after seed)

See the root `README.md` for the full list of citizen, admin, field worker, NGO, business, and tanker accounts.

| Role | Email | Password |
| --- | --- | --- |
| Citizen | `yosef.c@example.com` | `Citizen@123` |
| Admin | `tina.r@example.net` | `Admin@123` |
| Field worker | `walter.e@example.net` | `Worker@123` |

Change these values in `.env` before any shared deployment.

## Environment variables

See `.env.example`. Secrets stay on the server. Never put JWT, MongoDB, Cloudinary, or Gemini keys in frontend env files.

Cloudinary is required only when a request includes an image. Reports without photos can still be stored.

If Gemini is not configured, the API stores a fallback suggestion with `reviewRequired: true` and `fallbackUsed: true`.

Open-Meteo typically works without an API key for non-commercial use. Check current provider terms before production.

## Roles

- **Citizen:** register/login, create reports, track own reports, add requested information
- **Admin:** review all reports, correct AI suggestions, assign workers, update status, view analytics
- **Field worker:** view assigned work, accept tasks, add notes, upload before/after images, submit completion

Identity is always taken from the JWT. Client-supplied user IDs or roles are ignored.

## Workflow

```text
SUBMITTED -> UNDER_REVIEW -> ASSIGNED -> IN_PROGRESS -> RESOLVED
```

`REJECTED` and `DUPLICATE` are terminal alternatives. Every status change stores actor, timestamp, and reason.

Field-worker completion does **not** auto-resolve a report. An administrator must verify evidence and set `RESOLVED`.

## Uploads

Multipart field name: `image`

Allowed types: JPEG, PNG, WebP  
Default max size: 5 MB (`MAX_IMAGE_SIZE_MB`)

Citizen create report fields:

- `category`
- `description`
- `latitude`
- `longitude`
- `landmark` (optional)
- `citizenPriorityHint` (optional)
- `image` (optional file)

## API documentation

See [API.md](./API.md) for routes, auth rules, and request/response examples.

## Testing notes

Automated tests use MongoDB Memory Server and mock Cloudinary, Gemini, and Open-Meteo by default.

A separate live Open-Meteo check runs when the network is available. Gemini and Cloudinary are **not** claimed as live-verified unless valid credentials are present and a live call succeeds.

## Security

- bcrypt password hashing
- JWT authentication
- RBAC on protected routes
- Helmet headers and CORS allow-list
- Rate limits for auth, report submission, and weather
- Zod validation and Mongo operator sanitization
- Citizens can only read their own reports
- Field workers can only read assigned reports
- Public map payloads omit reporter identity, phone, and description
