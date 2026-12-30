import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types/pv';
import { ArzonBrandLockup } from './ArzonBrand';
import { GoogleBrandIcon } from './BrandIcons';

type AuthMode = 'signin' | 'signup' | 'reset';

interface AuthAccessModalProps {
  open: boolean;
  initialPortal: UserRole;
  onClose: () => void;
}

export function AuthAccessModal({ open, initialPortal, onClose }: AuthAccessModalProps) {
  const {
    signingIn,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
  } = useAuth();

  const [portal, setPortal] = useState<UserRole>(initialPortal);
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPortal(initialPortal);
    setMode('signin');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setError('');
    setResetSent(false);
  }, [open, initialPortal]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy && !signingIn) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, signingIn, onClose]);

  if (!open) return null;

  const isAdminPortal = portal === 'admin';
  const isLeadPortal = portal === 'lead';
  const isWorking = busy || signingIn;

  const handleGoogle = async () => {
    setError('');
    const ok = await signInWithGoogle(portal);
    if (ok) onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'reset') {
      setBusy(true);
      try {
        const res = await sendPasswordReset(cleanEmail);
        if (res.ok) {
          setResetSent(true);
        } else {
          setError(res.error || 'Could not send reset email right now.');
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setBusy(true);
      try {
        const res = await signUpWithEmail(cleanEmail, password, portal);
        if (res.ok) {
          onClose();
        } else {
          setError(res.error || 'Could not create account.');
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setBusy(true);
    try {
      const res = await signInWithEmail(cleanEmail, password, portal);
      if (res.ok) {
        onClose();
      } else {
        setError(res.error || 'Unable to sign in.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={() => {
        if (!isWorking) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#16191F] border border-[#2A303B] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5 my-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <ArzonBrandLockup theme="dark" fullWallpaper compact />
          <button
            type="button"
            disabled={isWorking}
            onClick={onClose}
            className="btn-tactile w-8 h-8 rounded-lg bg-[#0F1114] border border-[#2A303B] text-[#A3ADBC] hover:text-[#F3F6FA] hover:border-[#38BDF8]/50 flex items-center justify-center cursor-pointer disabled:opacity-50"
            aria-label="Close sign-in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#38BDF8] inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            {isAdminPortal
              ? 'Admin Portal (incl. Trainer & Mentor)'
              : isLeadPortal
              ? 'Free Demo Preview (Lead Access)'
              : 'Student Portal (Enrolled Learners)'}
          </p>
          <h2 id="auth-modal-title" className="text-xl font-bold text-[#F3F6FA] tracking-tight">
            {mode === 'reset'
              ? 'Reset your password'
              : mode === 'signup'
              ? isAdminPortal
                ? 'Create an Admin account'
                : isLeadPortal
                ? 'Start your Free Demo'
                : 'Create your Student account'
              : isAdminPortal
              ? 'Sign in as Admin'
              : isLeadPortal
              ? 'Sign in to Free Demo'
              : 'Sign in as Student'}
          </h2>
          <p className="text-xs text-[#A3ADBC] leading-relaxed">
            {mode === 'reset'
              ? 'Enter your account email and we will send a secure password reset link.'
              : isLeadPortal
              ? 'Preview the real ICSR Workbench with 2 Week 1 safety cases — no access pass or payment needed. Remaining cases and projects unlock once you enroll.'
              : 'Each account is locked to its chosen category once created (Admins can upgrade Leads to Students).'}
          </p>
          {mode !== 'reset' && !isAdminPortal && !isLeadPortal && (
            <p className="text-[11px] text-[#7DD3FC] bg-[#38BDF8]/10 border border-[#38BDF8]/25 rounded-lg px-3 py-2 leading-relaxed">
              Invite-only enrollment: new students need a one-time personal access pass (<span className="font-mono">ARZ-XXXX-XXXX</span>) from their Arzon Global coordinator plus Admin approval.
            </p>
          )}
          {mode !== 'reset' && isLeadPortal && (
            <p className="text-[11px] text-[#A7F3D0] bg-[#10B981]/10 border border-[#34D399]/30 rounded-lg px-3 py-2 leading-relaxed">
              Instant access to 2 foundational Week 1 case studies. No access pass required — all demo work carries over if you enroll later.
            </p>
          )}
        </div>

        {mode !== 'reset' && (
          <>
            {/* Sign In / Create Account switch */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0F1114] border border-[#2A303B] rounded-xl">
              <button
                type="button"
                disabled={isWorking}
                onClick={() => {
                  setMode('signin');
                  setError('');
                }}
                className={`btn-tactile py-2 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-[#38BDF8] text-[#08111A]'
                    : 'text-[#A3ADBC] hover:text-[#F3F6FA]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                disabled={isWorking}
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`btn-tactile py-2 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[#38BDF8] text-[#08111A]'
                    : 'text-[#A3ADBC] hover:text-[#F3F6FA]'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Continue with Google */}
            <button
              type="button"
              disabled={isWorking}
              onClick={handleGoogle}
              className="btn-tactile w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#F3F6FA] bg-[#0F1114] border border-[#2A303B] rounded-lg hover:border-[#38BDF8]/60 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <GoogleBrandIcon className="w-4 h-4 shrink-0" />
              {signingIn ? 'Connecting to Google...' : 'Continue with Google'}
            </button>

            <div className="flex items-center gap-3 text-[11px] text-[#7A8597]">
              <span className="h-px flex-1 bg-white/[0.08]" />
              <span>or use email &amp; password</span>
              <span className="h-px flex-1 bg-white/[0.08]" />
            </div>
          </>
        )}

        {mode === 'reset' && resetSent ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#10B981]/10 border border-[#34D399]/35 flex items-start gap-3 text-xs text-[#D1FAE5]">
              <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                If an account exists for <strong className="text-[#F3F6FA]">{email.trim()}</strong>, a password reset link has been sent. Please check your inbox and spam folder.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setResetSent(false);
                setError('');
              }}
              className="btn-tactile w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7A8597] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-[#2A303B] rounded-lg bg-[#0F1114] text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
                  required
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="auth-password" className="text-xs font-medium text-[#CBD5E1]">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError('');
                        setResetSent(false);
                      }}
                      className="text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Enter your password'}
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-[#2A303B] rounded-lg bg-[#0F1114] text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7A8597] hover:text-[#F3F6FA] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'signup' && (
                  <p className="text-[11px] text-[#94A3B8] mt-1.5">
                    Use at least 8 characters. We will send a verification link before opening onboarding.
                  </p>
                )}
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-confirm-password" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#2A303B] rounded-lg bg-[#0F1114] text-[#F3F6FA] placeholder-[#7A8597] focus:border-[#38BDF8] focus:outline-none"
                  required
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 text-xs font-medium text-[#FECDD3] bg-[#F43F5E]/10 border border-[#F43F5E]/35 rounded-lg px-3.5 py-2.5 leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 text-[#FB7185] shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isWorking}
              className="btn-tactile w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#08111A] bg-[#38BDF8] rounded-lg hover:bg-[#7DD3FC] disabled:opacity-60 cursor-pointer"
            >
              {busy
                ? mode === 'reset'
                  ? 'Sending reset link...'
                  : mode === 'signup'
                  ? 'Creating account...'
                  : 'Signing in...'
                : mode === 'reset'
                ? 'Send Reset Link'
                : mode === 'signup'
                ? 'Create Account & Verify Email'
                : 'Sign In with Email'}
              <ArrowRight className="w-4 h-4" />
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                }}
                className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-[#A3ADBC] hover:text-[#F3F6FA] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </button>
            )}
          </form>
        )}

        {mode !== 'reset' && (
          <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
            <span>Switch portal:</span>
            <div className="flex items-center gap-3">
              {!isLeadPortal && (
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => {
                    setPortal('lead');
                    setError('');
                  }}
                  className="font-semibold text-[#34D399] hover:text-[#6EE7B7] cursor-pointer whitespace-nowrap"
                >
                  Free Demo
                </button>
              )}
              {portal !== 'student' && (
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => {
                    setPortal('student');
                    setError('');
                  }}
                  className="font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer whitespace-nowrap"
                >
                  Student
                </button>
              )}
              {!isAdminPortal && (
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => {
                    setPortal('admin');
                    setError('');
                  }}
                  className="font-semibold text-[#CBD5E1] hover:text-white cursor-pointer whitespace-nowrap"
                >
                  Admin
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
