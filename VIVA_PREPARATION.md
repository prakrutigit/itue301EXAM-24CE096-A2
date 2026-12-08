# SwiftParcel — Viva Preparation Guide (ITUE301 Set A)

## 1. Project Folder & File Guide

- **`frontend/src/context/AuthContext.jsx`**: Stores `{ customer, token, role }` in React Context and `localStorage`, and exposes `login()` and `logout()` so any page can access auth state without prop drilling.
- **`frontend/src/components/ProtectedRoute.jsx`**: Checks `token` from `AuthContext`; redirects unauthenticated users to `/`, and redirects non-`agent` users trying to open `/agent` to `/my-parcels`.
- **`frontend/src/components/NavBar.jsx`**: Uses React Router `<Link>` for client-side navigation without full browser reloads.
- **`frontend/src/components/ParcelCard.jsx`**: Pure presentational component taking `trackingId`, `destinationCity`, `weightKg`, `serviceType`, `status`, `charge`, and `onCancel`. Maps `status` to badge colors, shows `EXPRESS` only for express parcels, and renders `Cancel` only when `status === 'booked'`.
- **`frontend/src/pages/LoginPage.jsx`**: Handles login and customer registration against `/api/v1/auth/login` and `/api/v1/auth/register`.
- **`frontend/src/pages/BookParcelPage.jsx`**: Controlled booking form using `useState`. Computes `estimatedCharge` during render (`₹50 + ₹20 × weightKg`, `× 1.5` for express) instead of storing derived state.
- **`frontend/src/pages/MyParcelsPage.jsx`**: Fetches `/api/v1/parcels/my` inside `useEffect`, handles `401` by calling `logout()`, filters parcels client-side with `.filter()`, and updates a cancelled parcel in state directly from the `PATCH` response.
- **`frontend/src/pages/AgentPanel.jsx`**: Lazy-loaded via `React.lazy` + `Suspense` in `App.jsx`. Lets agents toggle hub operational status and move parcels forward along the status flow.
- **`backend/server.js`**: Registers middleware in strict order (`requestLogger` → `cors` → `express.json()` → routes → `notFound` → `errorHandler`), loads `notificationListener` once, connects to MongoDB, and starts Express.
- **`backend/models/`**: Mongoose schemas (`Customer`, `Hub`, `Parcel`) with `{ timestamps: true }`, validation rules, references (`ObjectId` `ref`), and a compound index `{ customerId: 1, createdAt: -1 }` on `Parcel`.
- **`backend/middleware/`**: `requestLogger`, `authGuard`, `authorize`, `validateParcel`, `notFound`, and `errorHandler`.
- **`backend/events/parcelEvents.js` & `backend/listeners/notificationListener.js`**: Custom `EventEmitter` instance and async listener simulating a 2-second SMS notification without blocking the HTTP `201` response.

---

## 2. Core Concepts Explained Using SwiftParcel

- **`useState`, `useEffect`, `useContext`**:
  - `useState` holds form inputs in `BookParcelPage` and `[parcels, loading, error]` in `MyParcelsPage`.
  - `useEffect` triggers the `GET /api/v1/parcels/my` fetch when `MyParcelsPage` mounts.
  - `useContext` (`useAuth()`) reads `token` and `role` in `ProtectedRoute`, `NavBar`, and pages.
- **Derived State vs `useState`**: In `BookParcelPage.jsx`, `estimatedCharge` is calculated directly from `weightKg` and `serviceType` during render (`const estimatedCharge = ...`). Storing it in `useState` would risk out-of-sync UI and extra re-renders.
- **JWT + `bcrypt`**: Passwords are salted and hashed with `bcrypt.hash(password, 10)` during registration and never returned (`select: false` on `Customer.password`). On login, `bcrypt.compare` verifies the password and `jwt.sign({ id, role }, JWT_SECRET, { expiresIn: '1h' })` issues the token.
- **Express Middleware Order**: `requestLogger` runs first and uses `res.on('finish')` so it logs the final status code and duration after routes finish. `notFound` catches unmatched paths, and `errorHandler(err, req, res, next)` sits last to format Mongoose `ValidationError` (400), `11000` (409), and `CastError` (400).
- **`node-cache` + Invalidation**: `GET /api/v1/hubs` checks `cache.get('hubs:all')`. On a miss it queries MongoDB, caches for `60s`, and returns `X-Cache: MISS`. Subsequent requests get `X-Cache: HIT`. When an agent calls `PATCH /api/v1/hubs/:id`, `cache.del('hubs:all')` clears stale data.
- **Lazy Loading**: `const AgentPanel = lazy(() => import('./pages/AgentPanel'))` splits `AgentPanel` into its own chunk (`AgentPanel-*.js`) so customers never download agent code unless `/agent` is opened.

---

## 3. Top 25 Viva Questions & Answers

1. **Why is `ParcelCard` kept presentational without `fetch` calls?**
   So it stays reusable and easy to test; `MyParcelsPage` owns state and passes `onCancel(trackingId)` as a callback prop.
2. **Why is `estimatedCharge` computed during render instead of `useState`?**
   Because it is derived from `weightKg` and `serviceType`; computing it inline guarantees it can never go out of sync.
3. **Why do we compute `charge` again on the backend?**
   Clients can tamper with request payloads (`charge: 1`). The backend always enforces `₹50 + ₹20 × weightKg` (`× 1.5` for express).
4. **How does `ProtectedRoute` protect `/agent` from customers?**
   It checks `token` (redirects to `/` if missing) and `requiredRole="agent"` (redirects to `/my-parcels` if `role !== 'agent'`).
5. **What happens when `GET /api/v1/parcels/my` returns `401`?**
   `MyParcelsPage` calls `logout()` from `AuthContext` (clearing state and `localStorage`) and navigates to `/`.
6. **Why does the status filter in `MyParcelsPage` not make a new API request?**
   All of the customer's parcels are already in `parcels` state, so `.filter()` runs instantaneously in memory.
7. **When `Cancel` is clicked, how does the UI update without re-fetching all parcels?**
   `parcels.map(...)` replaces only the matching parcel object using the updated parcel returned by `PATCH /api/v1/parcels/:id/cancel`.
8. **Why do we use `React.lazy` and `Suspense` for `AgentPanel`?**
   To split `AgentPanel` into a separate bundle chunk (`4.68 kB`) that downloads only when an agent visits `/agent`, shrinking the initial bundle.
9. **What does `authGuard` do vs `authorize(...roles)`?**
   `authGuard` verifies the JWT and sets `req.user = { id, role }` (returns `401` on failure). `authorize` checks `req.user.role` (returns `403` on mismatch).
10. **Why must `POST /api/v1/auth/register` ignore `req.body.role`?**
    To prevent privilege escalation; any user registering publicly is always forced to `role: 'customer'`.
11. **Why does `requestLogger` listen to `res.on('finish')`?**
    Because the HTTP status code and total response time are only known after the route handler finishes sending the response.
12. **Why is `validateParcel` middleware placed before the controller?**
    It rejects invalid `destinationCity`, `weightKg`, or `serviceType` with HTTP `400` before making any database calls.
13. **What is the purpose of `select: false` on `Customer.password`?**
    It prevents Mongoose queries from accidentally returning the password hash unless `.select('+password')` is explicitly requested in `login`.
14. **Why is there a compound index `{ customerId: 1, createdAt: -1 }` on `Parcel`?**
    `GET /api/v1/parcels/my` filters by `customerId` and sorts newest first (`createdAt: -1`), so this index speeds up that exact query.
15. **What does `.populate('originHubId', 'name city')` do?**
    It replaces the `originHubId` ObjectId with the referenced `Hub` document's `name` and `city` fields.
16. **How are status transitions enforced on `PATCH /api/v1/parcels/:id/status`?**
    Using `FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered']` and requiring `nextIndex === currentIndex + 1`.
17. **What Mongoose errors does `errorHandler.js` map?**
    `ValidationError` → `400`, duplicate key `11000` → `409`, and `CastError` (invalid ObjectId) → `400`, with no stack traces exposed.
18. **How does `node-cache` work on `GET /api/v1/hubs`?**
    It checks key `'hubs:all'`. On hit, it returns cached data with `X-Cache: HIT`; on miss, it queries MongoDB, caches for 60s, and sets `X-Cache: MISS`.
19. **Why must `PATCH /api/v1/hubs/:id` call `cache.del('hubs:all')`?**
    To invalidate stale hub availability so the next `GET /api/v1/hubs` fetches fresh data from MongoDB.
20. **Why is `parcelEvents.emit('parcel-booked', ...)` non-blocking?**
    `bookParcel` emits the event and immediately sends HTTP `201` without awaiting the 2-second `setTimeout` inside `notificationListener`.
21. **Why must errors inside `notificationListener` be caught with `try/catch`?**
    An unhandled rejection in an async event listener could crash the Node.js process.
22. **Why is `notificationListener.js` required once in `server.js`?**
    So the `'parcel-booked'` listener is attached only once at startup instead of duplicating listeners per request.
23. **What Richardson Maturity Model level does this API reach and why?**
    Level 2: it uses resource URIs, HTTP verbs (`GET`, `POST`, `PATCH`), and status codes (`200`–`500`), without HATEOAS links (Level 3).
24. **Why does `node-cache` fail across 3 load-balanced backend instances?**
    Each instance has separate RAM, so invalidating cache on Instance A leaves stale cache on Instances B and C. Redis solves this as a shared cache.
25. **Why does an in-process `EventEmitter` fail across 3 instances, and what replaces it?**
    Events emitted on Instance A cannot reach listeners in Instance B; a shared message broker like RabbitMQ (or Redis Pub/Sub) decouples and distributes events across instances.
