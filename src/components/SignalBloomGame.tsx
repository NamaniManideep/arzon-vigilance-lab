import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Shield, Volume2, VolumeX, X } from 'lucide-react';
import { SignalBloomEngine, type GameMode, type SignalBloomSnapshot } from '../lib/signalBloomEngine';

const INITIAL_SNAP: SignalBloomSnapshot = {
  phase: 'TITLE_MENU',
  mode: 'zen',
  score: 0,
  streak: 0,
  roundBestStreak: 0,
  cleared: 0,
  timeLeftSec: 60,
  shields: 3,
  slowMoRemaining: 0,
  activeColorKind: null,
  muted: false,
  stats: { bestSprintScore: 0, bestStreak: 0, zenTotalCleared: 0 },
  endReason: 'none',
};

export function SignalBloomGame({ onClose }: { onClose: () => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SignalBloomEngine | null>(null);
  const [snap, setSnap] = useState<SignalBloomSnapshot>(INITIAL_SNAP);
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false,
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const startPortrait =
      stageRef.current && stageRef.current.clientWidth > 0
        ? stageRef.current.clientHeight > stageRef.current.clientWidth
        : window.innerHeight > window.innerWidth;
    setIsPortrait(startPortrait);
    const engine = new SignalBloomEngine(canvas, (next) => setSnap(next), startPortrait);
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateOrientation = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const portrait = rect.height > rect.width;
      setIsPortrait((prev) => (prev === portrait ? prev : portrait));
    };
    updateOrientation();
    const ro = new ResizeObserver(updateOrientation);
    ro.observe(el);
    window.addEventListener('resize', updateOrientation);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateOrientation);
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setOrientation(isPortrait);
  }, [isPortrait]);

  const handleStart = (mode?: GameMode) => {
    engineRef.current?.startGame(mode);
  };

  const handleMode = (mode: GameMode) => {
    engineRef.current?.setMode(mode);
  };

  return (
    <div
      className="fixed inset-0 z-50 h-[100dvh] w-full flex flex-col bg-[#060E11] text-[#E8F1F2] select-none overflow-hidden pb-[env(safe-area-inset-bottom)]"
      role="dialog"
      aria-modal="true"
      aria-label="Signal Bloom Break Game"
    >
      {/* Non-Occluding Top HUD Bar */}
      <header className="shrink-0 w-full px-3 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 sm:px-5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3 border-b border-[#14292C] bg-[#081317]">
        {/* Top-Left Live Metrics (only visible during active play / pause) */}
        <div className="flex items-center gap-3.5 sm:gap-6 min-w-0">
          {snap.phase !== 'TITLE_MENU' ? (
            <>
              <div>
                <p className="text-[10px] font-medium text-[#9CC5C0] leading-none">Score</p>
                <p className="text-lg sm:text-2xl font-semibold text-[#F1FAF8] tabular-nums leading-tight mt-0.5">
                  {snap.score}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#9CC5C0] leading-none">Streak</p>
                <p className="text-lg sm:text-2xl font-semibold text-[#F4B860] tabular-nums leading-tight mt-0.5">
                  {snap.streak}×
                </p>
              </div>
              {snap.mode === 'sprint' && (
                <>
                  <div>
                    <p className="text-[10px] font-medium text-[#9CC5C0] leading-none">Time</p>
                    <p
                      className={`text-lg sm:text-2xl font-semibold tabular-nums leading-tight mt-0.5 ${
                        snap.timeLeftSec <= 10 ? 'text-[#FECDD3]' : 'text-[#BAE6FD]'
                      }`}
                    >
                      0:{String(snap.timeLeftSec).padStart(2, '0')}
                    </p>
                  </div>
                  <div className="sm:hidden" aria-label={`${snap.shields} shields remaining`}>
                    <p className="text-[10px] font-medium text-[#9CC5C0] leading-none">Shields</p>
                    <p className="inline-flex items-center gap-1 text-base font-semibold text-[#5ED6B3] tabular-nums leading-tight mt-0.5">
                      <Shield className="w-3.5 h-3.5 fill-[#5ED6B3]/30" />
                      {snap.shields}
                    </p>
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-[10px] font-medium text-[#9CC5C0] leading-none">Shields</p>
                    <div className="flex items-center gap-1 mt-1" aria-label={`${snap.shields} shields remaining`}>
                      {[0, 1, 2].map((idx) => (
                        <Shield
                          key={idx}
                          className={`w-4 h-4 ${
                            idx < snap.shields ? 'text-[#5ED6B3] fill-[#5ED6B3]/30' : 'text-[#314A4A]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}
              {snap.slowMoRemaining > 0 && (
                <div className="hidden md:block">
                  <p className="text-[10px] font-medium text-[#93C5FD] leading-none">Slow breeze</p>
                  <p className="text-base font-semibold text-[#DBEAFE] tabular-nums leading-tight mt-0.5">
                    {snap.slowMoRemaining}s
                  </p>
                </div>
              )}
            </>
          ) : (
            <span className="text-xs font-medium text-[#9CC5C0] truncate">Signal Bloom · Break</span>
          )}
        </div>

        {/* Top-Right Compact Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => engineRef.current?.toggleMute()}
            className="btn-tactile w-9 h-9 rounded-lg bg-[#0E2023] border border-[#2C4E4F] text-[#CBE4E0] hover:text-white hover:border-[#5ED6B3]/60 flex items-center justify-center cursor-pointer"
            aria-label={snap.muted ? 'Unmute sound' : 'Mute sound'}
            title={snap.muted ? 'Unmute (M)' : 'Mute (M)'}
          >
            {snap.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {snap.phase === 'PLAYING' && (
            <button
              type="button"
              onClick={() => engineRef.current?.pauseGame()}
              className="btn-tactile w-9 h-9 rounded-lg bg-[#0E2023] border border-[#2C4E4F] text-[#CBE4E0] hover:text-white hover:border-[#5ED6B3]/60 flex items-center justify-center cursor-pointer"
              aria-label="Pause game"
              title="Pause (Esc)"
            >
              <Pause className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Cases"
            title="Back to Cases"
            className="btn-tactile inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:w-auto sm:px-3 rounded-lg bg-[#0E2023] border border-[#2C4E4F] text-xs font-semibold text-[#E8F1F2] hover:border-[#5ED6B3]/60 hover:text-white cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Cases</span>
          </button>
        </div>
      </header>

      {/* Stage + Overlays Wrapper */}
      <main className="relative flex-1 min-h-0 w-full flex items-center justify-center">
        {/* Dual Fixed-Ratio Stage Area (9:16 portrait on phones, 16:9 landscape on desktop/tablets) */}
        <div ref={stageRef} className="w-full h-full p-2 sm:p-4 flex items-center justify-center">
          <div className="w-full h-full [container-type:size] flex items-center justify-center">
            <div
              className={`relative rounded-xl overflow-hidden border border-[#1E3A3E] bg-[#091316] shadow-2xl shadow-black/50 ${
                isPortrait
                  ? 'aspect-[9/16] w-[min(100cqw,calc(100cqh*9/16))] h-[min(100cqh,calc(100cqw*16/9))]'
                  : 'aspect-video w-[min(100cqw,calc(100cqh*16/9))] h-[min(100cqh,calc(100cqw*9/16))]'
              }`}
            >
              {/* Isolated Fixed-Ratio 60fps Canvas (NO backdrop-filter over canvas) */}
              <canvas ref={canvasRef} className="block w-full h-full touch-none cursor-crosshair" />
            </div>
          </div>
        </div>

        {/* TITLE SCREEN (Centered over the live pond; scrollable on very short viewports) */}
        {snap.phase === 'TITLE_MENU' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 sm:p-5 overflow-y-auto bg-[#060E11]/45 pointer-events-none">
            <div className="pointer-events-auto max-w-lg w-full text-center space-y-6 my-auto">
            {/* Bespoke Inline SVG Title Lockup */}
            <div className="flex flex-col items-center gap-3">
              <svg
                viewBox="0 0 420 96"
                className="w-full max-w-[390px] h-auto"
                role="img"
                aria-label="Signal Bloom"
              >
                <defs>
                  <linearGradient id="sbTitleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#A7F3D0" />
                    <stop offset="52%" stopColor="#F1FAF8" />
                    <stop offset="100%" stopColor="#FDE68A" />
                  </linearGradient>
                </defs>
                {/* Botanical Lotus Crest */}
                <g transform="translate(210, 22)" fill="none" stroke="#5ED6B3" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M0 -14 C6 -6 6 2 0 8 C-6 2 -6 -6 0 -14 Z" fill="rgba(94,214,179,0.22)" />
                  <path d="M-12 -4 C-8 -1 -4 2 0 8 C-6 8 -11 3 -12 -4 Z" fill="rgba(244,184,96,0.18)" stroke="#F4B860" />
                  <path d="M12 -4 C8 -1 4 2 0 8 C6 8 11 3 12 -4 Z" fill="rgba(244,184,96,0.18)" stroke="#F4B860" />
                </g>
                <text
                  x="210"
                  y="74"
                  textAnchor="middle"
                  fill="url(#sbTitleGrad)"
                  fontFamily="Manrope, system-ui, sans-serif"
                  fontSize="44"
                  fontWeight="700"
                  letterSpacing="-1.2"
                >
                  Signal Bloom
                </text>
              </svg>
              <p className="text-sm text-[#B7D8D4] max-w-sm leading-relaxed">
                A calm 60-second palate cleanser between case studies. Pop matching orbs for soothing chimes and golden blooms.
              </p>
            </div>

            {/* Interactive Mode Switcher */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0D1E22]/90 border border-[#2C4E4F]">
              <button
                type="button"
                onClick={() => handleMode('zen')}
                className={`btn-tactile px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                  snap.mode === 'zen'
                    ? 'bg-[#5ED6B3] text-[#05231C]'
                    : 'text-[#B7D8D4] hover:text-white'
                }`}
              >
                Zen Flow
              </button>
              <button
                type="button"
                onClick={() => handleMode('sprint')}
                className={`btn-tactile px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                  snap.mode === 'sprint'
                    ? 'bg-[#F4B860] text-[#2B1702]'
                    : 'text-[#B7D8D4] hover:text-white'
                }`}
              >
                60s Break
              </button>
            </div>

            {/* Primary Start CTA */}
            <div className="flex flex-col items-center gap-4">
              <button
                type="button"
                onClick={() => handleStart(snap.mode)}
                className="btn-tactile inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-[#5ED6B3] text-[#05231C] text-sm font-bold hover:bg-[#7DE2C4] cursor-pointer shadow-lg shadow-[#000000]/40 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Break
              </button>

              {/* Single unboxed metadata line */}
              <p className="text-xs text-[#9CC5C0] tabular-nums">
                {snap.mode === 'zen'
                  ? `No timer or hazards · ${snap.stats.zenTotalCleared} calm orbs cleared`
                  : `Best 60s score: ${snap.stats.bestSprintScore} · Best streak: ${snap.stats.bestStreak}×`}
              </p>
            </div>

            {/* Single flat control hint */}
            <p className="text-xs text-[#79A6A1] pt-2">
              Click or tap orbs · WASD / Arrows Move · Space Pulse · Esc Pause
            </p>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {snap.phase === 'PAUSED' && (
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-[#050C0E]/68 overflow-y-auto">
          <div className="max-w-sm w-full bg-[#0E2023] border border-[#2C4E4F] rounded-2xl p-6 text-center space-y-5 shadow-2xl">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-[#F1FAF8]">Paused</h2>
              <p className="text-xs text-[#9CC5C0] tabular-nums">
                Score {snap.score} · {snap.cleared} cleared · Best streak {snap.roundBestStreak}×
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.resumeGame()}
                className="btn-tactile w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#5ED6B3] text-[#05231C] text-sm font-bold hover:bg-[#7DE2C4] cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={() => handleStart(snap.mode)}
                className="btn-tactile w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#142D31] border border-[#2C4E4F] text-[#E8F1F2] text-sm font-semibold hover:border-[#5ED6B3]/60 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restart
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="btn-tactile w-full px-4 py-2 text-xs font-medium text-[#9CC5C0] hover:text-white cursor-pointer"
              >
                Change Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ROUND SUMMARY / GAME OVER MODAL */}
      {snap.phase === 'GAME_OVER' && (
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-[#050C0E]/72 overflow-y-auto">
          <div className="max-w-sm w-full bg-[#0E2023] border border-[#2C4E4F] rounded-2xl p-6 text-center space-y-5 shadow-2xl">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#5ED6B3]">
                {snap.endReason === 'time' ? 'Break complete' : 'Shields depleted'}
              </p>
              <h2 className="text-2xl font-semibold text-[#F1FAF8] tabular-nums">{snap.score} pts</h2>
              <p className="text-xs text-[#9CC5C0] tabular-nums">
                {snap.cleared} cleared · Best streak {snap.roundBestStreak}× · Personal best {snap.stats.bestSprintScore}
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleStart('sprint')}
                className="btn-tactile w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#5ED6B3] text-[#05231C] text-sm font-bold hover:bg-[#7DE2C4] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-tactile w-full px-4 py-2.5 rounded-lg bg-[#142D31] border border-[#2C4E4F] text-[#E8F1F2] text-sm font-semibold hover:border-[#5ED6B3]/60 cursor-pointer"
              >
                Back to Case Studies
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="btn-tactile w-full px-4 py-1.5 text-xs font-medium text-[#9CC5C0] hover:text-white cursor-pointer"
              >
                Switch to Zen Flow
              </button>
            </div>
          </div>
        </div>
      )}
      </main>
    </div>
  );
}
