# Nalanda Concept School (SD EDUCATION)

> **Shaping Bright Future** — Official Website, Online Admissions Portal, Student Portal, and Admin/Faculty Console for Nalanda Concept School, Rajgir, Nalanda District, Bihar.

---

## 🏫 About the School

Inspired by the historic legacy of ancient Nalanda and powered by modern concept-driven pedagogy, **Nalanda Concept School** (under **SD EDUCATION**) provides holistic education from Pre-Primary to Grade VIII.

- **Campus Type:** Fully Residential & Day Boarding
- **Location:** Four Lane Bypass, Nonhi More to Rajgir Railway Station Road, Rajgir (Nalanda), Bihar – 803116

---

## ✨ Architecture (React + Vite + Hardened Express)

### Frontend (`src/` — React 18 + Vite + React Router)
- **`/` (`HomePage`)**: Live announcement ticker & Notice Board (`/api/notices`), hero stats, 5-slide Campus Glimpse slideshow, Salient Features & entrance exam prep showcase, Leadership cards, interactive campus map footer, and dismissible admissions popup.
- **`/admissions` (`AdmissionsPage`)**: 4-step admission roadmap, 3-step interactive application wizard with confirmation modal, live status tracker, age eligibility & fee schedule, scholarships, document checklist, and FAQ accordion.
- **`/gallery` (`GalleryPage`)**: Live Google Drive album & folder browser with full-screen lightbox modal, keyboard navigation, touch swipe gestures, and photo download.
- **`/login` (`LoginPage`)**: Dual Student / Admin & Faculty sign-in with password visibility toggle and 2-step mobile OTP password recovery (`/api/auth/send-otp`, `/api/auth/verify-reset-otp`).
- **`/portal` (`StudentPortalPage`)**: Protected student dashboard with profile & 100 KB photo upload, expandable multi-exam marksheets, fee ledger, payment history, attendance overview, and live notices.
- **`/admin` (`AdminDashboardPage`)**: Role-based console for **Administrators** (stats, student directory, teacher directory, fee payments, notice board Google Drive upload) and **Faculty/Teachers** (daily attendance marking, subject marks publishing, leave applications).

### Hardened Backend (`server/` — Express + Mongoose + JWT)
- `helmet` security headers & CSP, `X-Powered-By` disabled
- Explicit `CORS_ORIGINS` allowlist with credentials
- Rate limiting (`express-rate-limit`) on `/api`, `/api/auth/login`, and OTP endpoints
- Recursive NoSQL operator (`$...`) and prototype-pollution input sanitization
- Strict JWT validation (`HS256`), database user/role verification on protected routes, and fail-closed DB checks in production
- Cryptographically secure OTP generation (`crypto.randomInt`) with `timingSafeEqual` verification and dev-only OTP exposure
- Input validation for ObjectIds, positive payment amounts, safe raster image data URIs / HTTPS URLs, and escaped regex searches
- Built-in security test suite (`npm --prefix server test`) and production SPA serving from `dist/`

---

## 🚀 How to Run Locally

### 1. Install Dependencies
```bash
npm install
npm --prefix server install
```

### 2. Configure Environment (`server/.env`)
Copy `server/.env.example` to `server/.env` and set your `MONGODB_URI`, strong `JWT_SECRET` (32+ characters in production), and optional `CORS_ORIGINS` / SMS / Google Drive keys.

### 3. Run in Development
Start the Express backend (port `5000`) and Vite dev server (port `5173`, proxying `/api` to `:5000`):
```bash
# Terminal 1 — Backend API
npm run server

# Terminal 2 — React + Vite Frontend
npm run dev
```

### 4. Production Build & Serve
```bash
npm run build
NODE_ENV=production npm run server
```
Express automatically serves the built `dist/` SPA with fallback routing when `dist/` exists.

### 5. Run Backend Security Tests
```bash
npm run server:test
```
