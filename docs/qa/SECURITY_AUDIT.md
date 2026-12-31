# Security Audit Report — Arzon Vigilance Lab

**Repository:** `NamaniManideep/arzon-vigilance-lab`  
**Audit Date:** 2026-12-31  
**Scope:** Authentication, Authorization, Firestore Security Rules, Assessment Integrity, Data Exposure, API & Dependency Security  

---

## 1. Authentication & Authorization Controls

- **Email Verification Gate (`AuthContext.tsx`, `firestore.rules`):** Email/Password users must verify their email (`request.auth.token.email_verified == true`) before accessing onboarding, creating `users/{uid}`, or reading/writing any training records.
- **Category Lock & Role Isolation:** Accounts are locked to their initial category (`lead`, `student`, `admin`). Self-registration as `admin` is blocked (`role` forced to `'student'` with `approvalStatus: 'pending'`), and pending admins have zero read/write access to cohort data.
- **Invite-Only Student Enrollment:** Self-registered students require an active `studentInvites/{code}` pass (`ARZ-XXXX-XXXX`), atomically redeemed via `writeBatch` and enforced by `getAfter()` in `firestore.rules`.
- **Super Admin 2-Seat Cap:** Enforced in `firestore.rules` via `orgConfig/superAdmins` (`uids.size() <= 2`), with primary Super Admin (`manideepnamani@gmail.com`) protected from deletion.
- **Live Auth E2E Status:** **BLOCKED** in sandbox (requires live Firebase Auth credentials and email inbox).

---

## 2. Firestore Security Rules Verification (Emulator v1.19.8)

Executed 12 targeted adversarial checks against `firestore.rules` on the live Firebase Firestore Emulator (`cloud-firestore-emulator-v1.19.8.jar`):

| Check | Result |
| --- | --- |
| 1. Default-deny blocks arbitrary collection read (`secretCollection/doc1`) | **PASS (403)** |
| 2. Unauthenticated user denied `users/studentA` | **PASS (403)** |
| 3. Cross-user isolation (`studentB` denied `users/studentA`) | **PASS (403)** |
| 4. Privilege escalation (`studentA` cannot set `role: 'admin'`) | **PASS (403)** |
| 5. Unverified email (`email_verified: false`) denied `caseWork` write | **PASS (403)** |
| 6. Demo Lead (`role: 'lead'`) blocked from non-demo case `PV-CASE-102` | **PASS (403)** |
| 7. Demo Lead blocked from `workspace/assessment` | **PASS (403)** |
| 8. Student denied `auditLogs` creation | **PASS (403)** |
| 9. Student cannot forge graded score on `caseWork/PV-FINAL-EXAM` | **PASS (403)** |
| 10. Student can save ungraded draft (`status: 'draft'`, `accuracyScore: 0`) | **PASS (200)** |
| 11. Student cannot forge `quizScore` on `workspace/assessment` | **PASS (403)** |
| 12. Student cannot forge `screenedCount` on `workspace/literature` | **PASS (403)** |

---

## 3. Assessment Integrity (`BUG-001` — P0 Fixed in Codebase)

- **Previous Vulnerability:** Grading ran in the browser and `firestore.rules` allowed owners to write `accuracyScore`, `criticalErrorCount`, `quizScore`, `screenedCount`, `includedCount`, `qcCount`, and `capaCount`.
- **Remediation Implemented & Verified:**
  1. Authored & compiled Cloud Functions v2 backend (`functions/src/index.ts`: `submitIcsrCase`, `submitTimedQuiz`, `syncWorkspaceProgress`).
  2. Wired `src/lib/firebase.ts`, `src/contexts/WorkspaceContext.tsx`, and `src/components/TimedQuizExam.tsx` to invoke the server callables for all graded/progress writes.
  3. Locked `firestore.rules` so clients can only save ungraded drafts (`status == 'draft'`, `accuracyScore == 0`, `criticalErrorCount == 0`) and `signalLabCompleted`/`payloadJson`, verified by **12/12 emulator checks**.
- **Remaining Step:** Authorize `firebase deploy --only functions,firestore:rules` to activate on live Firebase.

---

## 4. Data Exposure, XSS/Injection & Dependency Security

- **CSV Formula Injection (`BUG-007`):** Fixed across `LiteratureDesk.tsx`, `OpsQualityDesk.tsx`, and `OrgAdminPortal.tsx` (prefixes `=`, `+`, `-`, `@`, `\t`, `\r` neutralized).
- **XML Escaping:** `generateE2bR3TrainingXml` escapes `<`, `>`, `&`, `"`, `'`.
- **DOM Injection:** `0` occurrences of `dangerouslySetInnerHTML`, `innerHTML`, or `eval(` in `src/`.
- **External Links:** All `target="_blank"` links in `AuthOnboarding.tsx` include `rel="noopener noreferrer"`.
- **Secrets & Config:** `firebase-applet-config.json` contains only standard public Firebase web client config; no private keys or secrets are bundled in `src/` or `dist/`.
- **Dependencies (`npm audit --omit=dev`):** **0 vulnerabilities** after updating `esbuild` via `npm audit fix`.
