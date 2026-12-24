# WaterWatch AI API

Base URL: `http://localhost:5000/api`

All JSON responses use this envelope:

```ts
type Success<T> = {
  success: true;
  message: string;
  data: T;
  meta?: { page: number; limit: number; total: number; totalPages: number };
};

type Failure = {
  success: false;
  message: string;
  errors?: Array<{ path: string; message: string }> | string[];
};
```

Send authenticated requests with:

```http
Authorization: Bearer <jwt>
```

The backend derives `userId` and `role` from the token. Do not send role or reporter IDs to gain access.

CORS is limited to `CLIENT_URL` (comma-separated origins allowed). Default: `http://localhost:3000`.

---

## Auth

### `POST /api/auth/register`

Public. Creates a **citizen** account only.

```json
{
  "name": "Ayesha Khan",
  "email": "ayesha@example.com",
  "password": "Citizen@123",
  "phone": "03001234567"
}
```

`201` example:

```json
{
  "success": true,
  "message": "Account created",
  "data": {
    "user": {
      "id": "665f1c2a9b1d4e0012aa0001",
      "name": "Ayesha Khan",
      "email": "ayesha@example.com",
      "role": "CITIZEN",
      "phone": "03001234567",
      "isActive": true,
      "createdAt": "2026-12-24T12:00:00.000Z"
    },
    "token": "<jwt>"
  }
}
```

### `POST /api/auth/login`

```json
{ "email": "ayesha@example.com", "password": "Citizen@123" }
```

### `GET /api/auth/me`

Auth required. Returns the current user.

---

## Citizen reports

### `POST /api/reports`

Auth: `CITIZEN`  
Content types: `application/json` **or** `multipart/form-data`

JSON body:

```json
{
  "category": "WATERLOGGING",
  "description": "Rainwater is collecting outside the school entrance after overnight rain.",
  "latitude": 24.8607,
  "longitude": 67.0011,
  "landmark": "School gate",
  "citizenPriorityHint": "HIGH"
}
```

Multipart fields: same keys as strings, plus optional file field `image`.

Categories: `WATER_LEAKAGE` | `WATER_SHORTAGE` | `BLOCKED_DRAIN` | `WATERLOGGING` | `OTHER`

On success the report is stored, weather is snapshotted, and AI analysis is attached as a **suggestion**. Operational category/priority are not auto-finalized by AI.

### `GET /api/reports/mine`

Auth: `CITIZEN`  
Query: `status`, `page`, `limit`

### `GET /api/reports/:id`

Auth required.

- Citizen: own reports only
- Field worker: assigned reports only
- Admin: any report

Returns `report`, `analysis`, `weather`, `assignment`, and `statusHistory`.

### `POST /api/reports/:id/information`

Auth: `CITIZEN`  
JSON or multipart (`message`, optional `image`).

Used when an admin requests more information.

### `GET /api/reports/:id/analysis`

Auth required with the same access rules as report detail.

### `GET /api/reports/:id/weather`

Auth required. Returns the stored weather snapshot for that report.

---

## Map and public data

### `GET /api/public/reports`

Public. Anonymized markers only.

Query: `category`, `status`, `latitude`, `longitude`, `radiusMeters`, `page`, `limit`

Returned fields: `id`, `referenceCode`, `category`, `status`, `priority`, rounded `latitude`/`longitude`, optional `landmark`, optional `imageUrl`, `createdAt`.

Reporter identity, phone, description, admin notes, and exact private details are omitted.

### `GET /api/public/stats`

Public. Aggregated counts of public submissions. No personal data.

### `GET /api/public/weather?latitude=24.86&longitude=67.00`

Public. Same forecast payload as the authenticated weather endpoint. Rate limited. Forecasts are not flood confirmations.

### `GET /api/map/public`

Alias of the public map feed.

### `GET /api/map/nearby` and `GET /api/reports/nearby`

Auth required. Query: `latitude`, `longitude`, `radiusMeters`, `category`, `status`, `limit`

- Admin: full report records
- Field worker: assigned reports only
- Citizen: anonymized nearby markers; own reports keep exact coordinates

### `GET /api/admin/map`

Auth: `ADMIN`. Map markers with optional `status`, `category`, `priority` filters.

---

## Weather

### `GET /api/weather/forecast?latitude=24.86&longitude=67.00`

Auth required. A public alias is available at `GET /api/public/weather`.

```json
{
  "success": true,
  "message": "Weather forecast context",
  "data": {
    "provider": "open-meteo",
    "fetchedAt": "2026-12-24T12:00:00.000Z",
    "forecastTime": "2026-12-24T12:00:00.000Z",
    "latitude": 24.86,
    "longitude": 67.0,
    "precipitation": 1.2,
    "precipitationProbability": 70,
    "units": {
      "precipitation": "mm",
      "precipitationProbability": "%",
      "temperature": "°C",
      "humidity": "%"
    },
    "label": "Weather forecast context — not a confirmed flood prediction",
    "disclaimer": "Forecast values come from an external weather provider. They do not prove that a street will flood or that an incident is verified."
  }
}
```

---

## AI

### `GET /api/ai/reports/:id`

Auth required. Same payload as report analysis.

AI fields include `suggestedCategory`, `summary`, `suggestedPriority`, `confidence`, `reviewRequired`, `duplicateCandidates`, `fallbackUsed`, and `aiModel`.

Confidence is an uncalibrated helper score, not a verified probability.

### `POST /api/admin/reports/:id/reanalyze`

Auth: `ADMIN`. Regenerates suggestions. Does not change operational status by itself.

---

## Admin

All routes require `ADMIN`.

### `GET /api/admin/reports`

Query: `status`, `category`, `priority`, `assignedTo`, `search`, `from`, `to`, `page`, `limit`, `sort`, `order`

### `GET /api/admin/reports/:id`

Full report detail.

### `PATCH /api/admin/reports/:id/review`

```json
{
  "acceptAiSuggestion": true,
  "category": "WATERLOGGING",
  "priority": "HIGH",
  "adminNotes": "Confirm with field inspection",
  "requestInformation": false,
  "reason": "Reviewed AI suggestion and weather context"
}
```

If the report is `SUBMITTED`, review moves it to `UNDER_REVIEW`.

### `PATCH /api/admin/reports/:id/status`

```json
{
  "status": "RESOLVED",
  "reason": "Verified completion evidence"
}
```

Duplicate example:

```json
{
  "status": "DUPLICATE",
  "reason": "Same incident as WW-20261224-ABC123",
  "duplicateOf": "665f1c2a9b1d4e0012aa00aa"
}
```

Allowed transitions:

| From | To |
| --- | --- |
| SUBMITTED | UNDER_REVIEW, REJECTED, DUPLICATE |
| UNDER_REVIEW | ASSIGNED, REJECTED, DUPLICATE |
| ASSIGNED | IN_PROGRESS, REJECTED, DUPLICATE, UNDER_REVIEW |
| IN_PROGRESS | RESOLVED, REJECTED |

### `POST /api/admin/reports/:id/assign`

```json
{
  "workerId": "665f1c2a9b1d4e0012aa0003",
  "notes": "Inspect drain inlet",
  "reason": "Assigned to field worker"
}
```

### `GET /api/admin/analytics/summary`

Dashboard counts, category/status/priority breakdowns, 7-day series, waterlogging clusters, and recent reports.

### `GET /api/users` / `GET /api/users/field-workers` / `POST /api/users`

Auth: `ADMIN`. Create staff with `role` of `FIELD_WORKER` or `ADMIN`.

---

## Field worker

Prefix: `/api/field-worker/assignments`  
Auth: `FIELD_WORKER`

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | List own assignments |
| GET | `/:id` | Assignment + report detail |
| PATCH | `/:id/status` | `{ "status": "ACCEPTED" \| "IN_PROGRESS", "reason": "..." }` |
| POST | `/:id/notes` | `{ "note": "..." }` |
| POST | `/:id/evidence?kind=before\|after` | multipart `image` |
| POST | `/:id/complete` | `{ "completionReport": "..." }` plus at least one after image |

Workers cannot read another worker's assignment. Completion sets `awaitingAdminVerification` and leaves the report `IN_PROGRESS` until admin verification.

---

## Status values

`SUBMITTED`, `UNDER_REVIEW`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `REJECTED`, `DUPLICATE`

## Common errors

| Code | Meaning |
| --- | --- |
| 400 | Validation, illegal transition, bad upload |
| 401 | Missing/invalid/expired token |
| 403 | Authenticated but wrong role or ownership |
| 404 | Resource not found |
| 409 | Duplicate email |
| 429 | Rate limited |
| 502 | Upstream AI/weather/storage failure when the call is required |
| 503 | Image upload requested but Cloudinary is not configured |
