# Test Execution Report — Arzon Vigilance Lab

**Repository:** `NamaniManideep/arzon-vigilance-lab`  
**Execution Date:** 2026-12-31  

---

## 1. Command & Suite Summary

| Suite / Command | Scope | Result | Details |
| --- | --- | --- | --- |
| `npm run lint` | Frontend TypeScript (`tsc --noEmit`) | **PASS** | 0 errors |
| `npm test` | `npx tsx --test src/lib/pvEngine.test.ts` | **PASS** | **18 / 18** tests passed (256 ms) — includes ICSR grading, MedDRA/WHODrug consistency, quiz determinism, wall-clock timer, and 1,250-record cursor pagination |
| `npm run build` | Production bundle (`vite build`) | **PASS** | Built in 1.12s; `dist/` = 7.5 MB; `index-*.js` = 1,165.33 kB (342.10 kB gzip); `MolecularWebGLStage-*.js` = 574.16 kB (142.75 kB gzip) |
| `cd functions && npm run build` | Cloud Functions v2 (`tsc`) | **PASS** | 0 errors (`submitIcsrCase`, `submitTimedQuiz`, `syncWorkspaceProgress`) |
| `npm audit --omit=dev` | Production dependency audit | **PASS** | 0 vulnerabilities |
| `npx -y firebase-tools@14 emulators:exec --only firestore` | Firestore Security Rules (`firestore.rules` on Emulator v1.19.8) | **PASS** | **12 / 12** adversarial checks passed (incl. score forgery prevention on `caseWork`, `assessment`, `literature`, and valid draft save) |
| `npx -y firebase-tools@latest emulators:exec` (v16.0.1) | Latest CLI emulator check | **BLOCKED** | `firebase-tools@16` requires JDK >= 25; sandbox has OpenJDK `21.0.13` (resolved using `firebase-tools@14`) |
| `curl` asset check (`http://localhost:3000`) | `/favicon.ico`, `/src/assets/images/registrations/udyam_logo.png`, `/assets/aistudio/IMG_3031_5859aa75.JPG` | **PASS** | All returned HTTP `200 OK` |

---

## 2. Browser End-to-End & Responsive Results

### A. Vite Dev Server (`http://localhost:3000`)
- **Initial Load & WebGL:** HTTP `200`, title `"Arzon Vigilance Lab — Pharmacovigilance Practical Training Platform"`, `0` JS/WebGL runtime errors.
- **Hero Case Preview (01–04):** All 4 steps updated preview card and counter cleanly.
- **Header Navigation:** All 6 anchor links (`#how-it-works`, `#proof`, `#registrations`, `#alumni`, `#reviews`, `#mentor`) scrolled to target and triggered reveal animations; `Scroll back to top` worked.
- **AuthAccessModal:** Portal switching (`Lead`, `Student`, `Admin`), HTML5 empty/invalid email validation, `Show/Hide password`, `Create Account`, `Forgot password?`, `Escape` close, and backdrop close all passed.
- **Defects Caught & Fixed:**
  - `BUG-014`: Mobile header clipped `Admin` button at `390x844` → **Fixed**.
  - `BUG-015`: `Create Account` modal clipped top logo & `X` button at `1280x712` → **Fixed**.
  - `BUG-016`: Browser logged 10 `403 (Forbidden)` errors on `/assets/aistudio/*`, `/src/assets/images/registrations/*`, and `/favicon.ico` → **Open (Sandbox/Env)**.

### B. Production Build Preview (`http://localhost:4173`) — Post-Fix Re-Verification
- **Mobile Header (`390x844`):** **PASS** — Logo (`102.64px`), `Try Demo` (`231.77px`), `Student` (`304.64px`), and `Admin` (`370.00px`) all fit within `390px` with zero clipping.
- **Modal Layout (`1280x720`):** **PASS** — Top logo (`y=57`) and Close `X` (`y=57`) fully visible; modal overlay scrolls cleanly for submit button below the fold.
- **Console / Assets (`#proof`, `#registrations`, `/favicon.ico`):** Still logged 11 `403 (Forbidden)` errors in the webview browser sandbox (while `#how-it-works`, `#alumni` 18 logos, `#mentor`, and header logo loaded cleanly, and `dist/` contains all bundled files).

---

## 3. Blocked Tests (Not Executed)

| Test Area | Blocker Reason |
| --- | --- |
| Live Firebase Auth E2E (Google OAuth, Email/Pass signup, email verification link, password reset) | No live test credentials or email inbox in sandbox |
| Authenticated Student / Lead / Admin browser E2E (ICSR Workbench, Timed Quiz, Admin Portal) | Depends on live authenticated session |
| Lighthouse CLI audit | No headless Lighthouse run executed against authenticated routes |
| Cross-browser testing (Firefox / WebKit) | Only Chromium webview available in sandbox |
