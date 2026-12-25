# PAANI ALERT API

## Setup
1. Install Node.js 20+ and MongoDB Atlas (or local MongoDB).
2. Copy `.env.example` to `.env` and set `MONGO_URI`, a strong `JWT_SECRET`, and `CLIENT_URL`.
3. Run `npm install`.
4. Run `npm run dev` (API on port 5000).

## API routes
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `POST /api/incidents`, `GET /api/incidents`, `GET /api/incidents/:id/timeline`, `PATCH /api/incidents/:id/status`
- `POST /api/tankers`, `GET /api/tankers/mine`, `GET /api/tankers` (operator/authority), `PATCH /api/tankers/:id/status`
- `POST /api/community/incidents/:id/confirm`, `GET /api/community/incidents/:id`
- `GET /api/passport/me`
- `POST /api/ai/assistant` (requires optional AI provider configuration)\n- `POST /api/ai/leak-impact`, `POST /api/ai/fairness-score`, `GET /api/ai/stress-radar`
- `GET /api/platform/dashboard`, `GET /api/platform/alerts`, `POST /api/platform/alerts/emergency`

All protected routes require `Authorization: Bearer <JWT>`. New registrations are Residents only. Assign `water_authority`, `tanker_operator`, or `super_admin` roles manually in MongoDB after verifying the person. Example in MongoDB Compass (users collection): update the verified account's `role` to `super_admin`. Never expose public role selection.

## Important
Stress Radar and Fairness scores are transparent heuristics based on submitted reports, not live municipal sensor data or autonomous AI decisions. Emergency alerts are restricted to Authority/Admin. Geocoding is performed by the frontend using OpenStreetMap Nominatim; respect its usage policy for production traffic.
