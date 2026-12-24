# WaterWatch AI

## Smart Water & Rain Intelligence Platform

WaterWatch AI is a citizen-powered platform for reporting water-related
issues and viewing location-aware weather context. Citizens submit a
report with a description, optional photo, and GPS/map location. AI
assists with classification and summarization. Administrators review
reports, assign field workers, and track resolution.

> **Project status:** Hackathon MVP / prototype. AI results are
> suggestions for human review. Weather forecasts are not confirmed
> flood predictions. Unless an official integration is implemented,
> reports are not connected to municipal response systems.

## Core Features

-   **Citizen reporting:** Register/login, choose issue type, submit
    description and optional photo, capture GPS or select a map pin, and
    track report status.
-   **AI-assisted analysis:** Suggest issue category, summarize
    image/text, recommend priority, and flag possible duplicates for
    administrator review.
-   **Weather intelligence:** Retrieve rainfall/forecast context for
    report coordinates and display the provider and forecast timestamp.
-   **Interactive map:** Show report markers, filters, and report
    details using React Leaflet and OpenStreetMap.
-   **Admin operations:** Review reports, correct AI suggestions, set
    priority, assign field workers, update status, and view analytics.
-   **Field operations:** View assigned reports, update progress, add
    notes, and submit before/after evidence.

## User Roles

  -----------------------------------------------------------------------
  Role                                Permissions
  ----------------------------------- -----------------------------------
  Citizen                             Create reports, upload evidence,
                                      view and track own reports.

  Admin / Coordinator                 Review all reports, correct AI
                                      suggestions, manage priority,
                                      assign workers, update statuses,
                                      view analytics.

  Field Worker                        View assigned reports, update
                                      progress, add notes and completion
                                      evidence.

  Super Admin (future)                Manage administrator accounts,
                                      system settings, and permissions.
  -----------------------------------------------------------------------

The MVP should implement Citizen, Admin, and Field Worker.

## Technology Stack

### Frontend

-   Next.js (App Router), TypeScript
-   Tailwind CSS, shadcn/ui, Lucide React
-   Axios or Fetch
-   React Leaflet
-   Recharts
-   React Hook Form + Zod
-   Zustand where shared client state is needed

### Backend

-   Node.js + Express.js + TypeScript
-   MongoDB + Mongoose
-   JWT authentication, bcrypt
-   Zod validation
-   Multer or equivalent upload handling

### External Services

-   MongoDB Atlas --- database
-   Cloudinary --- image storage
-   OpenStreetMap + Leaflet --- map display
-   Open-Meteo --- weather context
-   Gemini API or another supported model --- AI image/text analysis

Free-tier availability, quotas, licensing, and commercial-use terms can
change. Check provider terms before deployment.

## System Architecture

``` text
Next.js Frontend
       |
       v
Express REST API
  |      |       |
  v      v       v
MongoDB Cloudinary AI Provider
       |
       +---- Weather Provider
       |
       +---- Map data / GeoJSON
```

Keep all secret keys on the backend. Never expose database credentials,
JWT secrets, Cloudinary secrets, or AI keys in browser code.

## Suggested Project Structure

``` text
waterwatch-ai/
├── client/                         # Next.js frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── (public)/
│   │   │   ├── (auth)/
│   │   │   ├── citizen/
│   │   │   ├── admin/
│   │   │   └── field-worker/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── shared/
│   │   │   └── maps/
│   │   ├── features/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── store/
│   │   ├── types/
│   │   └── lib/
│   └── package.json
├── server/                         # Express backend
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── reports/
│   │   │   ├── ai/
│   │   │   ├── weather/
│   │   │   ├── assignments/
│   │   │   └── analytics/
│   │   ├── models/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── app.ts
│   └── package.json
├── .gitignore
└── README.md
```

## Prerequisites

-   Node.js LTS
-   npm, pnpm, or yarn
-   Git
-   MongoDB Atlas account or local MongoDB
-   Cloudinary account (if using hosted image uploads)
-   AI provider API key (if enabling AI analysis)

## Getting Started

Clone the repository:

``` bash
git clone <YOUR_REPOSITORY_URL>
cd waterwatch-ai
```

Install dependencies in separate terminals:

``` bash
cd client
npm install
```

``` bash
cd server
npm install
```

Create the environment files shown below, then start each app using the
scripts defined in its `package.json`. Typical development commands are:

``` bash
# In server/
npm run dev

# In client/
npm run dev
```

Next.js typically runs at `http://localhost:3000`. Set the backend port
and frontend API URL to match your configuration.

## Environment Variables

### Backend: `server/.env`

``` env
NODE_ENV=development
PORT=5000

MONGO_URI=

JWT_SECRET=
JWT_EXPIRES_IN=7d

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

AI_PROVIDER=gemini
AI_API_KEY=
AI_MODEL=

WEATHER_PROVIDER=open-meteo
CLIENT_URL=http://localhost:3000
```

Open-Meteo may be usable without an API key under its applicable
free-access terms. Keep the provider configurable.

### Frontend: `client/.env.local`

``` env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api
```

Only variables intentionally prefixed with `NEXT_PUBLIC_` should be
exposed to the browser. Never place secret credentials in frontend
environment variables.

## Application Workflows

### Citizen report

1.  Citizen registers or signs in.
2.  Selects Water Leakage, Water Shortage, Blocked Drain,
    Waterlogging/Flooding, or Other.
3.  Adds a description and optional photo.
4.  Shares GPS location or selects a map pin.
5.  Backend validates the request and stores the image.
6.  AI returns suggested category, summary, and priority.
7.  Backend saves the report and AI analysis.
8.  Citizen receives a report reference and can track status.

### Admin

1.  Reviews new reports and AI suggestions.
2.  Corrects category or priority where needed.
3.  Checks location and weather context.
4.  Assigns the report to a field worker.
5.  Monitors progress and verifies completion.

### Field Worker

1.  Views assigned reports.
2.  Updates progress.
3.  Adds notes and optional before/after photos.
4.  Submits work as completed.
5.  Admin reviews evidence and updates final status.

### Suggested Status Lifecycle

``` text
SUBMITTED -> UNDER_REVIEW -> ASSIGNED -> IN_PROGRESS -> RESOLVED
```

`REJECTED` and `DUPLICATE` can be alternate terminal statuses. Record
each status change with actor, timestamp, and reason.

## API Overview

Suggested endpoints; document the final implemented routes and response
schemas as development progresses.

  --------------------------------------------------------------------------------------------
  Method                  Endpoint                                     Purpose
  ----------------------- -------------------------------------------- -----------------------
  POST                    `/api/auth/register`                         Register citizen

  POST                    `/api/auth/login`                            Authenticate user

  POST                    `/api/reports`                               Create report with
                                                                       optional image

  GET                     `/api/reports/mine`                          List citizen's own
                                                                       reports

  GET                     `/api/reports/:id`                           Get an authorized
                                                                       report

  GET                     `/api/public/reports`                        Optional anonymized map
                                                                       data

  GET                     `/api/admin/reports`                         Admin report list and
                                                                       filters

  PATCH                   `/api/admin/reports/:id/review`              Review AI
                                                                       suggestion/report

  PATCH                   `/api/admin/reports/:id/status`              Update report status

  POST                    `/api/admin/reports/:id/assign`              Assign field worker

  GET                     `/api/admin/analytics/summary`               Dashboard summary

  GET                     `/api/weather/forecast`                      Weather context for
                                                                       coordinates

  GET                     `/api/field-worker/assignments`              List worker assignments

  PATCH                   `/api/field-worker/assignments/:id/status`   Update assigned work
  --------------------------------------------------------------------------------------------

All protected endpoints must enforce authentication and role
authorization. The backend must derive identity from the verified token,
not a client-supplied user ID.

## Security and Privacy

-   Hash passwords using bcrypt or an equivalent secure algorithm.
-   Keep secrets in server-side environment variables.
-   Validate and sanitize incoming data.
-   Restrict image MIME types and file sizes.
-   Apply rate limits to authentication and report submission.
-   Citizens may only access their own private reports.
-   Do not expose reporter identity, phone numbers, or private addresses
    on public maps.
-   Keep an audit trail of administrative actions and status changes.
-   Treat AI output as suggestions; require human review for operational
    decisions.
-   Show weather source and forecast timestamp.
-   Do not claim a forecast confirms flooding or that the system
    dispatches emergency services unless those integrations exist.

## Development Plan

### Backend --- 5 phases

1.  Project setup, configuration, database models, shared utilities.
2.  Authentication, JWT, and role-based access control.
3.  Citizen reports, image upload, GPS, and AI analysis.
4.  Weather integration, map data, admin management, and assignments.
5.  Field worker APIs, status tracking, analytics, testing, and
    documentation.

### Frontend --- 5 phases

1.  Next.js setup, design system, layouts, routing, shared components.
2.  Authentication and citizen portal/report form.
3.  AI results, report history, details, and status tracking.
4.  Admin dashboard, map, weather, report review, and assignments.
5.  Field worker dashboard, API integration, responsive checks, and
    testing.

After each phase, run relevant tests and verify existing features before
continuing.

## Testing Checklist

-   Authentication: valid/invalid login and token expiry.
-   Authorization: citizen cannot access admin routes; workers cannot
    access other workers' assignments.
-   Reporting: valid/invalid payloads, missing GPS, image validation,
    oversized file rejection.
-   AI: provider unavailable, malformed response, low-confidence result,
    quota errors.
-   Weather: invalid coordinates, timeout, missing data, stale cache.
-   Admin: review, assignment, status transitions, audit history.
-   Frontend: validation, loading/error states, responsive layout, API
    failure handling.

Use Postman or an equivalent API client for backend testing. Add
automated unit and integration tests where practical.

## Deployment Notes

Possible prototype hosting: - Frontend: Vercel - Backend: Render or
another Node.js host - Database: MongoDB Atlas - Images: Cloudinary -
Map: Leaflet with a compliant tile provider - Weather: Open-Meteo or
another suitable provider - AI: supported model/API with appropriate
quotas and data-use terms

Configure production environment variables securely, set the correct
CORS origin, enable HTTPS, and review free-tier limits before the demo.

## Future Enhancements

-   English and Urdu reporting.
-   Voice-to-text issue reporting.
-   More robust duplicate detection.
-   Verified field-worker accounts and evidence-based closure.
-   Email or approved messaging-provider notifications.
-   Historical rainfall analysis and validated local flood-risk models.
-   Official municipal/utility integrations, subject to permission and
    documented API access.
-   Aggregated area-level analytics.

## Project Positioning

**WaterWatch AI is more than a complaint form.** It combines
citizen-submitted evidence, AI-assisted triage, weather context, an
interactive map, and a human-reviewed operations workflow to make
water-related issues easier to report and coordinate.
