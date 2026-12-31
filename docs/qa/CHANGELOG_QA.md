# QA Changelog — Arzon Vigilance Lab

**Date:** 2026-12-31  
**Base Commit:** `9b3ad25`  

---

## Files Modified

| File | Change Summary | Defect(s) Addressed |
| --- | --- | --- |
| `src/components/AuthOnboarding.tsx` | Lazy-loaded `MolecularWebGLStage` via `React.lazy` + `Suspense`; tightened mobile header padding/gaps and hid button arrow `<640px`; added `text-[#0F1114]` contrast on white `#registrations` logo containers. | `BUG-008`, `BUG-014`, `BUG-016` (mitigation) |
| `src/components/AuthAccessModal.tsx` | Changed modal backdrop `items-center` to `items-start` (preserving `my-auto` on card) to prevent top clipping on `712px`–`720px` viewports. | `BUG-015` |
| `src/App.tsx` | Updated pending/rejected gate copy from `"This Google account..."` to `"This account..."`. | `BUG-011` |
| `vite.config.ts` | Removed redundant `copy-unbundled-src-assets` plugin that duplicated 6.3 MB of `src/assets` into `dist/src/assets`. | `BUG-008` |
| `public/assets/aistudio/Screenshot_2026-12-30_at_*.png` | Removed 5 unreferenced screenshots (~6.6 MB) after verifying zero references in `src/` and `index.html`. | `BUG-008` |
| `metadata.json` | Removed unused `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` capability. | `BUG-013` |
| `src/lib/adminOps.ts` | Replaced `limit(1000)` / `limit(200)` queries in `loadCohortMonitoringData`, `listStudentInvites`, and `collectCleanSlateRefs` with cursor-based pagination (`fetchAllCollectionDocs`). | `BUG-012` |
| `src/lib/pvEngine.test.ts` | Added `paginateWithCursor` unit tests (1,250-record multi-page traversal, boundary deduplication, empty-page termination). | `BUG-012` |
| `package-lock.json` | Generated via `npm install` and updated via `npm audit fix` (0 vulnerabilities). | `BUG-005`, `BUG-013` |
| `src/lib/firebase.ts` | Exported `functions` (`getFunctions(app)`) for server-side grading callables. | `BUG-001` |
| `src/contexts/WorkspaceContext.tsx` | Wired `saveCaseWork`, `saveLiterature`, `saveOps`, and `submitTimedQuizAttempt` to Cloud Functions v2 callables; restricted direct writes to ungraded drafts and `signalLabCompleted`. | `BUG-001` |
| `src/components/TimedQuizExam.tsx` | Switched quiz submission from direct Firestore write to `submitTimedQuizAttempt`. | `BUG-001` |
| `firestore.rules` | Locked `caseWork` and `workspace` score/count fields against direct client writes (verified 12/12 in Firestore Emulator). | `BUG-001` |
| `index.html` & `public/favicon.ico` | Moved `favicon.ico` into `public/favicon.ico` and added `<link rel="icon">` in `index.html`. | `BUG-016` |
| `BUG_REPORT.md` | Synced issue register with `BUG-008`..`BUG-016` statuses. | Documentation |

## Files Added

| File | Purpose | Defect(s) Addressed |
| --- | --- | --- |
| `src/lib/pagination.ts` | Pure, testable `paginateWithCursor` helper with deduplication and empty-page termination. | `BUG-012` |
| `firebase.json` | Firebase CLI configuration for Firestore rules, Hosting (`dist/`), and Cloud Functions (`functions/`). | `BUG-001`, Emulator |
| `functions/package.json` | Cloud Functions v2 dependencies (`firebase-admin`, `firebase-functions`, `typescript`). | `BUG-001` |
| `functions/tsconfig.json` | Strict TypeScript configuration for Cloud Functions. | `BUG-001` |
| `functions/src/index.ts` | Authoritative server-side grading callables (`submitIcsrCase`, `submitTimedQuiz`, `syncWorkspaceProgress`). | `BUG-001` |
| `docs/qa/*` | Five required QA deliverables (`FULL_BUG_REGISTER.md`, `SECURITY_AUDIT.md`, `TEST_EXECUTION_REPORT.md`, `PRODUCTION_READINESS_REPORT.md`, `CHANGELOG_QA.md`). | QA Deliverables |
