# MediSlot

Local clinic appointment booking app for the ITUE301 Set B practical. Built with React (Vite), Express, MongoDB, and Mongoose.

## Run locally

Requirements: Node.js 20+, npm, and Docker.

1. Start MongoDB locally:

   ```bash
   docker run -d --name medislot-mongo -p 27017:27017 -v medislot-data:/data/db mongo:7
   ```

   If the container already exists, use `docker start medislot-mongo`.
2. In `backend/.env`, set:

   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your-long-random-secret
   PORT=5000
   ```

   Keep the real `.env` local; `.gitignore` excludes it. `.env.example` is a safe template.
3. Start the API and seed the sample doctors:

   ```bash
   cd backend
   npm install
   npm run seed
   npm start
   ```

   API health check: `http://localhost:5000/api/v1/health`.
4. In a second terminal, start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Open the Vite URL shown in the terminal. During development, Vite proxies `/api` requests to the backend on port `5000`, so no frontend `.env` file is needed. For a separately hosted frontend/API, set `VITE_API_URL` to the API base URL (for example, `https://api.example.com/api/v1`) before building.

Stop MongoDB with `docker stop medislot-mongo`. The named volume preserves its data.

## Features

- Patient registration and login with bcrypt password hashing and 1-hour JWTs.
- Protected booking/history routes and a lazy-loaded doctor-only panel.
- Admin console for user roles, doctor records, and appointment management.
- Appointment cards, status/visit filters, cancellation, and sequential doctor status updates.
- Server-calculated appointment fees, duplicate-slot conflict checks, and schema validation.
- `node-cache` doctor-list caching (60-second TTL) and non-blocking appointment reminders.

Registration always creates a patient. To test doctor login, add a User with `role: "doctor"` and a matching Doctor record in MongoDB. Generate a password hash from `backend/`:

```bash
node -e "require('bcryptjs').hash('Choose-A-Password', 12).then(console.log)"
```

Admin login uses the same `/` login page and redirects to `/admin`. Create an administrator User document in the `users` collection with a bcrypt-hashed password and `role: "admin"`; no default credentials are included. Admins can then create accounts for any role from the Users section.

## API

Base path: `/api/v1`. Protected calls use `Authorization: Bearer <token>`.

| Method | Path | Access |
|---|---|---|
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| GET | `/doctors` | Public |
| PATCH | `/doctors/:id` | Doctor |
| POST | `/appointments` | Patient |
| GET | `/appointments/my` | Patient |
| PATCH | `/appointments/:id/cancel` | Authenticated owner |
| PATCH | `/appointments/:id/status` | Doctor |

Admin-only endpoints are grouped under `/api/v1/admin`: `GET /overview`, `GET/POST /users`, `PATCH /users/:id` and `/users/:id/role`, `DELETE /users/:id`, `GET/POST /doctors`, `PATCH/DELETE /doctors/:id`, `GET /appointments`, and `PATCH /appointments/:id/status` or `/cancel`. Admin authorization is checked against the current database role. User and doctor records with appointment history cannot be deleted, and the final administrator cannot demote or delete their own access.

The API reaches Richardson Maturity Model **Level 2**: resource-oriented URLs use HTTP methods and status codes. It does not expose hypermedia controls (HATEOAS), so it does not reach Level 3.

Collections are `users`, `doctors`, and `appointments`. The seed script creates three doctors, including one unavailable doctor. Video visits cost 80% of the doctor's fee, rounded to the nearest rupee. Appointment dates are normalized to UTC midnight; cancelled appointments do not block a slot. Required appointment compound indexes are defined.

## Performance and practical evidence

The Task 2 before/after measurements were recorded before the additional admin console was added:

| Build | Main JS bundle |
|---|---:|
| Before lazy loading | 29.94 KB |
| After lazy loading | 28.67 KB |

The current build also lazy-loads the admin console. Its latest output has a 29.84 KB main JS bundle, a 2.65 KB `DoctorPanel` chunk, and a 12.78 KB `AdminPanel` chunk. Capture build output and a DevTools Network screenshot with Slow 3G showing the `DoctorPanel` chunk loading only on `/doctor`.

The following timings were measured with direct HTTP requests to the configured MongoDB-backed API; repeat them in Postman for the required screenshot evidence:

| Request | Run 1 (ms) | Run 2 (ms) | Run 3 (ms) | Average (ms) |
|---|---:|---:|---:|---:|
| `X-Cache: MISS` | 73.60 | 44.72 | 14.62 | 44.31 |
| `X-Cache: HIT` | 3.08 | 4.73 | 2.48 | 3.43 |

The cache hits averaged about 92% faster than the misses in this run because they avoided the MongoDB query.

The reminder takes two seconds in the background. Capture console output showing the POST response log before `[REMINDER] done`.

### Scaling analysis

With three backend instances, each `node-cache` is local, so invalidating one does not refresh the others; use a shared cache such as Redis.
An in-process EventEmitter only reaches listeners on its own instance; use a shared durable queue/broker for cross-instance reminders and retries.
Two simultaneous bookings can both pass a read-then-write clash check; enforce slot reservation atomically in MongoDB, with a transaction or uniqueness strategy.
Keep API instances stateless by storing shared persistence, cache, and queue state outside each process.

## Practical submission

Capture screenshots of appointments/cards and filters, a successful booking, the 409 conflict, lazy-chunk build and Slow 3G network, cache MISS/HIT headers, reminder log ordering, and the saved MongoDB appointment. Submit `[RollNo]_SetB_Report.pdf`, the public GitHub URL, and final commit SHA through the faculty Google Form.
