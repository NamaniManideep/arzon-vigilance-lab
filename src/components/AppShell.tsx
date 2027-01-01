import React, { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  Gamepad2,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Pencil,
  Shield,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { TRANSPARENCY_DISCLAIMER } from '../data/curriculum';
import type { AppView, DegreeType } from '../types/pv';
import { ArzonBrandLockup } from './ArzonBrand';
import { ScrollProgressBar, ScrollToTopButton } from './ScrollReveal';

interface AppShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  breadcrumb: string;
  topAction?: React.ReactNode;
  onOpenBreak?: () => void;
  breakDisabled?: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'library', label: 'ICSR Workbench', icon: ClipboardCheck },
  { id: 'literature', label: 'Literature Desk', icon: BookOpen },
  { id: 'ops', label: 'PV Ops & Quality', icon: FileSpreadsheet },
  { id: 'assessment', label: 'Exam & Signal Lab', icon: Award },
  { id: 'guide', label: 'Platform Guide', icon: Compass },
  { id: 'admin', label: 'Admin Portal', icon: Shield, adminOnly: true },
];

export function AppShell({ activeView, onNavigate, breadcrumb, topAction, onOpenBreak, breakDisabled, children }: AppShellProps) {
  const { profile, isSuperAdmin, isOrgAdmin, isLead, updateProfileFields, signOut } = useAuth();
  const {
    saveStatus,
    reminders,
    unreadReminderCount,
    markReminderRead,
    isProject2Unlocked,
    isProject3Unlocked,
  } = useWorkspace();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editDegree, setEditDegree] = useState<DegreeType>('B.Pharm');
  const [editCollege, setEditCollege] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editDeptTitle, setEditDeptTitle] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  useEffect(() => {
    if (!inboxOpen && !profileModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (inboxOpen) setInboxOpen(false);
      if (profileModalOpen && !profileSaving) setProfileModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inboxOpen, profileModalOpen, profileSaving]);

  const openProfileModal = () => {
    setEditFullName(profile?.fullName || '');
    setEditMobile(profile?.mobileNumber || '');
    setEditDegree(profile?.degree || 'B.Pharm');
    setEditCollege(profile?.collegeName || '');
    setEditCity(profile?.city || '');
    setEditDeptTitle(profile?.departmentTitle || '');
    setProfileError('');
    setProfileSuccess('');
    setProfileModalOpen(true);
    setMobileOpen(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = editFullName.trim();
    if (trimmedName.length < 2) {
      setProfileError('Please enter your full name (at least 2 characters).');
      return;
    }
    const digits = editMobile.replace(/\D/g, '');
    if (editMobile.trim() && (digits.length < 7 || digits.length > 15)) {
      setProfileError('Please enter a valid mobile number (7 to 15 digits) or leave it blank.');
      return;
    }
    setProfileSaving(true);
    setProfileError('');
    setProfileSuccess('');
    try {
      await updateProfileFields({
        fullName: trimmedName,
        mobileNumber: editMobile.trim(),
        ...(isOrgAdmin
          ? {
              departmentTitle: editDeptTitle,
              city: editCity,
            }
          : {
              degree: editDegree,
              collegeName: editCollege,
              city: editCity,
            }),
      });
      setProfileSuccess('Profile saved! Your full name is now updated across the portal.');
      window.setTimeout(() => {
        setProfileModalOpen(false);
        setProfileSuccess('');
      }, 900);
    } catch (err) {
      setProfileError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save your profile right now. Please try again.'
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (item.adminOnly) return isOrgAdmin;
    return true;
  });

  const isNavLocked = (id: AppView) =>
    (isLead && (id === 'literature' || id === 'ops' || id === 'assessment')) ||
    (id === 'literature' && !isProject2Unlocked) ||
    (id === 'ops' && !isProject3Unlocked);

  const initials = (profile?.fullName || 'U')
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const roleLabel = isSuperAdmin
    ? 'Super Admin'
    : isOrgAdmin
    ? 'Admin'
    : isLead
    ? 'Free Demo (Lead)'
    : profile?.degree;

  return (
    <div className="min-h-screen bg-[#0F1114] text-[#F3F6FA] flex">
      <ScrollProgressBar />

      {/* Desktop Left Navigation Rail (Obsidian Deep Carbon) */}
      <aside className="no-print hidden lg:flex flex-col w-[248px] shrink-0 bg-[#0B0D10] border-r border-white/[0.08] sticky top-0 h-screen">
        <div className="h-20 px-5 flex items-center border-b border-white/[0.08]">
          <ArzonBrandLockup theme="dark" fullWallpaper compact />
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              activeView === item.id || (item.id === 'library' && activeView === 'icsr');
            const locked = isNavLocked(item.id);
            const showDivider = item.id === 'admin' && isOrgAdmin;
            return (
              <React.Fragment key={item.id}>
                {showDivider && (
                  <div className="pt-3 pb-1 px-3">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#7A8597]">
                      Admin &amp; Mentoring
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`btn-tactile w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap border ${
                    active
                      ? 'bg-[#38BDF8]/12 text-[#38BDF8] border-[#38BDF8]/30'
                      : locked
                      ? 'bg-transparent border-transparent text-[#64748B] hover:bg-white/[0.04] hover:text-[#A3ADBC]'
                      : 'bg-transparent border-transparent text-[#A3ADBC] hover:bg-white/[0.05] hover:text-[#F3F6FA]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate flex-1 text-left">{item.label}</span>
                  {locked && <Lock className="w-3.5 h-3.5 text-[#7A8597] shrink-0" />}
                </button>
              </React.Fragment>
            );
          })}
          {onOpenBreak && (
            <button
              type="button"
              onClick={onOpenBreak}
              disabled={breakDisabled}
              className="btn-tactile w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap border bg-transparent border-transparent text-[#6EE7B7] hover:bg-[#10B981]/10 hover:border-[#34D399]/30 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Gamepad2 className="w-4 h-4 shrink-0" />
              <span className="truncate flex-1 text-left">Brain Break</span>
            </button>
          )}
        </nav>

        <div className="px-4 py-3.5 border-t border-white/[0.08] text-[11px] text-[#7A8597] leading-relaxed flex items-start gap-2">
          <ShieldAlert className="w-3.5 h-3.5 text-[#38BDF8]/70 shrink-0 mt-0.5" />
          <span>Synthetic training workspace · Non-production</span>
        </div>

        <div className="p-3 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={openProfileModal}
            className="btn-tactile group w-full flex items-center gap-2.5 px-2 py-2 mb-2 rounded-lg text-left hover:bg-white/[0.06] border border-transparent hover:border-white/[0.08] cursor-pointer"
            title="Edit full name and profile"
          >
            <div className="w-8 h-8 rounded-full bg-[#1E232B] border border-[#38BDF8]/30 text-[#38BDF8] text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#F3F6FA] truncate">{profile?.fullName}</p>
              <p className="text-[11px] text-[#7A8597] truncate">
                {roleLabel} · {profile?.cohort?.slice(0, 18)}
              </p>
            </div>
            <Pencil className="w-3.5 h-3.5 text-[#7A8597] group-hover:text-[#38BDF8] shrink-0" />
          </button>
          <button
            type="button"
            onClick={signOut}
            className="btn-tactile w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#A3ADBC] hover:text-[#F3F6FA] hover:bg-white/[0.06] rounded-lg cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-[#0B0D10] border-r border-white/[0.1] text-[#F3F6FA] flex flex-col h-full">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.08]">
              <ArzonBrandLockup theme="dark" fullWallpaper compact />
              <button type="button" onClick={() => setMobileOpen(false)} className="text-[#A3ADBC] hover:text-[#F3F6FA] p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active =
                  activeView === item.id || (item.id === 'library' && activeView === 'icsr');
                const locked = isNavLocked(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileOpen(false);
                    }}
                    className={`btn-tactile w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium border ${
                      active
                        ? 'bg-[#38BDF8]/12 text-[#38BDF8] border-[#38BDF8]/30'
                        : locked
                        ? 'border-transparent text-[#64748B] hover:bg-white/[0.04]'
                        : 'border-transparent text-[#A3ADBC] hover:bg-white/[0.05] hover:text-[#F3F6FA]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate flex-1 text-left">{item.label}</span>
                    {locked && <Lock className="w-3.5 h-3.5 text-[#7A8597] shrink-0" />}
                  </button>
                );
              })}
              {onOpenBreak && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenBreak();
                    setMobileOpen(false);
                  }}
                  disabled={breakDisabled}
                  className="btn-tactile w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium border border-transparent text-[#6EE7B7] hover:bg-[#10B981]/10 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Gamepad2 className="w-4 h-4 shrink-0" />
                  <span className="truncate flex-1 text-left">Brain Break</span>
                </button>
              )}
            </nav>
            <div className="p-3 border-t border-white/[0.08] space-y-2">
              <button
                type="button"
                onClick={openProfileModal}
                className="btn-tactile w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-left hover:bg-white/[0.06] cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-[#1E232B] border border-[#38BDF8]/30 text-[#38BDF8] text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#F3F6FA] truncate">{profile?.fullName}</p>
                  <p className="text-[11px] text-[#7A8597] truncate">Edit full name</p>
                </div>
                <Pencil className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
              </button>
              <button
                type="button"
                onClick={signOut}
                className="btn-tactile w-full flex items-center justify-center gap-2 px-3 py-2 text-xs text-[#A3ADBC] hover:bg-white/[0.06] rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 bg-[#0F1114]/90 backdrop-blur-md border-b border-white/[0.08] px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="btn-tactile lg:hidden p-1.5 text-[#A3ADBC] hover:text-[#F3F6FA] rounded-md hover:bg-white/[0.06]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-medium text-[#A3ADBC] truncate">
              <span>Workbench</span>
              <span className="mx-2 text-[#475569]">/</span>
              <span className="text-[#F3F6FA] font-semibold">{breadcrumb}</span>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {saveStatus && (
              <span className="inline-flex items-center text-[11px] sm:text-xs font-medium text-[#34D399] whitespace-nowrap max-w-[110px] sm:max-w-none truncate">
                {saveStatus}
              </span>
            )}
            {onOpenBreak && (
              <button
                type="button"
                onClick={onOpenBreak}
                disabled={breakDisabled}
                className="btn-tactile inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#6EE7B7] hover:text-white bg-[#16191F] border border-[#2A303B] rounded-lg hover:border-[#34D399]/50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                aria-label="Take a quick break game"
                title={breakDisabled ? 'Unavailable during an active timed exam' : 'Take a quick break (Signal Bloom)'}
              >
                <Gamepad2 className="w-4 h-4" />
                <span className="hidden sm:inline">Break</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setInboxOpen(true)}
              className="btn-tactile relative p-2 text-[#A3ADBC] hover:text-[#F3F6FA] bg-[#16191F] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/40 cursor-pointer"
              aria-label="Open reminders inbox"
            >
              <Bell className="w-4 h-4" />
              {unreadReminderCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FB7185] text-[#08111A] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadReminderCount}
                </span>
              )}
            </button>
            {topAction}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-7 min-w-0">
          <div key={activeView} className="view-enter">
            {children}
          </div>
        </main>

        <footer className="no-print px-4 lg:px-7 py-4 border-t border-white/[0.07] text-[11px] text-[#7A8597]">
          {TRANSPARENCY_DISCLAIMER}
        </footer>
      </div>

      {/* Reminders Inbox Modal */}
      {inboxOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-[#16191F] border border-[#2A303B] rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#F3F6FA]">Reminders &amp; Mentor Messages</h3>
                <p className="text-[11px] text-[#7A8597]">
                  {unreadReminderCount > 0 ? `${unreadReminderCount} unread` : 'All caught up'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInboxOpen(false)}
                className="p-1 text-[#A3ADBC] hover:text-[#F3F6FA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto divide-y divide-white/[0.06]">
              {reminders.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#7A8597]">
                  No reminders from your Admin or mentor yet. Keep up the great progress!
                </div>
              ) : (
                reminders.map((rem) => (
                  <div
                    key={rem.id}
                    className={`p-4 space-y-2 ${rem.status === 'unread' ? 'bg-[#38BDF8]/8' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#38BDF8]">
                        {rem.senderName} ({rem.senderRole === 'admin' ? 'Admin' : 'Mentor'}) ·{' '}
                        <span className="capitalize">{rem.category}</span>
                      </span>
                      <span className="font-mono text-[#7A8597] tabular-nums">
                        {rem.createdAtIso ? rem.createdAtIso.slice(0, 10) : ''}
                      </span>
                    </div>
                    <p className="text-xs text-[#F3F6FA] leading-relaxed">{rem.message}</p>
                    {rem.status === 'unread' ? (
                      <button
                        type="button"
                        onClick={() => markReminderRead(rem.id)}
                        className="btn-tactile inline-flex items-center gap-1 text-[11px] font-semibold text-[#34D399] hover:text-[#6EE7B7] cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark as read
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#7A8597]">Read</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Full Name & Profile Modal */}
      {profileModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          onClick={() => !profileSaving && setProfileModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#16191F] border border-[#2A303B] rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="p-5 border-b border-white/[0.08] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#F3F6FA]">Edit Profile</h3>
                <p className="text-xs text-[#7A8597]">
                  Update your full name so it displays properly across the portal
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                disabled={profileSaving}
                className="p-1 text-[#A3ADBC] hover:text-[#F3F6FA] cursor-pointer"
                aria-label="Close edit profile"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-5 space-y-4">
              <div>
                <label htmlFor="edit-full-name" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Full Name <span className="text-[#FB7185]">*</span>
                </label>
                <input
                  id="edit-full-name"
                  type="text"
                  minLength={2}
                  maxLength={120}
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  placeholder="e.g., Manideep Namani"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#2A303B] rounded-lg bg-[#0F1114] text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Verified Email</label>
                <div className="w-full px-3.5 py-2 text-xs border border-[#2A303B] rounded-lg bg-[#0B0D10] text-[#94A3B8] truncate">
                  {profile?.email}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="edit-mobile" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Mobile Number
                  </label>
                  <input
                    id="edit-mobile"
                    type="tel"
                    value={editMobile}
                    onChange={(e) => setEditMobile(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 text-xs border border-[#2A303B] rounded-lg bg-[#0F1114] text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none tabular-nums"
                  />
                </div>
                {isOrgAdmin ? (
                  <div>
                    <label htmlFor="edit-dept" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                      Role Title
                    </label>
                    <input
                      id="edit-dept"
                      type="text"
                      maxLength={100}
                      value={editDeptTitle}
                      onChange={(e) => setEditDeptTitle(e.target.value)}
                      placeholder="PV Trainer / Admin"
                      className="w-full px-3 py-2 text-xs border border-[#2A303B] rounded-lg bg-[#0F1114] text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="edit-degree" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                      Qualification
                    </label>
                    <select
                      id="edit-degree"
                      value={editDegree}
                      onChange={(e) => setEditDegree(e.target.value as DegreeType)}
                      className="w-full px-3 py-2 text-xs border border-[#2A303B] rounded-lg bg-[#0F1114] text-[#F3F6FA] focus:border-[#38BDF8] focus:outline-none"
                    >
                      <option value="B.Pharm">B.Pharm</option>
                      <option value="M.Pharm">M.Pharm</option>
                      <option value="Pharm.D">Pharm.D</option>
                      <option value="Life Sciences">Life Sciences</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {!isOrgAdmin && (
                  <div>
                    <label htmlFor="edit-college" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                      College / University
                    </label>
                    <input
                      id="edit-college"
                      type="text"
                      maxLength={140}
                      value={editCollege}
                      onChange={(e) => setEditCollege(e.target.value)}
                      placeholder="e.g., Osmania University"
                      className="w-full px-3 py-2 text-xs border border-[#2A303B] rounded-lg bg-[#0F1114] text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
                    />
                  </div>
                )}
                <div className={isOrgAdmin ? 'sm:col-span-2' : ''}>
                  <label htmlFor="edit-city" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    City
                  </label>
                  <input
                    id="edit-city"
                    type="text"
                    maxLength={80}
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    placeholder="e.g., Hyderabad"
                    className="w-full px-3 py-2 text-xs border border-[#2A303B] rounded-lg bg-[#0F1114] text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
                  />
                </div>
              </div>

              {profileError && (
                <p className="text-xs text-[#FB7185] bg-[#F43F5E]/10 border border-[#F43F5E]/30 rounded-lg px-3 py-2">
                  {profileError}
                </p>
              )}
              {profileSuccess && (
                <p className="text-xs text-[#34D399] bg-[#10B981]/10 border border-[#34D399]/30 rounded-lg px-3 py-2">
                  {profileSuccess}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  disabled={profileSaving}
                  className="btn-tactile px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F3F6FA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="btn-tactile px-4 py-2 text-xs font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] disabled:opacity-60 cursor-pointer"
                >
                  {profileSaving ? 'Saving...' : 'Save Full Name'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ScrollToTopButton />
    </div>
  );
}
