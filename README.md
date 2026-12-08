# SwiftParcel — Courier Booking & Tracking System (ITUE301 Set A)

A full-stack regional courier booking, tracking, and hub operations platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)** for the ITUE301 Advanced Web Development Frameworks Open-Book Practical Examination (CSPIT, CHARUSAT).

---

## Features

- **Customer Authentication**: Registration (role always forced to `customer`, passwords hashed with `bcrypt`) and JWT login (`1h` expiry) stored in `AuthContext`.
- **Live Charge Calculation**: `₹50 + ₹20 × weightKg` (`× 1.5` rounded to nearest rupee for `express`), derived during React render on the frontend and verified/recomputed authoritatively on the backend.
- **Parcel Booking & Tracking**: Book from operational regional hubs, view personal parcels with client-side status filtering, and cancel `booked` parcels in-place without full re-fetching.
- **Lazy-Loaded Agent Panel**: Code-split with `React.lazy` + `Suspense`, restricted to `role: 'agent'`, allowing hub operational toggling and strict sequential parcel status progression (`booked → in-transit → out-for-delivery → delivered`).
- **Performance & Async Processing**: `node-cache` (`stdTTL: 60`) caching for `GET /api/v1/hubs` with `X-Cache: MISS/HIT` headers and automatic invalidation on `PATCH /api/v1/hubs/:id`, plus non-blocking SMS simulation via Node.js `EventEmitter`.

---

## Tech Stack

- **Frontend**: React 19, Vite 6, React Router DOM 7, Context API, Fetch API, CSS
- **Backend**: Node.js, Express.js, Mongoose, `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events`, `dotenv`, `cors`
- **Database**: MongoDB (`Customer`, `Hub`, `Parcel` collections)

---

## Folder Structure

```text
.
├── .env.example
├── .gitignore
├── README.md
├── VIVA_PREPARATION.md
├── backend/
│   ├── .env.example
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── package.json
│   ├── seed.js
│   └── server.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/
        │   └── config.js
        ├── components/
        │   ├── NavBar.jsx
        │   ├── ParcelCard.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── AgentPanel.jsx
        │   ├── BookParcelPage.jsx
        │   ├── LoginPage.jsx
        │   └── MyParcelsPage.jsx
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

---

## MongoDB Setup & Seeding

1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/swiftparcel`) or configure a MongoDB Atlas connection string.
2. Copy `backend/.env.example` to `backend/.env` and set:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=your_secret_key
   ```
   *(Note: If port `5000` is occupied on your machine, set `PORT=5001` in `backend/.env` and `VITE_API_URL=http://localhost:5001` in `frontend/.env`. Never commit `.env`.)*
3. Seed initial hubs (4 hubs, including 1 non-operational hub) and demo accounts:
   ```bash
   cd backend
   npm run seed
   ```
   Seeded demo credentials:
   - **Customer**: `customer@swiftparcel.in` / `Customer@123`
   - **Agent**: `agent@swiftparcel.in` / `Agent@123`

---

## Running Backend & Frontend

### Backend
```bash
cd backend
npm install
npm start
# or: node server.js
```

### Frontend
1. Copy `frontend/.env.example` to `frontend/.env` and ensure `VITE_API_URL` matches your backend URL.
2. Start Vite dev server or build for production:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Production build:
   ```bash
   npm run build
   ```

---

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a customer (`bcrypt` hash, role forced to `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and return 1h JWT (`id`, `role`) |
| `GET` | `/api/v1/hubs` | Public | List hubs (`node-cache` 60s TTL, `X-Cache: MISS/HIT`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle `isOperational` and invalidate `hubs:all` cache |
| `POST` | `/api/v1/parcels` | Customer | Validate & book parcel, compute charge, emit `parcel-booked` |
| `GET` | `/api/v1/parcels/my` | Customer | Fetch logged-in customer's parcels (newest first, populated hub) |
| `GET` | `/api/v1/parcels` | Agent | List all parcels for agent operations queue |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner only | Cancel parcel if status is `booked` (403 if non-owner) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance status (`booked → in-transit → out-for-delivery → delivered`) |

---

## Richardson Maturity Model (Task 3)

This API achieves **Richardson Maturity Model Level 2** because it organizes distinct resources under clean URIs (`/api/v1/hubs`, `/api/v1/parcels`) and uses proper HTTP methods (`GET`, `POST`, `PATCH`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses return JSON resource payloads without HATEOAS hypermedia control links.

---

## Task 2: Lazy Loading Bundle-Size Comparison

Measured from `npm run build` (`vite build`) in `frontend/`:

| Build Configuration | Main JS Bundle (`index-*.js`) | Lazy Chunk (`AgentPanel-*.js`) |
| :--- | :--- | :--- |
| Before lazy loading (eager baseline) | `283.26 kB` (`gzip: 88.74 kB`) | None (bundled in main chunk) |
| After `React.lazy` + `Suspense` (initial UI) | `279.99 kB` (`gzip: 88.25 kB`) | `4.68 kB` (`gzip: 1.67 kB`) |
| After `React.lazy` + `Suspense` (with Leaflet + Lucide UI) | `467.85 kB` (`gzip: 144.83 kB`) | `7.25 kB` (`gzip: 2.43 kB`) |

---

## Task 5: Cache Response-Time Measurements (`GET /api/v1/hubs`)

Measured from the running Express `requestLogger` across 3 `MISS` (initial + post-`PATCH` invalidation) and 3 `HIT` requests against local MongoDB:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :--- | :--- |
| Run 1 | `60.65` | `6.89` |
| Run 2 | `62.19` | `5.91` |
| Run 3 | `16.31` | `4.21` |
| **Average** | **`46.38 ms`** | **`5.67 ms`** |

**Analysis:** Serving `GET /api/v1/hubs` from in-memory `node-cache` avoids MongoDB query round-trips and reduces average server processing time from `46.38 ms` to `5.67 ms` (over 8× faster). *(Re-run these 6 requests in Postman for your PDF report screenshots.)*

---

## Task 5: Scaling Analysis (3 Backend Instances Behind a Load Balancer)

When running 3 Express instances behind a load balancer, each process has its own isolated RAM, so `node-cache` becomes inconsistent across instances (an agent's `PATCH /hubs/:id` invalidates only the instance that handled that request, leaving stale data in the other two) and an in-process `EventEmitter` only fires listeners inside that single Node process. To scale horizontally, replace `node-cache` with a shared distributed cache like **Redis**, and replace the in-process `EventEmitter` with a shared message broker like **RabbitMQ** (or Redis Streams/Pub-Sub). Keeping Express API instances **stateless** (relying on JWTs and externalizing cache and async queues) allows any load-balanced instance to handle any request interchangeably.

---

## Report & GitHub Submission Checklist

- Repo name: `itue301-exam-[roll-number]-[batch]` (public), containing `/frontend`, `/backend`, `README.md`, and `.env.example` (do **not** commit `.env`).
- PDF Report: `[RollNo]_SetA_Report.pdf` with screenshots for:
  1. `MyParcelsPage` showing `ParcelCard`s, colour-coded status badges, and status filter
  2. Postman `POST /api/v1/parcels` returning `201`
  3. Postman showing a `400` or `409` database/validation error response
  4. `npm run build` output showing separate `AgentPanel` chunk + Chrome DevTools Network tab (`Slow 3G`) loading it only when `/agent` opens
  5. Postman headers showing `X-Cache: MISS` then `X-Cache: HIT`
  6. Terminal console log showing `[POST] /api/v1/parcels [201]` logged before `[NOTIFY] done`
  7. MongoDB Compass/Atlas showing a saved `Parcel` document

```bash
git init
git add .
git commit -m "Complete SwiftParcel ITUE301 Set A practical implementation"
git branch -M main
git remote add origin https://github.com/<your-username>/itue301-exam-<roll-number>-<batch>.git
git push -u origin main
git rev-parse HEAD
```
