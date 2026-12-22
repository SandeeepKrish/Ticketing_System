# Unitread Internal Ticketing System (MERN)

Role-based helpdesk: employees raise tickets, the administrator manages users, departments, assignment and status.
Stack: React + Vite + Tailwind (frontend), Node + Express + Mongoose + JWT (backend), MongoDB Atlas.

## 1. Backend setup

```bash
cd backend
npm install
```

Open `backend/.env` and replace `<NEW_PASSWORD>` in `MONGODB_URI` with your MongoDB Atlas database-user password.
A random `JWT_SECRET` has already been generated for you. In Atlas, make sure your IP is allowed under **Network Access**.

Seed the 8 departments and the initial admin account (password is stored hashed):

```bash
npm run seed
npm run dev        # API on http://localhost:5000
```

Admin login: username `Admin`, password taken from `ADMIN_PASSWORD` in `backend/.env`.
**Change it right after first login** (Settings → Change administrator password). If you ever lock yourself out, set `ADMIN_PASSWORD` in `.env` and run `npm run seed:reset-admin`.

## 2. Frontend setup

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173  (Vite proxies /api to the backend)
```

## 3. Using it

1. Sign in as Admin → **Users Management** → add employees (username + initial password, department).
2. Employees sign in, click **Create ticket** (modal), pick a department and priority, optionally attach files (max 5 files, 2 MB each).
3. Admin sees it instantly in All Tickets / Open Tickets and in the department's view (Department Management → "view tickets"), then changes status, adds remarks, assigns an employee.
4. Every status change, assignment and edit is written to ticket history. Comments and in-app notifications (bell icon) work for both sides.

## 4. Production

```bash
cd frontend && npm run build
cd ../backend && NODE_ENV=production npm start   # serves the built React app too
```
Set `CLIENT_URL` in `.env` to your real site URL if the frontend is hosted separately, and set `VITE_API_URL` at build time.

## 5. Branding and contact details

* Logo: `frontend/src/assets/logo.png` (also used as favicon). No Aliter branding is used anywhere.
* Contact page placeholders (email, phone, address, map link): `frontend/src/utils/company.js`.

## 6. Security notes

* Passwords hashed with bcrypt (cost 12). JWT checked on every request, and the user is re-loaded from MongoDB each time, so deactivating a user cuts access immediately.
* Role checks (`adminOnly`) and ownership checks (creator / assignee / admin) are enforced in the API, not just hidden in the UI. Users cannot widen `my-tickets` through query params.
* Attachments are stored with random names and are served only through an authorised endpoint (not a public folder).
* Login is rate-limited; inputs are validated with express-validator; Helmet and CORS are enabled.
* `.env` is git-ignored. Never put the MongoDB URI in the frontend.
* The database password you shared earlier in the brief should be treated as exposed: rotate it in Atlas and use the new one only in `backend/.env`.

## 7. API summary

| Module | Endpoints |
|---|---|
| Auth | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password` |
| Users (admin) | `GET/POST /api/users`, `GET/PUT/DELETE /api/users/:id` (`DELETE` deactivates; `?permanent=true` deletes users with no tickets) |
| Departments | `GET /api/departments` (all users), `POST`, `PUT /:id`, `DELETE /:id` (admin; delete = deactivate) |
| Tickets | `POST /api/tickets`, `GET /api/tickets/my-tickets`, `GET /api/tickets` (admin, filterable), `GET/PUT /api/tickets/:id`, `PATCH /:id/status`, `PATCH /:id/assign`, `POST /:id/comments`, `GET /:id/attachments/:filename`, `GET /stats/summary`, `GET /stats/my` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/read-all`, `PATCH /api/notifications/:id/read` |

Collections: Users, Departments, Tickets, TicketHistory, Comments, Notifications (plus a small Counter collection for ticket IDs like `TKT-000001`).
