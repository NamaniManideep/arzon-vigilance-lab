import { calmAudio } from './calmAudio';

export type GameMode = 'zen' | 'sprint';
export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

type OrbKind = 'emerald' | 'amber' | 'sky' | 'pearl' | 'lotus' | 'breeze' | 'thistle';

interface OrbPalette {
  fill: string;
  glow: string;
  stroke: string;
  inner: string;
  shape: 'circle' | 'diamond' | 'hex' | 'star' | 'lotus' | 'moon' | 'thistle';
}

const ORB_PALETTES: Record<OrbKind, OrbPalette> = {
  emerald: {
    fill: '#5ED6B3',
    glow: 'rgba(94, 214, 179, 0.34)',
    stroke: '#A7F3D0',
    inner: '#06372C',
    shape: 'circle',
  },
  amber: {
    fill: '#F4B860',
    glow: 'rgba(244, 184, 96, 0.34)',
    stroke: '#FDE68A',
    inner: '#432705',
    shape: 'diamond',
  },
  sky: {
    fill: '#60BDF8',
    glow: 'rgba(96, 189, 248, 0.34)',
    stroke: '#BAE6FD',
    inner: '#082F49',
    shape: 'hex',
  },
  pearl: {
    fill: '#E7EEF2',
    glow: 'rgba(231, 238, 242, 0.3)',
    stroke: '#FFFFFF',
    inner: '#1E293B',
    shape: 'star',
  },
  lotus: {
    fill: '#FCD34D',
    glow: 'rgba(252, 211, 77, 0.5)',
    stroke: '#FFFBEB',
    inner: '#451A03',
    shape: 'lotus',
  },
  breeze: {
    fill: '#93C5FD',
    glow: 'rgba(147, 197, 253, 0.45)',
    stroke: '#EFF6FF',
    inner: '#172554',
    shape: 'moon',
  },
  thistle: {
    fill: '#E06C75',
    glow: 'rgba(224, 108, 117, 0.38)',
    stroke: '#FECDD3',
    inner: '#3D0F16',
    shape: 'thistle',
  },
};

const SAFE_KINDS: OrbKind[] = ['emerald', 'amber', 'sky', 'pearl'];
const STATS_STORAGE_KEY = 'arzon_signal_bloom_stats_v1';
const SPRINT_DURATION_SEC = 60;
const MAX_SHIELDS = 3;
const MAX_PARTICLES = 180;
export const WORLD_LANDSCAPE_WIDTH = 960;
export const WORLD_LANDSCAPE_HEIGHT = 540;
export const WORLD_PORTRAIT_WIDTH = 540;
export const WORLD_PORTRAIT_HEIGHT = 960;
export const WORLD_WIDTH = WORLD_LANDSCAPE_WIDTH;
export const WORLD_HEIGHT = WORLD_LANDSCAPE_HEIGHT;
export const WORLD_ASPECT_RATIO = WORLD_LANDSCAPE_WIDTH / WORLD_LANDSCAPE_HEIGHT;

interface OrbEntity {
  id: number;
  kind: OrbKind;
  x: number;
  y: number;
  baseX: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  squash: number;
  flash: number;
  alpha: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  alpha: number;
}

export interface SignalBloomStats {
  bestSprintScore: number;
  bestStreak: number;
  zenTotalCleared: number;
}

export interface SignalBloomSnapshot {
  phase: GamePhase;
  mode: GameMode;
  score: number;
  streak: number;
  roundBestStreak: number;
  cleared: number;
  timeLeftSec: number;
  shields: number;
  slowMoRemaining: number;
  activeColorKind: OrbKind | null;
  muted: boolean;
  stats: SignalBloomStats;
  endReason: 'time' | 'shields' | 'none';
}

function readStats(): SignalBloomStats {
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return { bestSprintScore: 0, bestStreak: 0, zenTotalCleared: 0 };
    const parsed = JSON.parse(raw) as Partial<SignalBloomStats>;
    return {
      bestSprintScore: Math.max(0, Number(parsed.bestSprintScore || 0)),
      bestStreak: Math.max(0, Number(parsed.bestStreak || 0)),
      zenTotalCleared: Math.max(0, Number(parsed.zenTotalCleared || 0)),
    };
  } catch {
    return { bestSprintScore: 0, bestStreak: 0, zenTotalCleared: 0 };
  }
}

function writeStats(stats: SignalBloomStats): void {
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export class SignalBloomEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snap: SignalBloomSnapshot) => void;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private lastTs = 0;
  private lastEmitTs = 0;

  private isPortrait = false;
  private width = WORLD_LANDSCAPE_WIDTH;
  private height = WORLD_LANDSCAPE_HEIGHT;
  private dpr = 1;
  private cssScale = 1;

  private phase: GamePhase = 'TITLE_MENU';
  private mode: GameMode = 'zen';
  private score = 0;
  private streak = 0;
  private roundBestStreak = 0;
  private cleared = 0;
  private elapsedSec = 0;
  private timeLeftSec = SPRINT_DURATION_SEC;
  private shields = MAX_SHIELDS;
  private slowMoRemaining = 0;
  private activeColorKind: OrbKind | null = null;
  private endReason: 'time' | 'shields' | 'none' = 'none';
  private stats: SignalBloomStats = readStats();

  private spawnTimer = 0.4;
  private nextOrbId = 1;
  private hitstopTimer = 0;
  private shakeMag = 0;
  private worldTime = 0;
  private screenFlash = 0;
  private screenFlashColor = '#FFFFFF';
  private pulseCooldown = 0;
  private pulseBufferTimer = 0;

  // Player Resonance Ring (mouse or keyboard driven, in fixed 16:9 world coordinates)
  private ringX = WORLD_WIDTH * 0.5;
  private ringY = WORLD_HEIGHT * 0.62;
  private ringRadius = 54;
  private ringPulseScale = 1;
  private pointerActive = false;

  private heldKeys = new Set<string>();
  private orbs: OrbEntity[] = [];
  private ripples: Ripple[] = [];
  private floatingTexts: FloatingText[] = [];
  private motes: AmbientMote[] = [];
  private particles: Particle[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    onSnapshot: (snap: SignalBloomSnapshot) => void,
    initialPortrait = false,
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onSnapshot = onSnapshot;
    this.isPortrait = initialPortrait;
    this.width = initialPortrait ? WORLD_PORTRAIT_WIDTH : WORLD_LANDSCAPE_WIDTH;
    this.height = initialPortrait ? WORLD_PORTRAIT_HEIGHT : WORLD_LANDSCAPE_HEIGHT;
    this.ringX = this.width * 0.5;
    this.ringY = this.height * 0.62;

    // Pre-allocate pooled particles (zero GC churn)
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        life: 0,
        maxLife: 1,
        color: '#fff',
      });
    }

    this.handleResize();
    this.seedAmbientMotes();
    this.seedTitleOrbs();
    this.bindEvents();
    this.emitSnapshot(true);
    this.lastTs = performance.now();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearHeldInputs);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.canvas);
    window.addEventListener('resize', this.onWindowResize);
  }

  destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearHeldInputs);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.onWindowResize);
  }

  private onWindowResize = (): void => {
    this.handleResize();
  };

  private clearHeldInputs = (): void => {
    this.heldKeys.clear();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearHeldInputs();
      if (this.phase === 'PLAYING') {
        this.pauseGame();
      }
    }
  };

  setOrientation(portrait: boolean): void {
    if (this.isPortrait === portrait) {
      this.handleResize();
      return;
    }
    const prevW = this.width;
    const prevH = this.height;
    this.isPortrait = portrait;
    this.width = portrait ? WORLD_PORTRAIT_WIDTH : WORLD_LANDSCAPE_WIDTH;
    this.height = portrait ? WORLD_PORTRAIT_HEIGHT : WORLD_LANDSCAPE_HEIGHT;

    const sx = this.width / prevW;
    const sy = this.height / prevH;
    const margin = 48;

    this.ringX = Math.max(36, Math.min(this.width - 36, this.ringX * sx));
    this.ringY = Math.max(40, Math.min(this.height - 40, this.ringY * sy));

    for (const o of this.orbs) {
      o.baseX = Math.max(margin, Math.min(this.width - margin, o.baseX * sx));
      o.x = Math.max(o.radius + 12, Math.min(this.width - o.radius - 12, o.x * sx));
      o.y = Math.max(-o.radius - 20, Math.min(this.height - 20, o.y * sy));
    }
    for (const m of this.motes) {
      m.x = Math.max(0, Math.min(this.width, m.x * sx));
      m.y = Math.max(0, Math.min(this.height, m.y * sy));
    }
    for (const r of this.ripples) {
      r.x *= sx;
      r.y *= sy;
    }
    for (const ft of this.floatingTexts) {
      ft.x = Math.max(48, Math.min(this.width - 48, ft.x * sx));
      ft.y = Math.max(24, Math.min(this.height - 24, ft.y * sy));
    }

    this.handleResize();
  }

  private handleResize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const aspect = this.width / this.height;
    const cssW = Math.max(160, Math.round(rect.width || this.canvas.parentElement?.clientWidth || this.width));
    const cssH = Math.max(160, Math.round(rect.height || cssW / aspect));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    const backingW = Math.round(cssW * this.dpr);
    const backingH = Math.round(cssH * this.dpr);
    if (this.canvas.width !== backingW || this.canvas.height !== backingH) {
      this.canvas.width = backingW;
      this.canvas.height = backingH;
    }

    // Uniform transform into active fixed aspect world coordinates (16:9 landscape or 9:16 portrait)
    const scaleX = backingW / this.width;
    const scaleY = backingH / this.height;
    this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    this.cssScale = Math.max(0.25, Math.min(cssW / this.width, cssH / this.height));

    this.ringRadius = 54;
    this.ringX = Math.max(36, Math.min(this.width - 36, this.ringX));
    this.ringY = Math.max(40, Math.min(this.height - 40, this.ringY));
  }

  private seedAmbientMotes(): void {
    this.motes = Array.from({ length: 34 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 1.2 + Math.random() * 2.4,
      speed: 8 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.12 + Math.random() * 0.24,
    }));
  }

  private seedTitleOrbs(): void {
    this.orbs = [];
    for (let i = 0; i < 9; i++) {
      this.spawnOrb(true, i / 9);
    }
  }

  setMode(mode: GameMode): void {
    this.mode = mode;
    this.emitSnapshot(true);
  }

  startGame(mode?: GameMode): void {
    calmAudio.unlock();
    if (mode) this.mode = mode;
    this.phase = 'PLAYING';
    this.score = 0;
    this.streak = 0;
    this.roundBestStreak = 0;
    this.cleared = 0;
    this.elapsedSec = 0;
    this.timeLeftSec = SPRINT_DURATION_SEC;
    this.shields = MAX_SHIELDS;
    this.slowMoRemaining = 0;
    this.activeColorKind = null;
    this.endReason = 'none';
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.screenFlash = 0;
    this.pulseCooldown = 0;
    this.pulseBufferTimer = 0;
    this.spawnTimer = 0.25;
    this.orbs = [];
    this.ripples = [];
    this.floatingTexts = [];
    for (const p of this.particles) p.active = false;

    this.ringX = this.width * 0.5;
    this.ringY = this.height * 0.62;
    this.ringPulseScale = 1.15;

    for (let i = 0; i < 5; i++) {
      this.spawnOrb(true, 0.1 + i * 0.14);
    }
    this.spawnRipple(this.ringX, this.ringY, 130, 'rgba(94, 214, 179, 0.45)', 2);
    calmAudio.playPulseWave();
    this.emitSnapshot(true);
  }

  pauseGame(): void {
    if (this.phase !== 'PLAYING') return;
    this.phase = 'PAUSED';
    this.clearHeldInputs();
    this.emitSnapshot(true);
  }

  resumeGame(): void {
    if (this.phase !== 'PAUSED') return;
    this.phase = 'PLAYING';
    this.lastTs = performance.now();
    this.emitSnapshot(true);
  }

  returnToTitle(): void {
    this.phase = 'TITLE_MENU';
    this.clearHeldInputs();
    this.seedTitleOrbs();
    this.emitSnapshot(true);
  }

  toggleMute(): void {
    calmAudio.toggleMute();
    this.emitSnapshot(true);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      e.preventDefault();
    }

    if (this.phase === 'TITLE_MENU' && (key === 'enter' || key === ' ')) {
      this.startGame();
      return;
    }

    if (key === 'escape' || key === 'p') {
      if (this.phase === 'PLAYING') {
        this.pauseGame();
      } else if (this.phase === 'PAUSED') {
        this.resumeGame();
      }
      return;
    }

    if (key === 'r' && (this.phase === 'PAUSED' || this.phase === 'GAME_OVER')) {
      this.startGame();
      return;
    }

    if (key === 'm') {
      this.toggleMute();
      return;
    }

    if (this.phase === 'PLAYING') {
      if (key === ' ' && !e.repeat) {
        this.pulseBufferTimer = 0.12;
      }
      this.heldKeys.add(key);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.key.toLowerCase());
  };

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width || this.width;
    const h = rect.height || this.height;
    return {
      x: Math.max(0, Math.min(this.width, ((e.clientX - rect.left) / w) * this.width)),
      y: Math.max(0, Math.min(this.height, ((e.clientY - rect.top) / h) * this.height)),
    };
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'PLAYING') return;
    const pt = this.getCanvasPoint(e);
    this.ringX = pt.x;
    this.ringY = pt.y;
    this.pointerActive = true;
  };

  private onPointerDown = (e: PointerEvent): void => {
    calmAudio.unlock();
    if (this.phase !== 'PLAYING') return;
    const pt = this.getCanvasPoint(e);
    this.ringX = pt.x;
    this.ringY = pt.y;
    this.pointerActive = true;

    // Prioritize direct tap/click hit on an orb (scales forgiveness cleanly for compact mobile screens)
    const touchPad = Math.min(28, Math.max(12, 16 / this.cssScale));
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      const dx = orb.x - pt.x;
      const dy = orb.y - pt.y;
      const hitDist = orb.radius + touchPad;
      if (dx * dx + dy * dy <= hitDist * hitDist) {
        this.collectOrb(i, true);
        return;
      }
    }

    // Otherwise trigger a soft Resonance Pulse around the tap location
    this.pulseBufferTimer = 0.12;
  };

  private spawnOrb(spreadY = false, yFraction = 0.15): void {
    const ramp = this.mode === 'sprint' ? Math.min(1, this.elapsedSec / 55) : 0.35;
    const roll = Math.random();
    let kind: OrbKind;

    if (this.phase === 'TITLE_MENU') {
      kind = roll < 0.12 ? 'lotus' : SAFE_KINDS[Math.floor(Math.random() * SAFE_KINDS.length)];
    } else if (roll < 0.065) {
      kind = 'lotus';
    } else if (roll < 0.115) {
      kind = 'breeze';
    } else if (this.mode === 'sprint' && roll < 0.115 + 0.08 + ramp * 0.14) {
      kind = 'thistle';
    } else {
      // Gently favor chaining the active color for flow-state satisfaction
      if (this.activeColorKind && Math.random() < 0.32 && SAFE_KINDS.includes(this.activeColorKind)) {
        kind = this.activeColorKind;
      } else {
        kind = SAFE_KINDS[Math.floor(Math.random() * SAFE_KINDS.length)];
      }
    }

    const radius =
      kind === 'lotus' ? 25 : kind === 'breeze' ? 22 : kind === 'thistle' ? 21 : 19 + Math.random() * 7;
    const margin = 48;
    const baseX = margin + Math.random() * Math.max(80, this.width - margin * 2);
    const speedFactor = this.isPortrait ? 1.32 : 1;
    const baseSpeed = (40 + ramp * 42 + Math.random() * 22) * speedFactor;

    this.orbs.push({
      id: this.nextOrbId++,
      kind,
      x: baseX,
      y: spreadY ? 56 + yFraction * (this.height - 130) : -radius - 16,
      baseX,
      radius,
      speedY: kind === 'lotus' ? baseSpeed * 0.88 : kind === 'thistle' ? baseSpeed * 0.92 : baseSpeed,
      swayAmp: 14 + Math.random() * 22,
      swayFreq: 0.7 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      squash: 1,
      flash: 0,
      alpha: 0,
    });
  }

  private triggerPulse(): void {
    this.pulseCooldown = 0.24;
    this.ringPulseScale = 1.48;
    const hitRadius = this.ringRadius * 1.18;
    this.spawnRipple(this.ringX, this.ringY, hitRadius + 24, 'rgba(125, 211, 252, 0.55)', 2.4);

    const hitIndices: number[] = [];
    for (let i = 0; i < this.orbs.length; i++) {
      const orb = this.orbs[i];
      const dx = orb.x - this.ringX;
      const dy = orb.y - this.ringY;
      const dist = Math.hypot(dx, dy);
      if (dist <= hitRadius + orb.radius * 0.7) {
        hitIndices.push(i);
      }
    }

    if (hitIndices.length === 0) {
      calmAudio.playPulseWave();
      return;
    }

    // Remove from highest index downward so indices stay valid
    for (let j = hitIndices.length - 1; j >= 0; j--) {
      this.collectOrb(hitIndices[j], false);
    }
  }

  private collectOrb(index: number, fromDirectTap: boolean): void {
    const orb = this.orbs[index];
    if (!orb) return;
    this.orbs.splice(index, 1);
    const pal = ORB_PALETTES[orb.kind];

    if (orb.kind === 'thistle') {
      this.streak = 0;
      this.activeColorKind = null;
      this.hitstopTimer = 0.048;
      this.shakeMag = 7.5;
      this.screenFlash = 0.16;
      this.screenFlashColor = '#E06C75';
      this.spawnBurst(orb.x, orb.y, pal.fill, 18, 175);
      this.spawnRipple(orb.x, orb.y, 92, 'rgba(224, 108, 117, 0.65)', 2.5);
      this.floatingTexts.push({
        x: orb.x,
        y: orb.y - 8,
        vy: -42,
        text: 'Streak reset',
        color: '#FECDD3',
        life: 0,
        maxLife: 0.9,
      });
      calmAudio.playThistleBump();

      if (this.mode === 'sprint') {
        this.shields = Math.max(0, this.shields - 1);
        if (this.shields <= 0) {
          this.finishRound('shields');
          return;
        }
      }
      this.emitSnapshot(true);
      return;
    }

    if (orb.kind === 'breeze') {
      this.slowMoRemaining = 4.5;
      this.cleared += 1;
      this.score += 20;
      this.hitstopTimer = 0.032;
      this.spawnBurst(orb.x, orb.y, '#93C5FD', 18, 145);
      this.spawnRipple(orb.x, orb.y, Math.min(this.width, this.height) * 0.45, 'rgba(147, 197, 253, 0.42)', 2);
      this.floatingTexts.push({
        x: orb.x,
        y: orb.y - 10,
        vy: -36,
        text: 'Slow breeze · +20',
        color: '#DBEAFE',
        life: 0,
        maxLife: 1.05,
      });
      calmAudio.playSlowBreeze();
      this.emitSnapshot(true);
      return;
    }

    if (orb.kind === 'lotus') {
      this.hitstopTimer = 0.055;
      this.shakeMag = 3.5;
      this.screenFlash = 0.14;
      this.screenFlashColor = '#FCD34D';
      this.spawnBurst(orb.x, orb.y, '#FCD34D', 26, 220);
      this.spawnRipple(orb.x, orb.y, Math.max(this.width, this.height) * 0.55, 'rgba(252, 211, 77, 0.5)', 3);

      // Clear all safe orbs currently on screen for a soothing harmonic bloom
      let bonusCleared = 1;
      for (let i = this.orbs.length - 1; i >= 0; i--) {
        if (this.orbs[i].kind !== 'thistle') {
          const other = this.orbs[i];
          this.spawnBurst(other.x, other.y, ORB_PALETTES[other.kind].fill, 9, 130);
          this.orbs.splice(i, 1);
          bonusCleared += 1;
        }
      }
      const pts = 25 + bonusCleared * 10;
      this.score += pts;
      this.cleared += bonusCleared;
      this.streak += 1;
      this.roundBestStreak = Math.max(this.roundBestStreak, this.streak);
      if (this.mode === 'sprint' && this.shields < MAX_SHIELDS) {
        this.shields += 1;
      }
      this.persistLiveStats();
      this.floatingTexts.push({
        x: orb.x,
        y: orb.y - 12,
        vy: -38,
        text: `Bloom · +${pts}`,
        color: '#FEF3C7',
        life: 0,
        maxLife: 1.15,
      });
      calmAudio.playGoldenBloom();
      this.emitSnapshot(true);
      return;
    }

    // Standard safe botanical orb
    const matchedChain = this.activeColorKind === orb.kind;
    this.activeColorKind = orb.kind;
    this.streak += 1;
    this.roundBestStreak = Math.max(this.roundBestStreak, this.streak);
    const mult = matchedChain ? 2 : 1;
    const streakBonus = Math.min(20, Math.floor((this.streak - 1) / 3) * 5);
    const pts = (10 + streakBonus) * mult;
    this.score += pts;
    this.cleared += 1;
    this.persistLiveStats();

    if (fromDirectTap) {
      this.ringPulseScale = Math.max(this.ringPulseScale, 1.18);
    }
    if (matchedChain) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.025);
    }

    this.spawnBurst(orb.x, orb.y, pal.fill, matchedChain ? 16 : 11, matchedChain ? 155 : 115);
    this.spawnRipple(orb.x, orb.y, orb.radius * (matchedChain ? 3.2 : 2.5), pal.glow, matchedChain ? 2.4 : 1.7);
    this.floatingTexts.push({
      x: orb.x,
      y: orb.y - 8,
      vy: -44,
      text: matchedChain ? `Match ×2 · +${pts}` : `+${pts}`,
      color: pal.stroke,
      life: 0,
      maxLife: 0.78,
    });
    calmAudio.playOrbPop(this.streak);
    this.emitSnapshot(true);
  }

  private persistLiveStats(): void {
    let changed = false;
    if (this.roundBestStreak > this.stats.bestStreak) {
      this.stats.bestStreak = this.roundBestStreak;
      changed = true;
    }
    if (this.mode === 'zen') {
      this.stats.zenTotalCleared += 1;
      changed = true;
    }
    if (changed) writeStats(this.stats);
  }

  private finishRound(reason: 'time' | 'shields'): void {
    this.phase = 'GAME_OVER';
    this.endReason = reason;
    this.clearHeldInputs();
    if (this.mode === 'sprint' && this.score > this.stats.bestSprintScore) {
      this.stats.bestSprintScore = this.score;
    }
    if (this.roundBestStreak > this.stats.bestStreak) {
      this.stats.bestStreak = this.roundBestStreak;
    }
    writeStats(this.stats);
    calmAudio.playRoundEnd();
    this.emitSnapshot(true);
  }

  private spawnRipple(x: number, y: number, maxR: number, color: string, lineWidth = 2): void {
    this.ripples.push({ x, y, r: 10, maxR, alpha: 0.8, color, lineWidth });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      const angle = (Math.PI * 2 * spawned) / count + (Math.random() - 0.5) * 0.45;
      const spd = speed * (0.45 + Math.random() * 0.65);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 12;
      p.size = 2.2 + Math.random() * 3.8;
      p.life = 0;
      p.maxLife = 0.42 + Math.random() * 0.34;
      p.color = color;
      spawned += 1;
    }
  }

  private loop = (ts: number): void => {
    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.update(dt, ts);
    this.render();

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private update(dt: number, nowTs: number): void {
    this.worldTime += dt;

    // Gentle ambient motes always drift
    for (const m of this.motes) {
      m.y -= m.speed * dt;
      m.x += Math.sin(this.worldTime * 0.4 + m.phase) * 8 * dt;
      if (m.y < -12) {
        m.y = this.height + 12;
        m.x = Math.random() * this.width;
      }
    }

    if (this.phase === 'PAUSED') return;

    // Smooth camera shake & flash decay
    this.shakeMag *= Math.pow(0.001, dt);
    if (this.shakeMag < 0.08) this.shakeMag = 0;
    this.screenFlash = Math.max(0, this.screenFlash - dt * 0.9);
    this.ringPulseScale += (1 - this.ringPulseScale) * Math.min(1, dt * 11);

    // Hitstop pauses orb motion briefly for juicy impact feel
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.phase === 'TITLE_MENU' || this.phase === 'GAME_OVER') {
      this.updateTitleAmbient(dt);
      this.updateEffects(dt);
      return;
    }

    // Active gameplay
    this.elapsedSec += dt;
    if (this.slowMoRemaining > 0) {
      this.slowMoRemaining = Math.max(0, this.slowMoRemaining - dt);
    }
    const timeScale = this.slowMoRemaining > 0 ? 0.52 : 1;

    if (this.mode === 'sprint') {
      this.timeLeftSec = Math.max(0, this.timeLeftSec - dt);
      if (this.timeLeftSec <= 0) {
        this.finishRound('time');
        return;
      }
    }

    // Keyboard movement for the Resonance Ring
    let moveX = 0;
    let moveY = 0;
    if (this.heldKeys.has('a') || this.heldKeys.has('arrowleft')) moveX -= 1;
    if (this.heldKeys.has('d') || this.heldKeys.has('arrowright')) moveX += 1;
    if (this.heldKeys.has('w') || this.heldKeys.has('arrowup')) moveY -= 1;
    if (this.heldKeys.has('s') || this.heldKeys.has('arrowdown')) moveY += 1;
    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      const speed = 380;
      this.ringX = Math.max(36, Math.min(this.width - 36, this.ringX + (moveX / len) * speed * dt));
      this.ringY = Math.max(40, Math.min(this.height - 40, this.ringY + (moveY / len) * speed * dt));
      this.pointerActive = true;
    }

    // Pulse cooldown + input buffering
    this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    if (this.pulseBufferTimer > 0) {
      this.pulseBufferTimer = Math.max(0, this.pulseBufferTimer - dt);
      if (this.pulseCooldown <= 0) {
        this.pulseBufferTimer = 0;
        this.triggerPulse();
      }
    }

    // Spawn pacing with smooth difficulty ramp
    this.spawnTimer -= dt * timeScale;
    const ramp = this.mode === 'sprint' ? Math.min(1, this.elapsedSec / 55) : 0.25;
    if (this.spawnTimer <= 0 && this.orbs.length < 18) {
      this.spawnOrb(false);
      this.spawnTimer = this.mode === 'sprint' ? Math.max(0.48, 1.08 - ramp * 0.48) : 0.92 + Math.random() * 0.35;
    }

    // Move drifting orbs
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.alpha = Math.min(1, o.alpha + dt * 2.8);
      o.y += o.speedY * dt * timeScale;
      o.x = o.baseX + Math.sin(this.worldTime * o.swayFreq + o.phase) * o.swayAmp;
      o.x = Math.max(o.radius + 16, Math.min(this.width - o.radius - 16, o.x));
      o.squash = 1 + Math.sin(this.worldTime * 3.2 + o.phase) * 0.04;

      if (o.y > this.height + o.radius + 24) {
        this.orbs.splice(i, 1);
      }
    }

    this.updateEffects(dt);

    if (nowTs - this.lastEmitTs >= 120) {
      this.emitSnapshot(false);
      this.lastEmitTs = nowTs;
    }
  }

  private updateTitleAmbient(dt: number): void {
    for (const o of this.orbs) {
      o.alpha = Math.min(0.88, o.alpha + dt * 1.4);
      o.y += o.speedY * 0.42 * dt;
      o.x = o.baseX + Math.sin(this.worldTime * o.swayFreq * 0.7 + o.phase) * o.swayAmp;
      if (o.y > this.height + o.radius + 20) {
        o.y = -o.radius - 20;
        o.baseX = 60 + Math.random() * Math.max(80, this.width - 120);
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.r += (r.maxR - r.r) * Math.min(1, dt * 6.5) + 45 * dt;
      r.alpha -= dt * 1.5;
      if (r.alpha <= 0.02) this.ripples.splice(i, 1);
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.25, dt);
      p.vy *= Math.pow(0.32, dt);
      p.vy += 28 * dt;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.y += ft.vy * dt;
      if (ft.life >= ft.maxLife) this.floatingTexts.splice(i, 1);
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeMag > 0) {
      const sx = (Math.random() - 0.5) * this.shakeMag * 2;
      const sy = (Math.random() - 0.5) * this.shakeMag * 2;
      ctx.translate(sx, sy);
    }

    // Serene deep midnight-teal botanical pond backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, this.height);
    bg.addColorStop(0, '#091316');
    bg.addColorStop(0.55, '#0D1E22');
    bg.addColorStop(1, '#081417');
    ctx.fillStyle = bg;
    ctx.fillRect(-16, -16, this.width + 32, this.height + 32);

    // Calm radial light pools (organic depth without harsh neon)
    const cx = this.width * 0.5 + Math.sin(this.worldTime * 0.18) * 60;
    const cy = this.height * 0.38 + Math.cos(this.worldTime * 0.14) * 30;
    const pool = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(this.width, this.height) * 0.62);
    pool.addColorStop(0, this.slowMoRemaining > 0 ? 'rgba(96, 165, 250, 0.16)' : 'rgba(56, 189, 178, 0.12)');
    pool.addColorStop(0.6, 'rgba(15, 45, 52, 0.05)');
    pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle concentric sanctuary water rings
    ctx.save();
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.045)';
    ctx.lineWidth = 1;
    const baseR = Math.min(this.width, this.height) * 0.18;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(this.width * 0.5, this.height * 0.5, baseR * i + Math.sin(this.worldTime * 0.5 + i) * 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Ambient floating pollen motes
    for (const m of this.motes) {
      ctx.fillStyle =
        this.slowMoRemaining > 0
          ? `rgba(191, 219, 254, ${m.alpha * 1.4})`
          : `rgba(209, 250, 229, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ripples
    for (const r of this.ripples) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Orbs
    for (const o of this.orbs) {
      this.drawOrb(ctx, o);
    }

    // Pooled particle bursts
    for (const p of this.particles) {
      if (!p.active) continue;
      const t = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, t * t);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * t), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Player Resonance Ring (only during active play / pause)
    if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
      const r = this.ringRadius * this.ringPulseScale;
      const activePal = this.activeColorKind ? ORB_PALETTES[this.activeColorKind] : null;
      ctx.save();
      ctx.translate(this.ringX, this.ringY);
      ctx.strokeStyle = activePal ? activePal.stroke : 'rgba(186, 230, 253, 0.72)';
      ctx.globalAlpha = this.pointerActive ? 0.8 : 0.45;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = activePal ? activePal.fill : 'rgba(94, 214, 179, 0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 8]);
      ctx.rotate(this.worldTime * 0.45);
      ctx.beginPath();
      ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Floating score texts
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    for (const ft of this.floatingTexts) {
      const t = 1 - ft.life / ft.maxLife;
      ctx.globalAlpha = Math.max(0, t);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();

    // Subtle impact screen flash
    if (this.screenFlash > 0) {
      ctx.save();
      ctx.globalAlpha = this.screenFlash;
      ctx.fillStyle = this.screenFlashColor;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawOrb(ctx: CanvasRenderingContext2D, o: OrbEntity): void {
    const pal = ORB_PALETTES[o.kind];
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.globalAlpha = o.alpha;
    ctx.scale(o.squash, 1 / o.squash);

    // Windup telegraph ring on thistle hazards so players spot them effortlessly
    if (o.kind === 'thistle') {
      const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 7 + o.phase);
      ctx.strokeStyle = `rgba(254, 205, 211, ${0.22 + pulse * 0.32})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, o.radius + 7 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft halo glow
    const grad = ctx.createRadialGradient(0, 0, o.radius * 0.2, 0, 0, o.radius * 1.9);
    grad.addColorStop(0, pal.glow);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, o.radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Main translucent orb body
    const bodyGrad = ctx.createRadialGradient(-o.radius * 0.3, -o.radius * 0.35, 2, 0, 0, o.radius);
    bodyGrad.addColorStop(0, '#FFFFFF');
    bodyGrad.addColorStop(0.28, pal.fill);
    bodyGrad.addColorStop(1, pal.fill);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();

    if (o.kind === 'thistle') {
      const spikes = 10;
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (Math.PI * i) / spikes + this.worldTime * 0.8;
        const rad = i % 2 === 0 ? o.radius * 1.08 : o.radius * 0.78;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (o.kind === 'lotus') {
      const petals = 8;
      for (let i = 0; i < petals * 2; i++) {
        const ang = (Math.PI * i) / petals + this.worldTime * 0.6;
        const rad = i % 2 === 0 ? o.radius * 1.12 : o.radius * 0.66;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(0, 0, o.radius, 0, Math.PI * 2);
    }

    ctx.fill();
    ctx.stroke();

    // Inner accessibility glyph (distinct shape per type, never hue-only!)
    ctx.fillStyle = pal.inner;
    ctx.strokeStyle = pal.inner;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (pal.shape === 'circle') {
      ctx.arc(0, 0, o.radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
    } else if (pal.shape === 'diamond') {
      const s = o.radius * 0.34;
      ctx.moveTo(0, -s);
      ctx.lineTo(s, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s, 0);
      ctx.closePath();
      ctx.fill();
    } else if (pal.shape === 'hex') {
      const s = o.radius * 0.32;
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const px = Math.cos(a) * s;
        const py = Math.sin(a) * s;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (pal.shape === 'star') {
      const outer = o.radius * 0.36;
      const inner = o.radius * 0.16;
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i - Math.PI / 2;
        const rr = i % 2 === 0 ? outer : inner;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (pal.shape === 'lotus') {
      ctx.arc(0, 0, o.radius * 0.26, 0, Math.PI * 2);
      ctx.fill();
    } else if (pal.shape === 'moon') {
      ctx.arc(0, 0, o.radius * 0.34, 0.25 * Math.PI, 1.75 * Math.PI);
      ctx.stroke();
    } else if (pal.shape === 'thistle') {
      const s = o.radius * 0.28;
      ctx.moveTo(-s, -s);
      ctx.lineTo(s, s);
      ctx.moveTo(s, -s);
      ctx.lineTo(-s, s);
      ctx.stroke();
    }

    ctx.restore();
  }

  private emitSnapshot(force: boolean): void {
    if (!force && this.phase === 'PAUSED') return;
    this.onSnapshot({
      phase: this.phase,
      mode: this.mode,
      score: this.score,
      streak: this.streak,
      roundBestStreak: this.roundBestStreak,
      cleared: this.cleared,
      timeLeftSec: Math.ceil(this.timeLeftSec),
      shields: this.shields,
      slowMoRemaining: Number(this.slowMoRemaining.toFixed(1)),
      activeColorKind: this.activeColorKind,
      muted: calmAudio.isMuted(),
      stats: { ...this.stats },
      endReason: this.endReason,
    });
  }
}
