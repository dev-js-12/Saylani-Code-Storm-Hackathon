# WaterWatch AI

Smart Water & Rain Intelligence Platform for Karachi.

This repository contains the Next.js frontend in `frontend/` and the Express API in `backend/`.

## Local setup

```bash
cd backend
cp .env.example .env
# fill MONGO_URI, JWT_SECRET, and optional Cloudinary / AI keys
npm install
npm run seed
npm run dev
```

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Frontend: `http://localhost:3001`  
Backend: `http://localhost:5000/api`

Set backend CORS to include the frontend origin:

```env
CLIENT_URL=http://localhost:3000,http://localhost:3001
```

## Testing credentials

Run `npm run seed` in `backend/` before using these accounts.

### Core roles

| Role | Email | Password |
| --- | --- | --- |
| Citizen | `yosef.c@example.com` | `Citizen@123` |
| Admin | `tina.r@example.net` | `Admin@123` |
| Field worker | `walter.e@example.net` | `Worker@123` |

### NGO accounts

| Organization | Email | Password |
| --- | --- | --- |
| Karachi Water Relief Foundation | `nina.v@example.com` | `NgoDemo@123` |
| Clean Drain Community Network | `xena.w@example.org` | `NgoDemo@123` |
| Hope for Clean Water | `zoe.m@example.net` | `NgoDemo@123` |
| Urban Flood Response Group | `hannah.h@example.com` | `NgoDemo@123` |
| Community Water Support Initiative | `yuki.t@example.com` | `NgoDemo@123` |
| Green Neighbourhood Foundation | `grace.l@example.com` | `NgoDemo@123` |
| Safe Water Action Network | `james.b@example.com` | `NgoDemo@123` |
| Karachi Community Relief | `alice.j@example.com` | `NgoDemo@123` |
| Saylani Welfare International Trust (directory listing) | `beth.t@example.com` | `Directory@123` |

### Business accounts

| Business | Email | Password |
| --- | --- | --- |
| Harbor Light Logistics | `xavier.y@example.org` | `Business@123` |
| Crescent Mart Trading | `henry.w@example.net` | `Business@123` |
| Indus Office Systems | `fiona.g@example.com` | `Business@123` |
| Bluepeak Textiles | `w@example.com` | `Business@123` |
| Northstar Clinics | `iris.p@example.org` | `Business@123` |

### Tanker provider accounts

| Provider | Email | Password |
| --- | --- | --- |
| Lyari Flow Tankers | `zara.a@example.net` | `Tanker@123` |
| Korangi Aqua Movers | `i@example.net` | `Tanker@123` |
| Landhi Water Wheels | `k@example.com` | `Tanker@123` |
| Malir Rapid Tankers | `oscar.d@example.net` | `Tanker@123` |
| Gulshan Supply Fleet | `tom.h@example.org` | `Tanker@123` |
| Orangi Neighborhood Tankers | `p@example.com` | `Tanker@123` |

Public visitors should use **Login** or **Register as citizen**. Admin, NGO, business, tanker, and field-worker accounts sign in from the Login page.

## Deployment

Deploy `backend/` and `frontend/` as separate Vercel projects.

1. Deploy the backend first and copy its live URL.
2. Set `NEXT_PUBLIC_API_BASE_URL` on the frontend to `https://<backend-domain>/api`.
3. Deploy the frontend.
4. Add the frontend live URL to backend `CLIENT_URL`, then redeploy the backend if needed.

Never put MongoDB, JWT, Cloudinary, or AI secrets in frontend environment variables.
