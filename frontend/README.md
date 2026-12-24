# WaterWatch AI Frontend

Next.js App Router client for the WaterWatch AI civic reporting platform.

## Stack

- Next.js, TypeScript, Tailwind CSS
- shadcn-style UI primitives, Lucide icons
- React Hook Form + Zod
- Axios API client
- React Leaflet + OpenStreetMap
- Recharts
- Zustand auth state

## Setup

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

The app runs at `http://localhost:3001` because port 3000 may already be in use.

Set the backend CORS origin to include the frontend URL:

```env
CLIENT_URL=http://localhost:3000,http://localhost:3001
```

`NEXT_PUBLIC_API_BASE_URL` is the only frontend environment variable. Do not put JWT, MongoDB, Cloudinary, or Gemini secrets in frontend env files.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server on port 3001 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |

## Testing credentials

See the root `README.md` for every seeded login, including NGOs, businesses, and tanker providers.

## Roles

- Citizen: `/citizen/*`
- Admin: `/admin/*`
- Field worker: `/field-worker/*`
- NGO: `/ngo/*`
- Business: `/business/*`
- Tanker provider: `/tanker/*`

Unauthenticated users are redirected to `/login`. Role mismatches are redirected to the correct dashboard.

## Backend contract

The UI uses the Express API documented in `backend/API.md`. Report titles are stored in the backend `landmark` field and also prefixed to the description, because the report model has no separate title field.

Forgot-password is not implemented because the backend has no reset endpoint.

## Notes

- AI results are displayed as suggestions.
- Weather cards show provider, timestamp, and a non-flood disclaimer.
- Public map data is anonymized.
- Image uploads follow backend limits: JPEG/PNG/WebP, 5 MB.
