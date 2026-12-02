# AfyaHakiki

**A medical practitioner licensing and health facility verification system for Kenya.**

AfyaHakiki enables patients, hospital administrators, and county health regulators to verify the authenticity and live regulatory standing of medical practitioners and health facilities across Kenya's **47 counties**, **nine statutory health cadres**, and **nine Kenya Master Health Facility List (KMHFL) facility categories**.

## Key Capabilities

- **Cryptographic + Live Registry Verification:** Every issued practitioner certificate and facility operating licence carries an offline-verifiable **ECDSA P-256** digital signature over a **SHA-256** canonical payload, paired with live MongoDB registry status checks upon verification.
- **Bilingual Public Portal (English & Kiswahili):** Public verification via live camera QR scanning or QR image upload (`jsQR`), registry search by name, registration number, or facility code, and public concern/fraud reporting.
- **Consent-Based Geospatial Anomaly Detection:** A dedicated Python/Flask analytics microservice evaluates scan coordinates (rounded to 3 decimal places, ~110 m) using haversine distance rules for **impossible travel**, **county-aware location mismatch**, and **high-frequency multi-site bursts**.
- **Role- and County-Scoped Staff Portal:** Dedicated workflows for `REGULATORY_ADMIN` and `COUNTY_INSPECTOR` users, featuring JWT authentication, `bcryptjs` password hashing (cost 12), automatic account lockout (`HTTP 423`) after 3 consecutive failed logins, per-IP rate limiting, printable QR certificates, and append-only audit logs.

---

## Repository Structure

| Directory | Tier | Description |
|---|---|---|
| `client/` | Presentation | React 19, Vite 8, TypeScript 5.7, and Tailwind CSS 4 single-page portal (`jsQR`, Leaflet maps, EN/SW localisation) |
| `server/` | Application & Data | Node.js / Express 5 REST API, ECDSA P-256 signing & verification, Mongoose 8.8 models, synthetic seed data, and Newman/Postman tests |
| `analytics/` | Geospatial Analytics | Python / Flask 3.1 + Waitress 3.0 microservice running deterministic haversine anomaly detection and `unittest` suites |

---

## Technology Stack

- **Frontend:** React 19, Vite 8, TypeScript 5.7, Tailwind CSS 4, Leaflet, `jsQR`, Lucide React, `qrcode`
- **Backend API:** Node.js (`>=20`), Express 5, Mongoose 8.8, Zod, Helmet, CORS, `express-rate-limit`, `jsonwebtoken`, `bcryptjs`
- **Analytics Service:** Python (`>=3.9`), Flask 3.1, Waitress 3.0, PyMongo 4.10
- **Database:** MongoDB Atlas (with local MongoDB fallback support)

---

## Quick Start

### Prerequisites
- **Node.js** `>= 20.19` or `>= 22.12`
- **Python** `>= 3.9`
- **MongoDB Atlas** cluster (or local MongoDB instance)

### 1. API & Database (`server/`)
Configure `server/.env` (at minimum `MONGODB_URI`, JWT secret, and `ANALYTICS_URL=http://localhost:5001` with matching `ANALYTICS_KEY`), then install dependencies, seed the synthetic 47-county dataset, and start the API (`http://localhost:5000`):

```powershell
cd server
npm install
npm run db:ping
npm run db:seed
npm run dev
```

### 2. Geospatial Analytics Microservice (`analytics/`)
Configure `analytics/.env` with the same `MONGODB_URI` and `ANALYTICS_KEY`, install Python dependencies inside a virtual environment, and start Waitress (`http://localhost:5001`):

```powershell
cd analytics
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python run.py
```

### 3. Web Portal (`client/`)
Install dependencies and start the Vite development server (`http://localhost:5173`):

```powershell
cd client
npm install
npm run dev
```

---

## Dynamic Dashboard Statistics API

- **Database:** Cloud-hosted **MongoDB Atlas** (`afyahakiki` database, 10 collections including `scan_events`, `anomaly_alerts`, `fraud_reports`, `practitioners`, `facilities`, `credentials`, and `audit_logs`).
- **Statistics Endpoints:**
  - `GET /api/stats/overview` (`server/src/controllers/stats.controller.js`) — computes 7-day verification totals, per-day trends, and mean response latency dynamically via `ScanEvent.aggregate(...)`, plus live open alert and fraud report counts via `AnomalyAlert.countDocuments(...)` and `FraudReport.countDocuments(...)`, scoped by user role/county (`countyScope`, `alertCountyScope`).
  - `GET /api/workspace` (`server/src/controllers/workspace.controller.js`) — serves live, uncached (`Cache-Control: no-store`) MongoDB collections via `Promise.all(...)` to power the Staff Overview cards, maps, and investigation tables in real time.

---

## Testing & Verification Commands

Run each check from its respective folder:

- **Database integrity & security checks (`server/`):**
  ```powershell
  npm run db:check
  ```
- **API smoke & security rejection checks (`server/`, with server running):**
  ```powershell
  npm run api:smoke
  npm run api:security
  ```
- **Postman / Newman API contract suite (`server/`):**
  ```powershell
  npx newman run postman/AfyaHakiki_API.postman_collection.json
  ```
- **Geospatial analytics unit tests (`analytics/`):**
  ```powershell
  python -m unittest discover -s tests -v
  ```
- **Client type-checking and production build (`client/`):**
  ```powershell
  npm run typecheck
  npm run build
  ```

---

## Security & Data Privacy Notice

- Environment configuration files (`.env`, `.env.local`), dependencies (`node_modules/`, `venv/`), build outputs (`dist/`), and generated disk-based ECDSA private signing keys (`server/keys/*.pem`) are excluded from version control via `.gitignore`.
- All practitioner profiles, health facilities, credentials, and scan logs included in `server/src/seed/` are **synthetic demonstration records** created exclusively for pilot testing and academic evaluation.
