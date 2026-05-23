# Angular Access Portal

Single page application built with Angular 20 and a TypeScript/Express dummy API. It demonstrates role based login, async API loading with configurable delay, user details, records in table format, and Admin-only user management.

## Demo Accounts

| Role | User ID | Password |
| --- | --- | --- |
| General User | `user` | `user123` |
| Admin | `admin` | `admin123` |

## Run

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:4300`.

The Angular dev server proxies `/api` to the Node API at `http://127.0.0.1:3000`.

## API

- `POST /api/auth/login`
- `GET /api/me`
- `GET /api/records?delayMs=1200`
- `GET /api/users?delayMs=1200` Admin only
- `POST /api/users` Admin only
- `PATCH /api/users/:id` Admin only
- `DELETE /api/users/:id?delayMs=1200` Admin only

Local storage is in `server/data/db.json`, created automatically on first API run.
