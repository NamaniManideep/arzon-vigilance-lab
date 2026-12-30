import React, { useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Shield,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { TRANSPARENCY_DISCLAIMER } from '../data/curriculum';
import type { AppView } from '../types/pv';
import { ArzonBrandLockup } from './ArzonBrand';
import { ScrollProgressBar, ScrollToTopButton } from './ScrollReveal';

interface AppShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  breadcrumb: string;
  topAction?: React.ReactNode;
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

export function AppShell({ activeView, onNavigate, breadcrumb, topAction, children }: AppShellProps) {
  const { profile, isSuperAdmin, isOrgAdmin, isLead, signOut } = useAuth();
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
        </nav>

        <div className="px-4 py-3.5 border-t border-white/[0.08] text-[11px] text-[#7A8597] leading-relaxed flex items-start gap-2">
          <ShieldAlert className="w-3.5 h-3.5 text-[#38BDF8]/70 shrink-0 mt-0.5" />
          <span>Synthetic training workspace · Non-production</span>
        </div>

        <div className="p-3 border-t border-white/[0.08]">
          <div className="flex items-center gap-2.5 px-2 py-1.5 mb-2">
            <div className="w-8 h-8 rounded-full bg-[#1E232B] border border-[#38BDF8]/30 text-[#38BDF8] text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#F3F6FA] truncate">{profile?.fullName}</p>
              <p className="text-[11px] text-[#7A8597] truncate">
                {roleLabel} · {profile?.cohort?.slice(0, 18)}
              </p>
            </div>
          </div>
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
            <nav className="flex-1 p-3 space-y-1">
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
            </nav>
            <div className="p-3 border-t border-white/[0.08]">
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
        <header className="no-print sticky top-0 z-30 h-16 bg-[#0F1114]/90 backdrop-blur-md border-b border-white/[0.08] px-4 lg:px-6 flex items-center justify-between gap-4">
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
              <span className="hidden sm:inline text-xs font-medium text-[#34D399] whitespace-nowrap">
                {saveStatus}
              </span>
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

      <ScrollToTopButton />
    </div>
  );
}
