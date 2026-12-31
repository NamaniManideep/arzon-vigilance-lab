import {
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
} from 'firebase/auth';
import { auth } from './firebase';
import { DEMO_CASE_IDS, type UserProfile } from '../types/pv';
import type { StudentCohortRow } from './adminOps';

export const SHEETS_SCOPES = ['https://www.googleapis.com/auth/spreadsheets'] as const;

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const SHEETS_META_STORAGE_KEY = 'arzon_pv_sheets_meta_v1';

const DATA_TABS = ['Students', 'Demo Leads', 'Pending Approvals', 'Summary'] as const;
const ALL_MANAGED_TABS = ['Dashboard', ...DATA_TABS] as const;

const sheetsProvider = new GoogleAuthProvider();
SHEETS_SCOPES.forEach((scope) => sheetsProvider.addScope(scope));
sheetsProvider.setCustomParameters({ prompt: 'select_account' });

// Strict in-memory token cache — never persisted to localStorage or sessionStorage
let cachedAccessToken: string | null = null;
let cachedAccountEmail: string | null = null;
let authListenerBound = false;

function ensureAuthListener() {
  if (authListenerBound) return;
  authListenerBound = true;
  onAuthStateChanged(auth, (user) => {
    if (!user || (cachedAccountEmail && user.email?.toLowerCase() !== cachedAccountEmail.toLowerCase())) {
      cachedAccessToken = null;
      cachedAccountEmail = null;
    }
  });
}

export interface StoredSheetsMeta {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  lastSyncedAtIso?: string;
}

export interface SheetRowRecord {
  headers: string[];
  rows: string[][];
}

export interface SheetDashboardSnapshot {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  fetchedAtIso: string;
  lastSyncedLabel: string;
  existingTabs: string[];
  students: SheetRowRecord;
  leads: SheetRowRecord;
  pending: SheetRowRecord;
  kpis: {
    students: number;
    leads: number;
    pending: number;
    completed: number;
    inProgress: number;
    reassessmentNeeded: number;
    inactive: number;
    avgCompletionPct: number;
    demoCompletedLeads: number;
    upgradeRequestedLeads: number;
  };
  cohorts: Array<{ name: string; count: number }>;
}

export function loadStoredSheetsMeta(): StoredSheetsMeta | null {
  try {
    const raw = window.localStorage.getItem(SHEETS_META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSheetsMeta>;
    if (!parsed.spreadsheetId || typeof parsed.spreadsheetId !== 'string') return null;
    return {
      spreadsheetId: parsed.spreadsheetId,
      spreadsheetTitle: String(parsed.spreadsheetTitle || 'Arzon Vigilance Lab Data'),
      spreadsheetUrl:
        typeof parsed.spreadsheetUrl === 'string' && parsed.spreadsheetUrl.startsWith('https://')
          ? parsed.spreadsheetUrl
          : `https://docs.google.com/spreadsheets/d/${encodeURIComponent(parsed.spreadsheetId)}/edit`,
      lastSyncedAtIso: typeof parsed.lastSyncedAtIso === 'string' ? parsed.lastSyncedAtIso : undefined,
    };
  } catch {
    return null;
  }
}

export function saveStoredSheetsMeta(meta: StoredSheetsMeta | null): void {
  try {
    if (!meta) {
      window.localStorage.removeItem(SHEETS_META_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SHEETS_META_STORAGE_KEY, JSON.stringify(meta));
    }
  } catch {
    // ignore storage errors
  }
}

export function getSheetsConnectionState(): { connected: boolean; email: string | null } {
  ensureAuthListener();
  return {
    connected: Boolean(cachedAccessToken),
    email: cachedAccountEmail,
  };
}

export function clearSheetsToken(): void {
  cachedAccessToken = null;
  cachedAccountEmail = null;
}

export async function connectGoogleSheets(): Promise<{ token: string; email: string }> {
  ensureAuthListener();
  const currentUser = auth.currentUser;
  const hasGoogleProvider = Boolean(
    currentUser?.providerData.some((p) => p.providerId === 'google.com')
  );

  if (currentUser?.email) {
    sheetsProvider.setCustomParameters({
      prompt: 'select_account',
      login_hint: currentUser.email,
    });
  }

  const result =
    currentUser && hasGoogleProvider
      ? await reauthenticateWithPopup(currentUser, sheetsProvider)
      : await signInWithPopup(auth, sheetsProvider);

  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Could not obtain Google Sheets access token. Please try connecting again.');
  }

  cachedAccessToken = credential.accessToken;
  cachedAccountEmail = result.user.email || currentUser?.email || 'Google Account';

  return { token: cachedAccessToken, email: cachedAccountEmail };
}

export function extractSpreadsheetId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{20,})/);
  if (urlMatch?.[1]) return urlMatch[1];
  if (/^[a-zA-Z0-9_-]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

function safeSheetText(val: string | number | boolean | null | undefined): string | number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  const s = String(val ?? '');
  const isPhoneLike = /^\+?[\d\s()-]{7,20}$/.test(s.trim());
  if (!isPhoneLike && /^[=+\-@\t\r]/.test(s)) {
    return `'${s}`;
  }
  return s;
}

async function sheetsFetch(url: string, init: RequestInit, token: string): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  if (res.status === 401) {
    clearSheetsToken();
    throw new Error('SHEETS_AUTH_EXPIRED');
  }
  if (!res.ok) {
    let detail = '';
    try {
      const errBody = (await res.json()) as { error?: { message?: string } };
      detail = errBody?.error?.message || '';
    } catch {
      detail = '';
    }
    if (res.status === 404) {
      throw new Error('Spreadsheet not found. Double-check the Google Sheet link or ID.');
    }
    if (res.status === 403) {
      throw new Error(
        detail ||
          'Permission denied for this Google Sheet. Make sure you own or have edit access to it.'
      );
    }
    throw new Error(detail || `Google Sheets request failed (HTTP ${res.status}).`);
  }
  return res;
}

interface SpreadsheetMetadata {
  spreadsheetId: string;
  spreadsheetUrl?: string;
  properties?: { title?: string };
  sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
}

export async function inspectSpreadsheet(spreadsheetId: string): Promise<{
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  existingTabs: string[];
  sheetIds: Record<string, number>;
}> {
  ensureAuthListener();
  if (!cachedAccessToken) throw new Error('SHEETS_AUTH_EXPIRED');

  const res = await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`,
    { method: 'GET' },
    cachedAccessToken
  );
  const data = (await res.json()) as SpreadsheetMetadata;
  const sheetIds: Record<string, number> = {};
  const existingTabs: string[] = [];
  for (const s of data.sheets || []) {
    const title = s.properties?.title;
    if (title) {
      existingTabs.push(title);
      if (typeof s.properties?.sheetId === 'number') {
        sheetIds[title] = s.properties.sheetId;
      }
    }
  }
  return {
    spreadsheetId: data.spreadsheetId || spreadsheetId,
    spreadsheetTitle: data.properties?.title || 'Google Sheet',
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/edit`,
    existingTabs,
    sheetIds,
  };
}

export async function createPortalSpreadsheet(
  title = 'Arzon Vigilance Lab — Live Tracker & Backup'
): Promise<{
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
}> {
  ensureAuthListener();
  if (!cachedAccessToken) throw new Error('SHEETS_AUTH_EXPIRED');

  const body = {
    properties: { title },
    sheets: ALL_MANAGED_TABS.map((tabName, index) => ({
      properties: {
        title: tabName,
        index,
        gridProperties: {
          frozenRowCount: tabName === 'Dashboard' ? 2 : 1,
        },
        tabColorStyle: {
          rgbColor:
            tabName === 'Dashboard'
              ? { red: 0.22, green: 0.74, blue: 0.97 }
              : tabName === 'Demo Leads'
              ? { red: 0.2, green: 0.83, blue: 0.6 }
              : tabName === 'Pending Approvals'
              ? { red: 0.98, green: 0.75, blue: 0.14 }
              : { red: 0.16, green: 0.2, blue: 0.27 },
        },
      },
    })),
  };

  const res = await sheetsFetch(
    SHEETS_API_BASE,
    { method: 'POST', body: JSON.stringify(body) },
    cachedAccessToken
  );
  const data = (await res.json()) as SpreadsheetMetadata;
  const spreadsheetId = data.spreadsheetId;
  const spreadsheetUrl =
    data.spreadsheetUrl ||
    `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/edit`;
  const spreadsheetTitle = data.properties?.title || title;

  saveStoredSheetsMeta({ spreadsheetId, spreadsheetTitle, spreadsheetUrl });
  return { spreadsheetId, spreadsheetTitle, spreadsheetUrl };
}

export interface PortalSheetSyncPayload {
  spreadsheetId: string;
  studentRows: StudentCohortRow[];
  leadRows: StudentCohortRow[];
  pendingStudents: UserProfile[];
  pendingAdmins: UserProfile[];
}

export async function syncPortalDataToSheet(payload: PortalSheetSyncPayload): Promise<{
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  syncedAtIso: string;
  counts: { students: number; leads: number; pending: number };
}> {
  ensureAuthListener();
  if (!cachedAccessToken) throw new Error('SHEETS_AUTH_EXPIRED');

  // Always fetch live spreadsheet metadata before writing (never assume tab names)
  const meta = await inspectSpreadsheet(payload.spreadsheetId);
  const missingTabs = ALL_MANAGED_TABS.filter((t) => !meta.existingTabs.includes(t));

  if (missingTabs.length > 0) {
    await sheetsFetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(meta.spreadsheetId)}:batchUpdate`,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: {
              properties: {
                title,
                gridProperties: { frozenRowCount: title === 'Dashboard' ? 2 : 1 },
              },
            },
          })),
        }),
      },
      cachedAccessToken
    );
  }

  // Re-fetch sheet IDs if we just created tabs so we can style headers cleanly
  const refreshedMeta =
    missingTabs.length > 0 ? await inspectSpreadsheet(meta.spreadsheetId) : meta;

  // Clear only the 5 managed tabs so stale rows never linger
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(meta.spreadsheetId)}/values:batchClear`,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: ALL_MANAGED_TABS.map((tab) => `'${tab}'!A1:Z2000`),
      }),
    },
    cachedAccessToken
  );

  const syncedAtIso = new Date().toISOString();
  const studentHeader = [
    'Full Name',
    'Email',
    'Mobile Number',
    'Degree',
    'Graduation Year',
    'College / University',
    'City',
    'Cohort',
    'Target Role',
    'Completion (%)',
    'Passed Cases',
    'Articles Screened',
    'Quiz Score (%)',
    'Final Exam (%)',
    'Viva Score (/15)',
    'Program Status',
    'Recommendation',
    'Days Inactive',
    'Last Active',
  ];

  const studentValues = [
    studentHeader,
    ...payload.studentRows.map((r) => [
      safeSheetText(r.profile.fullName),
      safeSheetText(r.profile.email),
      safeSheetText(r.profile.mobileNumber || ''),
      safeSheetText(r.profile.degree),
      safeSheetText(r.profile.graduationYear || ''),
      safeSheetText(r.profile.collegeName || ''),
      safeSheetText(r.profile.city || ''),
      safeSheetText(r.profile.cohort),
      safeSheetText(r.profile.targetRole),
      r.completionPct,
      r.passedCount,
      r.screenedCount,
      r.quizSubmitted && r.quizScore !== null ? r.quizScore : '',
      r.finalExamScore !== null ? r.finalExamScore : '',
      r.review ? r.review.vivaScore : '',
      safeSheetText(r.review?.completionStatus || 'in_progress'),
      safeSheetText(r.profile.recommendationTag || 'none'),
      r.daysInactive,
      safeSheetText(r.lastActiveIso ? r.lastActiveIso.slice(0, 10) : ''),
    ]),
  ];

  const leadHeader = [
    'Full Name',
    'Email',
    'Mobile Number',
    'Degree',
    'Graduation Year',
    'College / University',
    'City',
    'Cohort',
    'Target Role',
    `Demo Cases Completed (/${DEMO_CASE_IDS.length})`,
    'Demo Avg Score (%)',
    'Upgrade Requested',
    'Days Inactive',
    'Last Active',
  ];

  const leadValues = [
    leadHeader,
    ...payload.leadRows.map((r) => [
      safeSheetText(r.profile.fullName),
      safeSheetText(r.profile.email),
      safeSheetText(r.profile.mobileNumber || ''),
      safeSheetText(r.profile.degree),
      safeSheetText(r.profile.graduationYear || ''),
      safeSheetText(r.profile.collegeName || ''),
      safeSheetText(r.profile.city || ''),
      safeSheetText(r.profile.cohort),
      safeSheetText(r.profile.targetRole),
      r.demoCompletedCount,
      r.demoAvgScore ?? '',
      safeSheetText(
        r.profile.requestedRole === 'student' && r.profile.approvalStatus === 'pending'
          ? 'Yes (Pending Approval)'
          : 'No'
      ),
      r.daysInactive,
      safeSheetText(r.lastActiveIso ? r.lastActiveIso.slice(0, 10) : ''),
    ]),
  ];

  const pendingHeader = [
    'Requested Role',
    'Full Name',
    'Email',
    'Mobile Number',
    'Degree',
    'College / University',
    'Graduation Year',
    'City',
    'Cohort',
    'Access Pass',
    'Submitted Date',
  ];

  const allPending = [
    ...payload.pendingStudents.map((u) => ({ role: 'Student', u })),
    ...payload.pendingAdmins.map((u) => ({ role: 'Admin', u })),
  ];

  const pendingValues = [
    pendingHeader,
    ...allPending.map(({ role, u }) => [
      safeSheetText(role),
      safeSheetText(u.fullName),
      safeSheetText(u.email),
      safeSheetText(u.mobileNumber || ''),
      safeSheetText(u.degree),
      safeSheetText(u.collegeName || ''),
      safeSheetText(u.graduationYear || ''),
      safeSheetText(u.city || ''),
      safeSheetText(u.cohort),
      safeSheetText(u.accessCode || ''),
      safeSheetText(u.createdAtIso ? u.createdAtIso.slice(0, 10) : ''),
    ]),
  ];

  const summaryValues = [
    ['Metric', 'Value'],
    ['Last Synced (UTC)', syncedAtIso.replace('T', ' ').slice(0, 19)],
    ['Approved Students', payload.studentRows.length],
    ['Free Demo Leads', payload.leadRows.length],
    ['Pending Approvals', allPending.length],
    ['Inactive Students (>=3d)', payload.studentRows.filter((r) => r.isInactive).length],
    [
      'Completed Students',
      payload.studentRows.filter((r) => r.review?.completionStatus === 'completed').length,
    ],
    [
      'Demo Completed Leads',
      payload.leadRows.filter((r) => r.demoCompletedCount >= DEMO_CASE_IDS.length).length,
    ],
  ];

  // Write raw values on untrusted data tabs (blocks formula injection completely)
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(meta.spreadsheetId)}/values:batchUpdate`,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [
          { range: "'Students'!A1", values: studentValues },
          { range: "'Demo Leads'!A1", values: leadValues },
          { range: "'Pending Approvals'!A1", values: pendingValues },
          { range: "'Summary'!A1", values: summaryValues },
        ],
      }),
    },
    cachedAccessToken
  );

  // Build live formula-driven Dashboard tab inside the Google Sheet itself
  const dashboardValues = [
    ['Arzon Vigilance Lab — Live Tracking Dashboard', '', '', ''],
    ['Metric', 'Live Value (Auto-Calculated)', 'Category', 'Notes'],
    ['Last Synced (UTC)', `='Summary'!B2`, 'System', 'Updated on every Admin Portal sync'],
    ['Approved Students', `=COUNTA('Students'!A2:A2000)`, 'Students', 'Enrolled active students'],
    ['Avg Student Completion (%)', `=IFERROR(ROUND(AVERAGE('Students'!J2:J2000),1),0)`, 'Students', 'Across enrolled students'],
    ['Completed Students', `=COUNTIF('Students'!P2:P2000,"completed")`, 'Students', 'Signed off by Trainer/Admin'],
    ['In Progress Students', `=COUNTIF('Students'!P2:P2000,"in_progress")`, 'Students', 'Active learners'],
    ['Reassessment Needed', `=COUNTIF('Students'!P2:P2000,"reassessment_needed")`, 'Students', 'Flagged for retry'],
    ['Inactive Students (≥ 3 Days)', `=COUNTIF('Students'!R2:R2000,">=3")`, 'Alerts', 'Send reminder from Admin Portal'],
    ['Free Demo Leads', `=COUNTA('Demo Leads'!A2:A2000)`, 'Leads', 'Signed up for 2-case preview'],
    ['Demo Completed Leads', `=COUNTIF('Demo Leads'!J2:J2000,">=${DEMO_CASE_IDS.length}")`, 'Leads', 'Ready to convert to Student'],
    ['Upgrade Requests (Demo → Student)', `=COUNTIF('Demo Leads'!L2:L2000,"Yes*")`, 'Leads', 'Waiting in Approvals queue'],
    ['Pending Student / Admin Approvals', `=COUNTA('Pending Approvals'!A2:A2000)`, 'Approvals', 'Students: Admin · Admins: Super Admin'],
  ];

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(meta.spreadsheetId)}/values:batchUpdate`,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [{ range: "'Dashboard'!A1", values: dashboardValues }],
      }),
    },
    cachedAccessToken
  );

  // Best-effort dark header styling for a clean executive look
  const styleRequests: Array<Record<string, unknown>> = [];
  for (const tab of ALL_MANAGED_TABS) {
    const sheetId = refreshedMeta.sheetIds[tab];
    if (typeof sheetId !== 'number') continue;
    styleRequests.push({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: tab === 'Dashboard' ? 1 : 0,
          endRowIndex: tab === 'Dashboard' ? 2 : 1,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0.08, green: 0.11, blue: 0.16 },
            textFormat: {
              bold: true,
              foregroundColor: { red: 0.95, green: 0.96, blue: 0.98 },
            },
          },
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat)',
      },
    });
  }
  const dashId = refreshedMeta.sheetIds['Dashboard'];
  if (typeof dashId === 'number') {
    styleRequests.push({
      repeatCell: {
        range: { sheetId: dashId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 4 },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0.06, green: 0.18, blue: 0.25 },
            textFormat: {
              bold: true,
              fontSize: 13,
              foregroundColor: { red: 0.49, green: 0.83, blue: 0.99 },
            },
          },
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat)',
      },
    });
  }
  if (styleRequests.length > 0) {
    await sheetsFetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(meta.spreadsheetId)}:batchUpdate`,
      { method: 'POST', body: JSON.stringify({ requests: styleRequests }) },
      cachedAccessToken
    ).catch(() => {});
  }

  saveStoredSheetsMeta({
    spreadsheetId: meta.spreadsheetId,
    spreadsheetTitle: meta.spreadsheetTitle,
    spreadsheetUrl: meta.spreadsheetUrl,
    lastSyncedAtIso: syncedAtIso,
  });

  return {
    spreadsheetId: meta.spreadsheetId,
    spreadsheetTitle: meta.spreadsheetTitle,
    spreadsheetUrl: meta.spreadsheetUrl,
    syncedAtIso,
    counts: {
      students: payload.studentRows.length,
      leads: payload.leadRows.length,
      pending: allPending.length,
    },
  };
}

function parseTable(values: unknown): SheetRowRecord {
  if (!Array.isArray(values) || values.length === 0) {
    return { headers: [], rows: [] };
  }
  const headers = (Array.isArray(values[0]) ? values[0] : []).map((v) => String(v ?? ''));
  const rows = values.slice(1).map((r) => {
    const arr = Array.isArray(r) ? r : [];
    return headers.map((_, idx) => String(arr[idx] ?? ''));
  });
  return { headers, rows };
}

export async function readPortalDataFromSheet(
  spreadsheetId: string
): Promise<SheetDashboardSnapshot> {
  ensureAuthListener();
  if (!cachedAccessToken) throw new Error('SHEETS_AUTH_EXPIRED');

  const meta = await inspectSpreadsheet(spreadsheetId);
  const rangesToFetch: string[] = [];
  if (meta.existingTabs.includes('Students')) rangesToFetch.push("'Students'!A1:Z2000");
  if (meta.existingTabs.includes('Demo Leads')) rangesToFetch.push("'Demo Leads'!A1:Z2000");
  if (meta.existingTabs.includes('Pending Approvals')) rangesToFetch.push("'Pending Approvals'!A1:Z2000");
  if (meta.existingTabs.includes('Summary')) rangesToFetch.push("'Summary'!A1:B20");

  let valueRanges: Array<{ range?: string; values?: unknown[][] }> = [];
  if (rangesToFetch.length > 0) {
    const q = rangesToFetch.map((r) => `ranges=${encodeURIComponent(r)}`).join('&');
    const res = await sheetsFetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(meta.spreadsheetId)}/values:batchGet?${q}`,
      { method: 'GET' },
      cachedAccessToken
    );
    const body = (await res.json()) as {
      valueRanges?: Array<{ range?: string; values?: unknown[][] }>;
    };
    valueRanges = body.valueRanges || [];
  }

  const findTab = (tabName: string): SheetRowRecord => {
    const hit = valueRanges.find((vr) =>
      String(vr.range || '').replace(/'/g, '').startsWith(`${tabName}!`)
    );
    return parseTable(hit?.values);
  };

  const students = findTab('Students');
  const leads = findTab('Demo Leads');
  const pending = findTab('Pending Approvals');
  const summary = findTab('Summary');

  const syncedRow = summary.rows.find((r) => r[0]?.toLowerCase().includes('last synced'));
  const lastSyncedLabel = syncedRow?.[1] || 'Not synced yet';

  const colIndex = (tbl: SheetRowRecord, match: string) =>
    tbl.headers.findIndex((h) => h.toLowerCase().includes(match));

  const pctIdx = colIndex(students, 'completion');
  const statusIdx = colIndex(students, 'program status');
  const inactiveIdx = colIndex(students, 'days inactive');
  const cohortIdx = colIndex(students, 'cohort');

  let completed = 0;
  let inProgress = 0;
  let reassessmentNeeded = 0;
  let inactive = 0;
  let pctSum = 0;
  let pctCount = 0;
  const cohortCounts: Record<string, number> = {};

  for (const row of students.rows) {
    const st = (statusIdx >= 0 ? row[statusIdx] : '').toLowerCase().trim();
    if (st === 'completed') completed += 1;
    else if (st === 'reassessment_needed') reassessmentNeeded += 1;
    else inProgress += 1;

    const days = inactiveIdx >= 0 ? Number(row[inactiveIdx]) : NaN;
    if (Number.isFinite(days) && days >= 3 && st !== 'completed') inactive += 1;

    const pct = pctIdx >= 0 ? Number(row[pctIdx]) : NaN;
    if (Number.isFinite(pct)) {
      pctSum += pct;
      pctCount += 1;
    }

    const cohort = (cohortIdx >= 0 ? row[cohortIdx] : '').trim() || 'Unassigned';
    cohortCounts[cohort] = (cohortCounts[cohort] || 0) + 1;
  }

  const demoCompIdx = colIndex(leads, 'demo cases completed');
  const upgradeIdx = colIndex(leads, 'upgrade requested');
  let demoCompletedLeads = 0;
  let upgradeRequestedLeads = 0;
  for (const row of leads.rows) {
    const dc = demoCompIdx >= 0 ? Number(row[demoCompIdx]) : 0;
    if (Number.isFinite(dc) && dc >= DEMO_CASE_IDS.length) demoCompletedLeads += 1;
    const up = (upgradeIdx >= 0 ? row[upgradeIdx] : '').toLowerCase();
    if (up.startsWith('yes')) upgradeRequestedLeads += 1;
  }

  const cohorts = Object.entries(cohortCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const fetchedAtIso = new Date().toISOString();

  return {
    spreadsheetId: meta.spreadsheetId,
    spreadsheetTitle: meta.spreadsheetTitle,
    spreadsheetUrl: meta.spreadsheetUrl,
    fetchedAtIso,
    lastSyncedLabel,
    existingTabs: meta.existingTabs,
    students,
    leads,
    pending,
    kpis: {
      students: students.rows.length,
      leads: leads.rows.length,
      pending: pending.rows.length,
      completed,
      inProgress,
      reassessmentNeeded,
      inactive,
      avgCompletionPct: pctCount > 0 ? Math.round(pctSum / pctCount) : 0,
      demoCompletedLeads,
      upgradeRequestedLeads,
    },
    cohorts,
  };
}
