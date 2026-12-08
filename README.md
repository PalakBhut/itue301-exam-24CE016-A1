# MediSlot — Clinic Appointment Booking System (SET B)

**Course:** ITUE301 — Advanced Web Development Frameworks (AWDF) Practical Examination  
**Roll Number:** `24CE016` | **Batch:** `A1`  
**Repository:** https://github.com/PalakBhut/-itue301-exam-24CE016-A1.git

---

## 1. Project Title and Overview

**MediSlot Clinic Appointment Booking System** is a full-stack clinic management web application built with React (Vite), Node.js, Express.js, and MongoDB (Mongoose). It enables patients to register, sign in, browse available doctors with real-time fee calculation (in-person vs. 20%-discounted video visits), book conflict-free time slots, filter/manage their appointments, and cancel booked visits. It also provides a lazy-loaded, role-restricted Doctor Panel for toggling doctor availability (with automatic cache invalidation) and advancing appointment statuses through a strict clinical workflow.

---

## 2. Features

- **Role-Based Authentication & Authorization:** Public patient registration (forcing `role: 'patient'` server-side), `bcrypt` password hashing, and 1-hour `jsonwebtoken` (JWT) Bearer tokens with `authGuard` and `authorize(...roles)` middleware.
- **React Router & Lazy Loading:** Routes `/`, `/book`, `/my-appointments`, and `/doctor` with `ProtectedRoute` guards and `React.lazy` + `Suspense` code-splitting for `DoctorPanel`.
- **Appointment Booking & Conflict Prevention:** Server-side validation (`validateAppointment`), midnight-UTC date normalization, server-derived fees (`consultationFee` for `in-person`, `Math.round(consultationFee * 0.8)` for `video`), unique `MS...` appointment numbers, and HTTP `409` protection against double-booking non-cancelled slots.
- **Appointment Lifecycle & Filtering:** Client-side combined filtering by status (`All`, `booked`, `checked-in`, `in-consultation`, `completed`, `cancelled`) and visit type (`All`, `in-person`, `video`), in-place cancellation state updates without full refetch, and strict forward-only transitions (`booked -> checked-in -> in-consultation -> completed`).
- **In-Memory Caching (`node-cache`):** 60-second TTL caching on `GET /api/v1/doctors` under key `doctors:all` with `X-Cache: MISS` / `HIT` headers and automatic invalidation on `PATCH /api/v1/doctors/:id`.
- **Event-Driven Background Reminders (`EventEmitter`):** Non-blocking `appointment-booked` event handled by `reminderListener` simulating a 2-second SMS reminder after HTTP `201` has already been sent.

---

## 3. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, React Router v6, Context API, `React.lazy` & `Suspense` |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Auth & Security | `bcrypt`, `jsonwebtoken` |
| Caching | `node-cache` (TTL: 60s) |
| Background Events | Custom Node.js `EventEmitter` |

---

## 4. Folder Structure

```text
Practical Exam/
├── backend/
│   ├── cache/
│   │   └── doctorCache.js
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   └── doctorController.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── seed/
│   │   └── seed.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
├── 24CE016_SetB_Report.pdf
└── README.md
```

---

## 5. Prerequisites

- **Node.js** v18+ (tested on Node `v24.13.0` and npm `11.6.2`)
- **MongoDB** Community Server running locally on port `27017` (or MongoDB Atlas URI)
- **Git** and **MongoDB Compass** (for database inspection)

---

## 6. MongoDB Setup

1. Ensure the local MongoDB service is running on `mongodb://127.0.0.1:27017`.
2. Verify connectivity using `mongosh`:
   ```powershell
   mongosh --eval "db.runCommand({ ping: 1 })" "mongodb://127.0.0.1:27017/medislot"
   ```
3. The application uses Mongoose with exact collection names: `User`, `Doctor`, and `Appointment`.
4. `Appointment` defines two indexes:
   - `{ doctorId: 1, date: 1, timeSlot: 1 }` (unique partial index for non-cancelled statuses so cancelled slots can be rebooked)
   - `{ patientId: 1, date: -1 }`

---

## 7. Environment Configuration

Copy the `.env.example` files into `.env` files (never commit real `.env` files).

**Backend (`backend/.env`):**
```env
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=replace_with_a_long_random_secret
PORT=5000
SEED_DOCTOR_EMAIL=doctor@medislot.com
SEED_DOCTOR_PASSWORD=replace_with_secure_doctor_password
```

**Frontend (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:5000/api/v1
```

---

## 8. Frontend Installation and Start Commands

Run from `D:\sem-5\AWF\Practical Exam\frontend`:

```powershell
cd "D:\sem-5\AWF\Practical Exam\frontend"
npm install
npm run dev
```

For a production build (used to verify lazy-loaded chunk splitting):

```powershell
npm run build
```

---

## 9. Backend Installation and Start Commands

Run from `D:\sem-5\AWF\Practical Exam\backend`:

```powershell
cd "D:\sem-5\AWF\Practical Exam\backend"
npm install
npm run seed
npm start
```

---

## 10. Doctor Seed / Login Setup

Public registration (`POST /api/v1/auth/register`) always assigns `role: 'patient'` and ignores any role supplied by the client. A doctor account is provisioned exclusively via the idempotent seed script (`backend/seed/seed.js`) or direct administrative database setup:

1. Set `SEED_DOCTOR_EMAIL` and a strong `SEED_DOCTOR_PASSWORD` in `backend/.env` (never commit `backend/.env` to Git).
2. Run `npm run seed` inside `backend/`.
3. The script uses `updateOne(..., { $setOnInsert: ... }, { upsert: true })` so running it multiple times is safe and never duplicates doctors or overwrites existing records.
4. It seeds 4 doctors (including `Dr. Vikram Mehta` with `isAvailable: false`) and hashes the doctor password with `bcrypt` (`saltRounds = 10`) before storing `role: 'doctor'`.

---

## 11. API Endpoint Documentation

Base URL: `http://localhost:5000/api/v1`

| Method | Endpoint | Access | Description & Responses |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Registers a patient (`role` forced to `'patient'`), hashes password with `bcrypt`, returns `201` with JWT (`1h`) and sanitized user. `400` on validation error, `409` on duplicate email. |
| `POST` | `/auth/login` | Public | Verifies credentials and returns `200` with JWT (`{ id, role }`, `1h` expiry) and user profile. `401` on invalid credentials. |
| `GET` | `/doctors` | Public | Returns all doctors sorted by name. Sets `X-Cache: MISS` on MongoDB query and `X-Cache: HIT` when served from `node-cache` (`TTL = 60s`). |
| `PATCH` | `/doctors/:id` | Doctor only | Toggles `isAvailable` (or sets boolean if provided), invalidates `doctors:all` cache, returns `200`. `401` if unauthenticated, `403` if not doctor, `404` if missing. |
| `POST` | `/appointments` | Patient only | Validates `doctorId`, future/today `date`, `timeSlot`, `visitType` via `validateAppointment`. Checks availability (`400`), slot conflict (`409`), computes fee server-side, generates `MS...` `appointmentNo`, emits `appointment-booked`, returns `201`. |
| `GET` | `/appointments/my` | Patient only | Returns logged-in patient's appointments sorted newest `date` first with `doctorId` populated (`name`, `specialization`). |
| `PATCH` | `/appointments/:id/cancel` | Authenticated owner only | Returns `403` if caller is not the appointment's `patientId`, `400` if status is not `booked`, or updates status to `cancelled` and returns `200`. |
| `PATCH` | `/appointments/:id/status` | Doctor only | Advances status strictly along `booked -> checked-in -> in-consultation -> completed`. Rejects skipped/backward transitions with `400`. |

Error responses follow `{ "success": false, "message": "..." }` with no stack traces or raw database error objects.

---

## 12. Richardson Maturity Model Level and Justification

**Level 2 (Resources + HTTP Verbs & Status Codes):** MediSlot exposes distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments/my`, `/api/v1/appointments/:id/cancel`) and pairs them with semantic HTTP methods (`GET`, `POST`, `PATCH`) and accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not include hypermedia navigation links (`HATEOAS`) in JSON payloads, so it aligns with Level 2 rather than Level 3.

---

## 13. Bundle-Size Before / After Lazy Loading

Measured directly from `npm run build` in `frontend/` using Vite `v6.4.6`:

| Build Mode | Main JS Bundle | Main JS (Gzip) | Lazy `DoctorPanel` Chunk | Notes |
| --- | --- | --- | --- | --- |
| Before `React.lazy` (static import baseline) | `183.32 kB` (`index-68ybietb.js`) | `58.61 kB` | None (bundled in main) | Single JS chunk loaded for all users |
| After `React.lazy` + `Suspense` | `180.48 kB` (`index-Dq42UNOc.js`) | `58.42 kB` | `4.22 kB` (`DoctorPanel-Cvd2WIue.js`, gzip `1.57 kB`) | `DoctorPanel` chunk downloads only when `/doctor` is opened |

### Instructions for Capturing Build Output & Slow 3G Network Evidence
1. Run `cd frontend; npm run build` and capture a screenshot of the terminal output showing `dist/assets/DoctorPanel-*.js`.
2. Start the backend (`cd backend; npm start`) and preview/dev frontend (`cd frontend; npm run preview` or `npm run dev`).
3. Open Chrome DevTools **Network** tab (without opening the Elements panel), set throttling to **Slow 3G**, and check **Disable cache**.
4. Log in as a patient on `/` and navigate to `/my-appointments` — verify `DoctorPanel` JS chunk is **not** downloaded.
5. Log in as `doctor@medislot.com` and navigate to `/doctor` — verify the `"Loading doctor tools…"` Suspense fallback briefly appears and `DoctorPanel-*.js` downloads on demand.

---

## 14. Cache `MISS` / `HIT` Response-Time Measurements

Measured against `GET /api/v1/doctors` with `node-cache` (`TTL = 60s`), invalidating between cycles via `PATCH /api/v1/doctors/:id`:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| Run 1 | `79.61` | `13.27` |
| Run 2 | `12.76` | `7.70` |
| Run 3 | `12.18` | `5.97` |
| **Average** | **`34.85 ms`** | **`8.98 ms`** |

---

## 15. Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Across 3 backend instances behind a load balancer, in-memory `node-cache` becomes inconsistent because a `PATCH /api/v1/doctors/:id` invalidation only clears the cache on the instance that handled the write, leaving the other two serving stale availability for up to 60s. Similarly, an in-process `EventEmitter` keeps `appointment-booked` events trapped inside the originating instance with no durability or retry if the process restarts, and application-level slot-clash checks suffer from race conditions when concurrent requests hit different instances. To scale horizontally with stateless backend services using JWTs, replace `node-cache` with a shared **Redis** cache (centralized invalidation), replace the local `EventEmitter` with a durable **message broker** (such as RabbitMQ, Kafka, or Redis/BullMQ queues) consumed by worker services, and enforce **atomic database-level uniqueness** via a MongoDB unique partial compound index on `{ doctorId: 1, date: 1, timeSlot: 1 }` (or transactions/locks) so concurrent double-bookings fail deterministically with duplicate-key `409` regardless of which instance handles the request.

---

## 16. Testing Instructions

1. **Seed Database:** `cd backend; npm run seed` (run twice to verify idempotency).
2. **Start Backend & Frontend:** Run `npm start` in `backend/` and `npm run dev` in `frontend/`.
3. **Patient Flow:** Register at `/`, book an `in-person` and a `video` appointment at `/book` (verify 20% fee reduction), attempt to double-book the exact same doctor/date/slot (`409 Conflict`), filter by status and visit type on `/my-appointments`, and cancel a `booked` appointment.
4. **Doctor Flow:** Log in with the seeded doctor credentials (`doctor@medislot.com`), verify redirect to `/doctor`, toggle doctor availability (verifying next `GET /api/v1/doctors` returns `X-Cache: MISS` followed by `HIT`), and test status progression (`booked -> checked-in -> in-consultation -> completed`) while rejecting skipped/backward transitions (`400`).

---

## 17. Screenshots & Evidence Checklist (`24CE016_SetB_Report.pdf`)

1. `MyAppointmentsPage` showing appointment cards, colour-coded status badges, `VIDEO` badge, and both filter dropdowns.
2. `POST /api/v1/appointments` returning HTTP `201` with generated `appointmentNo`.
3. Double-booked `POST /api/v1/appointments` returning HTTP `409`.
4. `npm run build` terminal output showing separate `DoctorPanel-*.js` chunk.
5. Chrome DevTools **Network** tab under **Slow 3G** showing `DoctorPanel` chunk loads only when `/doctor` is opened (without opening Elements panel).
6. `GET /api/v1/doctors` response headers showing `X-Cache: MISS` then `X-Cache: HIT`.
7. Backend console output showing `[POST] [/api/v1/appointments] [201]` logged before `[REMINDER] done`.
8. MongoDB Compass showing a saved document in `medislot.Appointment`.
