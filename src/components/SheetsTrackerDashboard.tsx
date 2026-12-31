import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  Plus,
  RefreshCw,
  Search,
  Unlink,
} from 'lucide-react';
import { GoogleBrandIcon } from './BrandIcons';
import {
  clearSheetsToken,
  connectGoogleSheets,
  createPortalSpreadsheet,
  extractSpreadsheetId,
  getSheetsConnectionState,
  inspectSpreadsheet,
  loadStoredSheetsMeta,
  readPortalDataFromSheet,
  saveStoredSheetsMeta,
  syncPortalDataToSheet,
  type SheetDashboardSnapshot,
  type StoredSheetsMeta,
} from '../lib/googleSheets';
import type { StudentCohortRow } from '../lib/adminOps';
import type { UserProfile } from '../types/pv';

interface SheetsTrackerDashboardProps {
  studentRows: StudentCohortRow[];
  leadRows: StudentCohortRow[];
  pendingStudents: UserProfile[];
  pendingAdmins: UserProfile[];
  onToast: (msg: string) => void;
}

type ExplorerTab = 'students' | 'leads' | 'pending';
type ConfirmPlan =
  | null
  | { mode: 'create' }
  | { mode: 'sync'; spreadsheetId: string; spreadsheetTitle: string };

export function SheetsTrackerDashboard({
  studentRows,
  leadRows,
  pendingStudents,
  pendingAdmins,
  onToast,
}: SheetsTrackerDashboardProps) {
  const [connected, setConnected] = useState(false);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [savedMeta, setSavedMeta] = useState<StoredSheetsMeta | null>(() => loadStoredSheetsMeta());
  const [snapshot, setSnapshot] = useState<SheetDashboardSnapshot | null>(null);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [sheetInput, setSheetInput] = useState(() => loadStoredSheetsMeta()?.spreadsheetId || '');
  const [confirmPlan, setConfirmPlan] = useState<ConfirmPlan>(null);
  const [newSheetTitle, setNewSheetTitle] = useState('Arzon Vigilance Lab — Live Tracker & Backup');
  const [explorerTab, setExplorerTab] = useState<ExplorerTab>('students');
  const [search, setSearch] = useState('');

  const pendingTotal = pendingStudents.length + pendingAdmins.length;

  useEffect(() => {
    const state = getSheetsConnectionState();
    setConnected(state.connected);
    setAccountEmail(state.email);
  }, []);

  const loadSnapshot = useCallback(async (spreadsheetId: string) => {
    setLoadingSheet(true);
    setErrorMsg('');
    try {
      const data = await readPortalDataFromSheet(spreadsheetId);
      setSnapshot(data);
      const nextMeta: StoredSheetsMeta = {
        spreadsheetId: data.spreadsheetId,
        spreadsheetTitle: data.spreadsheetTitle,
        spreadsheetUrl: data.spreadsheetUrl,
        lastSyncedAtIso: loadStoredSheetsMeta()?.lastSyncedAtIso,
      };
      setSavedMeta(nextMeta);
    } catch (err) {
      if (err instanceof Error && err.message === 'SHEETS_AUTH_EXPIRED') {
        setConnected(false);
        setAccountEmail(null);
        setSnapshot(null);
        setErrorMsg('Your Google Sheets session expired. Please reconnect with Google.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to read spreadsheet data.');
      }
    } finally {
      setLoadingSheet(false);
    }
  }, []);

  useEffect(() => {
    if (connected && savedMeta?.spreadsheetId && !snapshot && !loadingSheet) {
      void loadSnapshot(savedMeta.spreadsheetId);
    }
  }, [connected, savedMeta?.spreadsheetId, snapshot, loadingSheet, loadSnapshot]);

  const handleConnect = async () => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await connectGoogleSheets();
      setConnected(true);
      setAccountEmail(res.email);
      setStatusMsg(`Connected to Google Sheets as ${res.email}.`);
      if (savedMeta?.spreadsheetId) {
        await loadSnapshot(savedMeta.spreadsheetId);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to connect Google Sheets.';
      setErrorMsg(
        msg.includes('popup')
          ? 'Sign-in pop-up was closed or blocked. Please allow pop-ups and try again.'
          : msg
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = () => {
    clearSheetsToken();
    setConnected(false);
    setAccountEmail(null);
    setSnapshot(null);
    setConfirmPlan(null);
    setStatusMsg('Disconnected Google Sheets session.');
  };

  const handlePrepareLinkExisting = async () => {
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setErrorMsg('Please paste a valid Google Sheets URL or Spreadsheet ID.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const info = await inspectSpreadsheet(id);
      setConfirmPlan({
        mode: 'sync',
        spreadsheetId: info.spreadsheetId,
        spreadsheetTitle: info.spreadsheetTitle,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'SHEETS_AUTH_EXPIRED') {
        setConnected(false);
        setAccountEmail(null);
        setErrorMsg('Your Google Sheets session expired. Please reconnect with Google.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to inspect that Google Sheet.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleOpenExistingReadOnly = async () => {
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setErrorMsg('Please paste a valid Google Sheets URL or Spreadsheet ID.');
      return;
    }
    await loadSnapshot(id);
  };

  const handleExecuteConfirm = async () => {
    if (!confirmPlan) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const cleanTitle =
        newSheetTitle.trim().slice(0, 120) || 'Arzon Vigilance Lab — Live Tracker & Backup';
      const targetId =
        confirmPlan.mode === 'create'
          ? (await createPortalSpreadsheet(cleanTitle)).spreadsheetId
          : confirmPlan.spreadsheetId;

      const syncRes = await syncPortalDataToSheet({
        spreadsheetId: targetId,
        studentRows,
        leadRows,
        pendingStudents,
        pendingAdmins,
      });

      const nextMeta: StoredSheetsMeta = {
        spreadsheetId: syncRes.spreadsheetId,
        spreadsheetTitle: syncRes.spreadsheetTitle,
        spreadsheetUrl: syncRes.spreadsheetUrl,
        lastSyncedAtIso: syncRes.syncedAtIso,
      };
      setSavedMeta(nextMeta);
      setSheetInput(syncRes.spreadsheetId);
      setConfirmPlan(null);

      await loadSnapshot(syncRes.spreadsheetId);
      const msg =
        confirmPlan.mode === 'create'
          ? `Created "${syncRes.spreadsheetTitle}" and synced ${syncRes.counts.students} student(s), ${syncRes.counts.leads} lead(s), and ${syncRes.counts.pending} pending approval(s).`
          : `Synced ${syncRes.counts.students} student(s), ${syncRes.counts.leads} lead(s), and ${syncRes.counts.pending} pending approval(s) to Google Sheets.`;
      setStatusMsg(msg);
      onToast(msg);
    } catch (err) {
      if (err instanceof Error && err.message === 'SHEETS_AUTH_EXPIRED') {
        setConnected(false);
        setAccountEmail(null);
        setConfirmPlan(null);
        setErrorMsg('Your Google Sheets session expired. Please reconnect with Google.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Google Sheets sync failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUnlink = () => {
    saveStoredSheetsMeta(null);
    setSavedMeta(null);
    setSnapshot(null);
    setSheetInput('');
    setConfirmPlan(null);
    setStatusMsg('Unlinked sheet from this browser (the spreadsheet itself was not deleted).');
  };

  const activeTable = useMemo(() => {
    if (!snapshot) return { headers: [] as string[], rows: [] as string[][] };
    if (explorerTab === 'leads') return snapshot.leads;
    if (explorerTab === 'pending') return snapshot.pending;
    return snapshot.students;
  }, [snapshot, explorerTab]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeTable.rows;
    return activeTable.rows.filter((row) => row.some((cell) => cell.toLowerCase().includes(q)));
  }, [activeTable.rows, search]);

  const driftCount = useMemo(() => {
    if (!snapshot) return 0;
    return (
      Math.abs(studentRows.length - snapshot.kpis.students) +
      Math.abs(leadRows.length - snapshot.kpis.leads) +
      Math.abs(pendingTotal - snapshot.kpis.pending)
    );
  }, [snapshot, studentRows.length, leadRows.length, pendingTotal]);

  const statusBars = useMemo(() => {
    if (!snapshot) return [];
    const total = Math.max(1, snapshot.kpis.students);
    return [
      { label: 'Completed', count: snapshot.kpis.completed, pct: Math.round((snapshot.kpis.completed / total) * 100), color: 'bg-[#34D399]' },
      { label: 'In Progress', count: snapshot.kpis.inProgress, pct: Math.round((snapshot.kpis.inProgress / total) * 100), color: 'bg-[#38BDF8]' },
      { label: 'Reassessment Needed', count: snapshot.kpis.reassessmentNeeded, pct: Math.round((snapshot.kpis.reassessmentNeeded / total) * 100), color: 'bg-[#FBBF24]' },
    ];
  }, [snapshot]);

  return (
    <div className="space-y-5">
      {/* Top Status & Connection Card */}
      <div className="bg-[#16191F] border border-[#2A303B] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#34D399]/12 border border-[#34D399]/35 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-[#34D399]" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#F3F6FA]">
                Google Sheets Live Tracker Dashboard
              </h2>
              <p className="text-xs text-[#A3ADBC] mt-0.5 leading-relaxed max-w-2xl">
                Create a formatted backup spreadsheet with an auto-calculating <strong className="text-[#F3F6FA]">Dashboard</strong> tab in your Google account, sync live records, and inspect spreadsheet metrics right here.
              </p>
            </div>
          </div>

          {connected && (
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <span className="text-xs text-[#CBD5E1] px-3 py-1.5 rounded-lg bg-[#0F1114] border border-[#2A303B]">
                Connected: <strong className="text-[#34D399]">{accountEmail}</strong>
              </span>
              <button
                type="button"
                onClick={handleDisconnect}
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#A3ADBC] hover:text-[#FB7185] bg-[#0F1114] border border-[#2A303B] rounded-lg cursor-pointer"
              >
                <Unlink className="w-3.5 h-3.5" />
                Disconnect
              </button>
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="flex items-start gap-2.5 text-xs text-[#D1FAE5] bg-[#10B981]/12 border border-[#34D399]/35 rounded-xl px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 text-xs text-[#FECDD3] bg-[#FB7185]/12 border border-[#FB7185]/35 rounded-xl px-3.5 py-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-[#FB7185] shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!connected ? (
          <div className="bg-[#0F1114] border border-[#2A303B] rounded-xl p-6 text-center space-y-4">
            <p className="text-sm font-medium text-[#F3F6FA]">
              Connect your Google account to create or track your spreadsheet
            </p>
            <p className="text-xs text-[#94A3B8] max-w-lg mx-auto leading-relaxed">
              Your access stays strictly in memory for this browser tab. Students and free demo leads are never asked for Google Sheets permission.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleConnect}
              className="btn-tactile mx-auto inline-flex items-center justify-center gap-3 px-5 py-2.5 rounded-lg bg-white hover:bg-[#F1F5F9] text-[#1F2937] border border-[#D1D5DB] text-sm font-medium shadow-sm cursor-pointer disabled:opacity-60"
            >
              <GoogleBrandIcon className="w-4 h-4 shrink-0" />
              {busy ? 'Connecting...' : 'Sign in with Google'}
            </button>
          </div>
        ) : confirmPlan ? (
          <div className="bg-[#0F1114] border border-[#FBBF24]/45 rounded-xl p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-[#F3F6FA]">
                  {confirmPlan.mode === 'create'
                    ? 'Create a new Google Sheet and sync all current portal records?'
                    : `Replace managed tabs in "${confirmPlan.spreadsheetTitle}"?`}
                </p>
                <p className="text-[#CBD5E1] leading-relaxed">
                  {confirmPlan.mode === 'create'
                    ? 'Choose a name below. This creates a new spreadsheet in your Google account with styled headers and live formula metrics across 5 tabs:'
                    : 'Updates only these 5 tabs (any other custom tabs in your sheet remain untouched):'}
                </p>
                {confirmPlan.mode === 'create' && (
                  <div className="pt-1.5 pb-1">
                    <label htmlFor="new-sheet-title" className="block text-[11px] font-medium text-[#CBD5E1] mb-1">
                      Google Sheet Name
                    </label>
                    <input
                      id="new-sheet-title"
                      type="text"
                      maxLength={120}
                      value={newSheetTitle}
                      onChange={(e) => setNewSheetTitle(e.target.value)}
                      placeholder="Arzon Vigilance Lab — Live Tracker & Backup"
                      className="w-full px-3 py-2 text-xs bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#34D399] focus:outline-none"
                    />
                  </div>
                )}
                <p className="font-mono text-[11px] text-[#7DD3FC]">
                  Dashboard (Live Formulas) · Students ({studentRows.length}) · Demo Leads ({leadRows.length}) · Pending Approvals ({pendingTotal}) · Summary
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmPlan(null)}
                className="btn-tactile px-3.5 py-2 text-xs text-[#CBD5E1] bg-[#16191F] border border-[#2A303B] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || (confirmPlan.mode === 'create' && !newSheetTitle.trim())}
                onClick={handleExecuteConfirm}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                {busy
                  ? 'Working...'
                  : confirmPlan.mode === 'create'
                  ? 'Confirm & Create Sheet'
                  : 'Confirm & Sync Sheet'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
            {/* Primary Actions: Create New or Sync Linked */}
            <div className="xl:col-span-6 bg-[#0F1114] border border-[#2A303B] rounded-xl p-4 flex flex-col justify-between gap-3">
              {savedMeta ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#7A8597]">Linked Google Sheet</p>
                      <p className="text-sm font-semibold text-[#F3F6FA] truncate mt-0.5">
                        {snapshot?.spreadsheetTitle || savedMeta.spreadsheetTitle}
                      </p>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5 tabular-nums">
                        Sheet synced: {snapshot?.lastSyncedLabel || (savedMeta.lastSyncedAtIso ? savedMeta.lastSyncedAtIso.replace('T', ' ').slice(0, 19) : 'Not synced yet')}
                      </p>
                    </div>
                    <a
                      href={snapshot?.spreadsheetUrl || savedMeta.spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#34D399] bg-[#16191F] border border-[#34D399]/35 rounded-lg hover:bg-[#34D399]/10 whitespace-nowrap shrink-0"
                    >
                      Open Sheet
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy || loadingSheet}
                      onClick={() =>
                        setConfirmPlan({
                          mode: 'sync',
                          spreadsheetId: savedMeta.spreadsheetId,
                          spreadsheetTitle: snapshot?.spreadsheetTitle || savedMeta.spreadsheetTitle,
                        })
                      }
                      className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Sync Portal → Sheet
                    </button>
                    <button
                      type="button"
                      disabled={busy || loadingSheet}
                      onClick={() => loadSnapshot(savedMeta.spreadsheetId)}
                      className="btn-tactile inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#38BDF8] bg-[#38BDF8]/10 border border-[#38BDF8]/35 rounded-lg hover:bg-[#38BDF8]/20 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingSheet ? 'animate-spin' : ''}`} />
                      Reload from Sheet
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmPlan({ mode: 'create' })}
                      className="btn-tactile inline-flex items-center gap-1 px-3 py-2 text-xs text-[#CBD5E1] bg-[#16191F] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/45 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      New Sheet
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleUnlink}
                      className="px-2 py-2 text-[11px] text-[#7A8597] hover:text-[#FB7185] cursor-pointer"
                    >
                      Unlink
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 h-full">
                  <div>
                    <p className="text-xs font-semibold text-[#F3F6FA]">No spreadsheet linked yet</p>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      Create a brand-new formatted workbook with a live Dashboard tab in one click.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmPlan({ mode: 'create' })}
                    className="btn-tactile inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#08111A] bg-[#34D399] rounded-lg hover:bg-[#6EE7B7] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Create New Spreadsheet &amp; Sync
                  </button>
                </div>
              )}
            </div>

            {/* Link or Inspect Existing Sheet */}
            <div className="xl:col-span-6 bg-[#0F1114] border border-[#2A303B] rounded-xl p-4 flex flex-col justify-between gap-2.5">
              <div>
                <label htmlFor="tracker-sheet-url" className="block text-xs font-semibold text-[#F3F6FA]">
                  Connect Existing Google Sheet (URL or ID)
                </label>
                <p className="text-[11px] text-[#7A8597] mt-0.5">
                  Load metrics directly from an existing sheet or push fresh portal data into it.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Link2 className="w-3.5 h-3.5 text-[#7A8597] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="tracker-sheet-url"
                    type="text"
                    value={sheetInput}
                    onChange={(e) => setSheetInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full pl-8 pr-3 py-2 text-xs bg-[#16191F] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#34D399] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={busy || loadingSheet || !sheetInput.trim()}
                  onClick={handleOpenExistingReadOnly}
                  className="btn-tactile px-3 py-2 text-xs font-medium text-[#CBD5E1] bg-[#16191F] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/50 cursor-pointer whitespace-nowrap disabled:opacity-45"
                >
                  Load Data
                </button>
                <button
                  type="button"
                  disabled={busy || loadingSheet || !sheetInput.trim()}
                  onClick={handlePrepareLinkExisting}
                  className="btn-tactile px-3 py-2 text-xs font-semibold text-[#38BDF8] bg-[#38BDF8]/10 border border-[#38BDF8]/35 rounded-lg hover:bg-[#38BDF8]/20 cursor-pointer whitespace-nowrap disabled:opacity-45"
                >
                  Sync Into Sheet
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Live Spreadsheet Metrics Dashboard */}
      {connected && loadingSheet && !snapshot && (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 rounded-xl bg-[#16191F] border border-[#2A303B] animate-pulse"
            />
          ))}
        </div>
      )}

      {connected && snapshot && (
        <>
          {/* Drift Status Bar */}
          <div
            className={`rounded-xl px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 border ${
              driftCount === 0
                ? 'bg-[#10B981]/10 border-[#34D399]/30 text-[#A7F3D0]'
                : 'bg-[#F59E0B]/10 border-[#FBBF24]/35 text-[#FDE68A]'
            }`}
          >
            <span className="inline-flex items-center gap-2 font-medium">
              {driftCount === 0 ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
                  Google Sheet counts match the live portal database.
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-[#FBBF24] shrink-0" />
                  Live portal counts differ from the Sheet by {driftCount} record{driftCount === 1 ? '' : 's'} — click Sync Portal → Sheet to refresh.
                </>
              )}
            </span>
            <span className="font-mono text-[11px] opacity-85">
              Tabs: {snapshot.existingTabs.join(' · ')}
            </span>
          </div>

          {/* KPI Strip Read Directly From Sheet */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 bg-[#16191F] border border-[#2A303B] rounded-xl divide-y xl:divide-y-0 xl:divide-x divide-[#2A303B]">
            <div className="p-4">
              <p className="text-xs text-[#A3ADBC]">Sheet Students</p>
              <p className="font-mono text-2xl font-semibold text-[#F3F6FA] tabular-nums mt-0.5">
                {snapshot.kpis.students}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#A3ADBC]">Avg Completion</p>
              <p className="font-mono text-2xl font-semibold text-[#38BDF8] tabular-nums mt-0.5">
                {snapshot.kpis.avgCompletionPct}%
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#A3ADBC]">Completed</p>
              <p className="font-mono text-2xl font-semibold text-[#34D399] tabular-nums mt-0.5">
                {snapshot.kpis.completed}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#A3ADBC]">Idle ≥ 3d</p>
              <p className={`font-mono text-2xl font-semibold tabular-nums mt-0.5 ${snapshot.kpis.inactive > 0 ? 'text-[#FB7185]' : 'text-[#34D399]'}`}>
                {snapshot.kpis.inactive}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#A3ADBC]">Demo Leads</p>
              <p className="font-mono text-2xl font-semibold text-[#34D399] tabular-nums mt-0.5">
                {snapshot.kpis.leads}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#A3ADBC]">Pending Approvals</p>
              <p className={`font-mono text-2xl font-semibold tabular-nums mt-0.5 ${snapshot.kpis.pending > 0 ? 'text-[#FBBF24]' : 'text-[#34D399]'}`}>
                {snapshot.kpis.pending}
              </p>
            </div>
          </div>

          {/* Visual Breakdowns from Sheet Data */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-5 space-y-3.5">
              <h3 className="text-xs font-semibold text-[#F3F6FA]">Student Status (from Sheet)</h3>
              <div className="space-y-3">
                {statusBars.map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#CBD5E1]">{item.label}</span>
                      <span className="font-mono text-[#F3F6FA] tabular-nums">
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-[#0F1114] rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-5 space-y-3.5">
              <h3 className="text-xs font-semibold text-[#F3F6FA]">Demo Lead Funnel (from Sheet)</h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between bg-[#0F1114] border border-white/[0.06] rounded-lg px-3.5 py-2.5">
                  <span className="text-[#CBD5E1]">Total Demo Leads</span>
                  <span className="font-mono font-semibold text-[#F3F6FA] tabular-nums">
                    {snapshot.kpis.leads}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-[#0F1114] border border-white/[0.06] rounded-lg px-3.5 py-2.5">
                  <span className="text-[#CBD5E1]">Completed Both Demo Cases</span>
                  <span className="font-mono font-semibold text-[#34D399] tabular-nums">
                    {snapshot.kpis.demoCompletedLeads}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-[#0F1114] border border-white/[0.06] rounded-lg px-3.5 py-2.5">
                  <span className="text-[#CBD5E1]">Requested Student Upgrade</span>
                  <span className="font-mono font-semibold text-[#FBBF24] tabular-nums">
                    {snapshot.kpis.upgradeRequestedLeads}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#16191F] border border-[#2A303B] rounded-xl p-5 space-y-3.5">
              <h3 className="text-xs font-semibold text-[#F3F6FA]">Cohorts (from Sheet)</h3>
              {snapshot.cohorts.length === 0 ? (
                <p className="text-xs text-[#7A8597]">No student rows in the Sheet yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {snapshot.cohorts.slice(0, 5).map((c) => {
                    const pct = Math.round((c.count / Math.max(1, snapshot.kpis.students)) * 100);
                    return (
                      <div key={c.name} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-[#CBD5E1] truncate">{c.name}</span>
                          <span className="font-mono text-[#F3F6FA] tabular-nums shrink-0">{c.count}</span>
                        </div>
                        <div className="h-1.5 bg-[#0F1114] rounded-full overflow-hidden">
                          <div className="h-full bg-[#38BDF8] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Searchable Live Sheet Table Explorer */}
          <div className="bg-[#16191F] border border-[#2A303B] rounded-xl overflow-hidden">
            <div className="p-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 bg-[#0F1114] border border-[#2A303B] p-1 rounded-lg w-fit">
                {(
                  [
                    { id: 'students', label: `Students (${snapshot.kpis.students})` },
                    { id: 'leads', label: `Demo Leads (${snapshot.kpis.leads})` },
                    { id: 'pending', label: `Pending (${snapshot.kpis.pending})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setExplorerTab(t.id)}
                    className={`btn-tactile px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                      explorerTab === t.id
                        ? 'bg-[#38BDF8] text-[#08111A]'
                        : 'text-[#A3ADBC] hover:text-[#F3F6FA]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#7A8597] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Sheet rows..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#0F1114] border border-[#2A303B] rounded-lg text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
            </div>

            {filteredRows.length === 0 ? (
              <p className="p-8 text-xs text-[#7A8597] text-center">
                {activeTable.rows.length === 0
                  ? 'No rows in this Google Sheet tab yet. Click Sync Portal → Sheet to populate it.'
                  : 'No rows match your search.'}
              </p>
            ) : (
              <div className="overflow-x-auto max-h-[420px]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#12151A] border-b border-white/[0.08] text-[#7A8597] sticky top-0">
                    <tr>
                      {activeTable.headers.slice(0, 10).map((h) => (
                        <th key={h} className="py-2.5 px-3 font-semibold whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#1E232B]/50">
                        {activeTable.headers.slice(0, 10).map((_, cIdx) => (
                          <td
                            key={cIdx}
                            className={`py-2.5 px-3 whitespace-nowrap ${
                              cIdx === 0 ? 'font-semibold text-[#F3F6FA]' : 'text-[#CBD5E1]'
                            }`}
                          >
                            {row[cIdx] || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
