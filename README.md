# MediSlot — Clinic Appointment Booking

Full-stack Set B practical project for ITUE301, built with React (Vite), Express, MongoDB, and Mongoose.

## Features

- Patient registration/login with bcrypt password hashing and 1-hour JWTs.
- Protected patient booking and appointment history; doctor-only availability/status tools.
- Appointment conflict checks, server-calculated fees, owner-only cancellations, and sequential visit statuses.
- Doctor-list cache (`node-cache`, 60-second TTL) and non-blocking appointment reminder events.
- Responsive interface with lazy-loaded Doctor Panel and client-side appointment filters.

## Project layout

```text
frontend/          React app
backend/           Express API, models, middleware, and seed script
.env.example       Backend environment-variable template
```

## Local setup

Requirements: Node.js 20+, npm, and a MongoDB database (local or MongoDB Atlas).

1. Copy `.env.example` to `backend/.env`; set `MONGO_URI` and a long random `JWT_SECRET`.
2. Install and start the backend:

   ```bash
   cd backend
   npm install
   npm run seed
   npm start
   ```

   The API listens on `http://localhost:5000`. `npm start` runs `node server.js`.
3. In another terminal, create `frontend/.env` with:

   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```

4. Install and start React:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. Open the Vite URL. Register a patient to book appointments. Seeded doctors are available in the booking form.

### Doctor account

Registration always creates a patient. To create a doctor login for testing, create a `User` in MongoDB with a bcrypt-hashed password and `role: "doctor"`, then create a corresponding `Doctor` document. Use a Node REPL from `backend/` to generate the hash:

```bash
node -e "require('bcryptjs').hash('Choose-A-Password', 12).then(console.log)"
```

Set the doctor user's `name` and `email`, the hashed value as `password`, and `role: "doctor"`. Doctor login credentials are managed in your own database; never commit them.

## API overview

Base path: `/api/v1`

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

Protected API calls require `Authorization: Bearer <token>`. Errors use `{ "success": false, "message": "..." }`. Registration ignores client-supplied roles, and password hashes are excluded from API responses.

### Richardson Maturity Model

The API reaches **Level 2**: it exposes resource-oriented URLs and uses HTTP methods and status codes to represent operations and outcomes.
It does not implement hypermedia controls (HATEOAS), so it does not reach Level 3.

### Data and booking rules

The required collections are `users`, `doctors`, and `appointments`. The seed script creates three doctors, including one unavailable doctor. Appointment dates are normalized to UTC midnight; video visits cost 80% of the doctor's fee, rounded to the nearest rupee. A clash check excludes cancelled appointments. The required compound appointment indexes are included.

The booking check provides the required 409 response for an already-booked slot. For deployments with concurrent writers on multiple application instances, use a transaction plus an atomic database-level slot reservation/uniqueness strategy; an in-process check by itself is not a distributed lock.

## Performance and practical evidence

`npm run build` in `frontend/` produces a dedicated `DoctorPanel` chunk because the route uses `React.lazy` and `Suspense`. Record the exact build output on the machine used for submission and add the requested before/after comparison here:

| Build | Main JS bundle |
|---|---:|
| Before lazy loading | 29.94 KB |
| After lazy loading | 28.69 KB |

These are the measured Vite entry-chunk sizes from this project; after lazy loading, Vite also emits a separate `DoctorPanel` chunk (2.96 KB). The shared vendor chunk is unchanged. Capture the build output on your machine for the report.

Capture a screenshot of the build output and a browser DevTools Network screenshot with Slow 3G enabled, showing the Doctor Panel chunk loading only on `/doctor`.

For cache measurements, call `GET /api/v1/doctors` three times after cache expiry/invalidation (MISS), then three times again (HIT). Record Postman response times:

| Request | Run 1 (ms) | Run 2 (ms) | Run 3 (ms) | Average (ms) |
|---|---:|---:|---:|---:|
| `X-Cache: MISS` | Record | Record | Record | Record |
| `X-Cache: HIT` | Record | Record | Record | Record |

Interpret the measured averages here after testing. Do not treat example or guessed timings as evidence.

The reminder listener simulates a two-second SMS task. Capture the server console showing the completed POST request log before `[REMINDER] done`. Also capture the requested appointment booking, 409 conflict, cache headers, and saved MongoDB document for the report.

### Scaling analysis

With three backend instances, each `node-cache` is local: one instance's invalidation does not clear another's copy, so use Redis or another shared cache with shared invalidation.
An in-process EventEmitter only reaches listeners on the instance that emitted it; use a durable shared queue/broker (for example, BullMQ/Redis or RabbitMQ) for cross-instance reminders and retries.
Two simultaneous bookings can both pass a read-then-write clash check on different instances; use an atomic unique slot reservation or transaction-backed reservation enforced by MongoDB.
Keep API instances stateless: shared persistence, cache, and queue state must live outside any one process.

## Deploy

### 1. MongoDB Atlas

1. Create an Atlas project and cluster.
2. Create a database user with a strong password. Add the deployment network access rule appropriate to your account; for a class demo, avoid leaving broad access enabled longer than needed.
3. Copy the cluster connection string. Replace its database username/password placeholders and include a database name, for example `medislot`.

### 2. Push this repository to GitHub

The practical requires a **public** repository named exactly `itue301-exam-24CS072-A`.

```bash
git add .
git commit -m "Build MediSlot appointment booking system"
git push -u origin main
```

Confirm `.env` files are not tracked and provide the repository URL and final commit SHA in the required Google Form. Never commit real environment values.

### 3. Deploy backend to Render

1. Create a Render **Web Service** from the GitHub repository.
2. Set **Root Directory** to `backend`, **Build Command** to `npm install`, and **Start Command** to `npm start`.
3. Add environment variables in Render:
   - `MONGO_URI`: Atlas connection string.
   - `JWT_SECRET`: a unique long random secret.
   - `PORT`: Render supplies this automatically; the server also supports the configured value.
   - `FRONTEND_URL`: the exact deployed Vercel origin, such as `https://your-app.vercel.app`.
4. Deploy and verify `https://<your-render-service>.onrender.com/api/v1/health`.
5. In the Render Shell (or locally against the production `MONGO_URI`), run `npm run seed` from the backend root once.

### 4. Deploy frontend to Vercel

1. Import the same GitHub repository as a Vercel project.
2. Set **Root Directory** to `frontend`; Framework Preset should be Vite, build command `npm run build`, output directory `dist`.
3. Add `VITE_API_URL=https://<your-render-service>.onrender.com/api/v1` as a Vercel environment variable.
4. Deploy. Set the Render `FRONTEND_URL` to the final Vercel origin and redeploy the backend if needed.
5. Test registration, login, doctor list, booking, cancellation, and role-protected routes on the deployed site.

## Report and final submission

Create `[RollNo]_SetB_Report.pdf` yourself with the screenshots listed in the exam instructions: appointments/cards and filters, successful booking, 409 conflict, lazy chunk build and Slow 3G network, cache MISS/HIT headers, reminder log ordering, and the saved MongoDB appointment. Submit the PDF, public GitHub URL, and final commit SHA through the faculty Google Form before the exam window closes.
