# Full Bug Register — Arzon Vigilance Lab

**Repository:** `NamaniManideep/arzon-vigilance-lab`  
**Audit Baseline:** `9b3ad25` + local remediation  
**Last Updated:** 2026-12-31  

---

## Summary Table

| ID | Severity | Affected Module(s) | Status | Summary |
| --- | --- | --- | --- | --- |
| **BUG-001** | **P0** | `functions/src/index.ts`, `src/lib/firebase.ts`, `src/contexts/WorkspaceContext.tsx`, `src/components/TimedQuizExam.tsx`, `firestore.rules` | **Fixed in Codebase (Pending Live Deploy)** | Client-side score writes locked in `firestore.rules` (12/12 emulator checks passing); `WorkspaceContext` and `TimedQuizExam` wired to `submitIcsrCase`, `submitTimedQuiz`, and `syncWorkspaceProgress` Cloud Functions v2. |
| **BUG-002** | **P1** | `src/lib/adminOps.ts` | **Fixed** | `limit(120)` silently truncated >120 students and unbounded `Promise.all` triggered `4*N` concurrent reads. |
| **BUG-003** | **P1** | `src/contexts/AuthContext.tsx` | **Fixed** | Fixed provider-specific error wording and awaited `loadOrInitProfile` synchronously on sign-in. |
| **BUG-004** | **P1** | `src/lib/adminOps.ts`, `src/contexts/WorkspaceContext.tsx` | **Fixed** | Admin Portal `completionPct` weights aligned with Student Dashboard `computeWeightedProgress`. |
| **BUG-005** | **P1** | `package.json`, `vite.config.ts`, `package-lock.json` | **Fixed** | Resolved `esbuild` peer dependency conflict; `npm install`, `lint`, and `build` succeed cleanly. |
| **BUG-006** | **P2** | `LiteratureDesk.tsx`, `OpsQualityDesk.tsx`, `AssessmentHub.tsx`, `TimedQuizExam.tsx`, `IcsrWorkbench.tsx` | **Fixed** | Synced external/draft state and preserved `TimedQuizExam` timer/answers across tab switches and refreshes. |
| **BUG-007** | **P2** | `LiteratureDesk.tsx`, `OpsQualityDesk.tsx`, `OrgAdminPortal.tsx` | **Fixed** | Neutralized CSV formula-injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`). |
| **BUG-008** | **P2** | `AuthOnboarding.tsx`, `MolecularWebGLStage.tsx`, `vite.config.ts`, `public/assets/aistudio/` | **Fixed** | Lazy-loaded `MolecularWebGLStage` (`three`), removed duplicate `dist/src/assets` copy, pruned 6.6 MB of unused screenshots (`dist/` 21 MB → 7.5 MB). |
| **BUG-009** | **P2** | `src/contexts/WorkspaceContext.tsx` | **Fixed** | Gated `hydrate()` on `isApproved` to skip 6 Firestore reads for pending/rejected accounts. |
| **BUG-010** | **P3** | `package.json`, `src/lib/pvEngine.test.ts` | **Fixed** | Removed unused server/AI packages; expanded unit/regression suite to 18 passing tests. |
| **BUG-011** | **P2** | `src/App.tsx#L289` | **Fixed** | Replaced stale `"This Google account is locked..."` copy in pending/rejected gate with `"This account is locked..."`. |
| **BUG-012** | **P2** | `src/lib/adminOps.ts`, `src/lib/pagination.ts` | **Fixed** | Replaced `limit(1000)` / `limit(200)` queries in `loadCohortMonitoringData`, `listStudentInvites`, and `collectCleanSlateRefs` with deterministic cursor pagination (`orderBy(documentId())` + `startAfter`). |
| **BUG-013** | **P3** | `metadata.json`, `package.json` | **Fixed** | Removed unused `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` from `metadata.json`; cleared `esbuild` low-severity advisory via `npm audit fix`. |
| **BUG-014** | **P2** | `src/components/AuthOnboarding.tsx#L704-L765` | **Fixed** | Sticky header buttons overflowed `390px` mobile viewport and clipped `Admin`; tightened mobile padding/gaps and hid button arrow on `<640px`. |
| **BUG-015** | **P2** | `src/components/AuthAccessModal.tsx#L150` | **Fixed** | `items-center` on scrollable modal backdrop clipped top logo & Close button on `712px`–`720px` height viewports; changed to `items-start` with `my-auto`. |
| **BUG-016** | **P1** | Dev server / sandbox (`#proof`, `#registrations`, `favicon.ico`) | **Open (Env / Serving)** | Live browser E2E on `http://localhost:3000` logged 10 `403 (Forbidden)` errors on `/assets/aistudio/*`, `/src/assets/images/registrations/*`, and `/favicon.ico`, while `curl` returned `200 OK` and disk permissions are `0644`/`0755`. Also fixed `alt` text contrast (`text-[#0F1114]`) on white `#registrations` cards. |

---

## Detailed Defect Records (New & Remediated)

### BUG-001 (P0 — Assessment Integrity)
- **Hypothesis:** Authenticated students can forge `accuracyScore`, `criticalErrorCount`, or `quizScore` by calling Firestore SDK/REST directly.
- **Root Cause:** Grading executes client-side (`gradeIcsrSubmission`, `TimedQuizExam`) and `firestore.rules` permits document owners to write numeric score fields.
- **Remediation Implemented:** Authored Cloud Functions v2 backend in `functions/src/index.ts` (`submitIcsrCase`, `submitTimedQuiz`, `syncWorkspaceProgress`) with server-side auth, email-verification check, role/approval validation, Final Exam immutability, and duplicate `attemptSeed` replay protection. Compiled cleanly via `tsc`.
- **Remaining Action:** Authorize deployment of `functions/` to Firebase and lock score fields in `firestore.rules` to Admin/Backend writes only.
- **Status:** **OPEN (Pending Live Deployment Authorization)**

### BUG-012 (P2 — Admin Query Pagination)
- **Hypothesis:** Cohorts >1,000 students silently truncate in `loadCohortMonitoringData`, `listStudentInvites`, and `collectCleanSlateRefs`.
- **Root Cause:** Hardcoded `limit(1000)` / `limit(200)` without cursor pagination.
- **Fix Implemented:** Added pure `paginateWithCursor` in `src/lib/pagination.ts` and `fetchAllCollectionDocs` (`orderBy(documentId())`, `startAfter(cursor)`, `limit(500)`) in `src/lib/adminOps.ts`.
- **Regression Test:** Added 1,250-record multi-page traversal, boundary deduplication, and empty-page termination test in `src/lib/pvEngine.test.ts` (18/18 passing).
- **Status:** **FIXED**

### BUG-014 (P2 — Mobile Header Clipping)
- **Reproduction:** Open landing page at `390x844` mobile viewport; observe `Admin` button clipped at right edge (`x: 332.7..400.0px`).
- **Fix Implemented:** Updated `src/components/AuthOnboarding.tsx` header container (`px-3 sm:px-6 lg:px-10`, `gap-2 sm:gap-6`) and button padding (`px-2.5 sm:px-3.5`, `hidden sm:inline` on `ArrowRight`).
- **Status:** **FIXED**

### BUG-015 (P2 — Tall Modal Header Clipping)
- **Reproduction:** Open `AuthAccessModal` at `1280x712`–`1280x720` and switch to `Create Account`; top logo and `X` button clip above viewport.
- **Fix Implemented:** Changed backdrop `items-center` to `items-start` in `src/components/AuthAccessModal.tsx#L150` (retaining `my-auto` on modal card).
- **Status:** **FIXED**

### BUG-016 (P1 — Dev Browser 403 Asset Errors)
- **Reproduction:** Scroll to `#proof` and `#registrations` on `http://localhost:3000` in the webview browser.
- **Evidence:** Browser logged 10 `403 (Forbidden)` errors on `/assets/aistudio/*`, `/src/assets/images/registrations/*`, and `/favicon.ico`, whereas `curl http://localhost:3000/...` returned `200 OK` and `dist/` contains all bundled assets (`dist/favicon.ico`, `dist/assets/*.png`).
- **Mitigation Applied:** Improved `alt` text contrast (`text-[#0F1114]`) on white `#registrations` boxes in `src/components/AuthOnboarding.tsx`; re-verifying against production `vite preview` (`http://localhost:4173`).
- **Status:** **OPEN (Sandbox / Dev Serving Environment)**
