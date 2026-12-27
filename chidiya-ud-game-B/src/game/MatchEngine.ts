// ---------------------------------------------------------------------------
// Chidiya Ud! — MatchEngine
// Framework-agnostic state machine driving one match:
// ready-lock (400ms hold) -> 2-stage voice cue -> "Ud!" reaction window ->
// per-seat resolution -> roast/elimination -> next round / match summary.
// React binds through useSyncExternalStore(subscribe, getSnapshot).
// ---------------------------------------------------------------------------

import { audio, AudioEngine } from "./audio";
import {
  BOT_PROFILES,
  botDecide,
  HOLD_LOCK_MS,
  layoutFor,
  mulberry32,
  pickNextItem,
  reactionWindowMs,
  roastFor,
  speedBonus,
  streakMultiplier,
  suspenseGapMs,
  estimateNameMs,
  type SeatLayoutInfo,
} from "./engine";
import { evaluateBadges, loadProfile, saveProfile, type Profile } from "./storage";
import type {
  CueStage,
  GameItem,
  MatchConfig,
  MatchSummary,
  RoastKind,
  RoastMessage,
  RoundPhase,
  SeatResult,
  SeatRuntime,
} from "./types";

export interface EngineSnapshot {
  phase: RoundPhase;
  cueStage: CueStage;
  round: number;
  item: GameItem | null;
  seats: SeatRuntime[];
  roast: RoastMessage | null;
  windowMs: number;
  windowNonce: number;
  paused: boolean;
  result: MatchSummary | null;
  readyTotal: number;
  readyDone: number;
  resolutionLine: string | null;
}

export class MatchEngine {
  private config: MatchConfig;
  private audio: AudioEngine;
  private profile: Profile;

  private listeners = new Set<() => void>();
  private snap: EngineSnapshot;

  private seats: SeatRuntime[] = [];
  private byId = new Map<number, SeatRuntime>();
  private keyMap = new Map<string, number>();
  private layout: SeatLayoutInfo[];

  private timers = new Set<number>();
  private intervals = new Set<number>();
  private disposed = false;
  private sessionId = 0;

  private phase: RoundPhase = "ready";
  private cueStage: CueStage = "idle";
  private round = 1;
  private item: GameItem | null = null;
  private windowStart = 0;
  private windowMs = 1000;
  private windowNonce = 0;

  private lifts = new Map<number, number>();
  private roundParticipantIds = new Set<number>();
  private decided = new Set<number>();
  private early = new Set<number>();

  private recentIds: string[] = [];
  private flyStreak = 0;
  private rng: () => number;

  private roast: RoastMessage | null = null;
  private roastSeq = 1;
  private roastTimer: number | null = null;
  private allReadyScheduled = false;
  private resolutionLine: string | null = null;
  private result: MatchSummary | null = null;
  private paused = false;

  constructor(config: MatchConfig) {
    this.config = config;
    this.audio = audio;
    this.profile = loadProfile();
    this.rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
    this.layout = layoutFor(config.mode, config.seats.length);
    this.seats = this.buildSeats();
    this.byId = new Map(this.seats.map((s) => [s.id, s]));
    for (const l of this.layout) {
      const seat = this.seats.find((s) => s.position === l.position);
      if (seat) this.keyMap.set(l.keyCode, seat.id);
    }
    this.snap = this.buildSnapshot();
  }

  // ------------------------------------------------------- React binding ----
  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getSnapshot = (): EngineSnapshot => this.snap;

  private emit(): void {
    this.snap = this.buildSnapshot();
    this.listeners.forEach((fn) => fn());
  }

  private buildSnapshot(): EngineSnapshot {
    return {
      phase: this.phase,
      cueStage: this.cueStage,
      round: this.round,
      item: this.item,
      seats: this.seats.map((s) => ({ ...s })),
      roast: this.roast,
      windowMs: this.windowMs,
      windowNonce: this.windowNonce,
      paused: this.paused,
      result: this.result,
      readyTotal: this.participatingSeats().length,
      readyDone: this.seats.filter((s) => this.inPlay(s) && s.outcome === "ready").length,
      resolutionLine: this.resolutionLine,
    };
  }

  // ------------------------------------------------------------- lifecycle ---
  start(): void {
    this.disposed = false;
    this.audio.setEnabled({ voiceOn: this.config.voiceOn, sfxOn: this.config.sfxOn });
    if (this.intervals.size === 0) {
      const id = window.setInterval(() => this.holdTick(), 90);
      this.intervals.add(id);
    }
    this.boot();
  }

  private boot(): void {
    this.sessionId += 1;
    this.later(() => this.enterReady(), 420);
  }

  rematch(): void {
    this.sessionId += 1;
    this.clearTimers();
    this.audio.cancelSpeech();
    this.round = 1;
    this.phase = "ready";
    this.cueStage = "idle";
    this.item = null;
    this.result = null;
    this.roast = null;
    this.roastTimer = null;
    this.paused = false;
    this.resolutionLine = null;
    this.allReadyScheduled = false;
    this.lifts.clear();
    this.roundParticipantIds.clear();
    this.decided.clear();
    this.early.clear();
    this.recentIds = [];
    this.flyStreak = 0;
    this.rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
    this.seats = this.buildSeats();
    this.byId = new Map(this.seats.map((s) => [s.id, s]));
    this.emit();
    this.boot();
  }

  destroy(): void {
    this.disposed = true;
    this.sessionId += 1;
    this.clearTimers();
    this.intervals.forEach((id) => window.clearInterval(id));
    this.intervals.clear();
    this.audio.cancelSpeech();
    this.listeners.clear();
  }

  pause(): void {
    if (this.phase === "finished" || this.paused) return;
    this.paused = true;
    this.sessionId += 1;
    this.clearTimers();
    this.audio.cancelSpeech();
    this.emit();
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    this.sessionId += 1;
    this.emit();
    this.enterReady();
  }

  updateAudio(patch: Partial<Pick<MatchConfig, "voiceOn" | "sfxOn" | "voiceLang" | "textLang">>): void {
    Object.assign(this.config, patch);
    this.audio.setEnabled({ voiceOn: this.config.voiceOn, sfxOn: this.config.sfxOn });
  }

  // ------------------------------------------------------------- utilities ---
  private later(fn: () => void, ms: number): number {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      if (!this.disposed) fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  private clearTimers(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();
  }

  private inPlay(s: SeatRuntime): boolean {
    if (this.config.rule === "quick15" || this.config.rule === "quick25") return true;
    return s.alive;
  }

  private participatingSeats(): SeatRuntime[] {
    return this.seats.filter((s) => this.inPlay(s));
  }

  private buildSeats(): SeatRuntime[] {
    return this.config.seats.map((sc, i) => {
      const l = this.layout[i] ?? this.layout[this.layout.length - 1];
      const lives = this.config.rule === "lives3" ? 3 : this.config.rule === "classic" || this.config.rule === "endless" ? 1 : 0;
      return {
        id: sc.id,
        name: sc.name,
        isBot: sc.isBot,
        botProfile: sc.botProfile,
        position: l.position,
        tilt: l.tilt,
        keyCode: l.keyCode,
        activePointerId: null,
        physicalHeld: false,
        latched: false,
        pressActive: false,
        downAt: null,
        holdProgress: 0,
        startX: 0,
        startY: 0,
        dragFired: false,
        alive: true,
        hearts: lives,
        maxHearts: lives,
        score: 0,
        streak: 0,
        bestStreak: 0,
        correctCount: 0,
        wrongCount: 0,
        fastestLiftMs: null,
        lastReactionMs: null,
        reactionSum: 0,
        liftCount: 0,
        lastGain: null,
        isFastest: false,
        outcome: "waiting",
        outcomeToken: 0,
        outReason: null,
      } satisfies SeatRuntime;
    });
  }

  // ------------------------------------------------- pointer / key input ----
  /** A pad received pointerdown (or mapped key down). */
  pressDown(seatId: number, pointerId?: number, x?: number, y?: number): void {
    if (this.disposed || this.paused || this.phase === "finished") return;
    const s = this.byId.get(seatId);
    if (!s || s.isBot || !this.inPlay(s)) return;

    if (pointerId !== undefined) {
      if (s.activePointerId !== null && s.activePointerId !== pointerId) return;
      s.activePointerId = pointerId;
    }
    if (x !== undefined && y !== undefined) {
      s.startX = x;
      s.startY = y;
    }
    s.dragFired = false;
    if (s.physicalHeld) return;
    s.physicalHeld = true;

    if (!s.pressActive) {
      s.pressActive = true;
      s.downAt = performance.now();
      s.holdProgress = this.phase === "ready" ? 0 : 1;
      if (this.phase === "ready" && (s.outcome === "waiting" || s.outcome === "idle")) {
        s.outcome = "holding";
        s.outcomeToken += 1;
      }
      this.emit();
    }
    // If already latched, this press is the first half of a lift-tap; the
    // matching release routes through handleRelease() below.
  }

  pressUp(seatId: number, pointerId?: number): void {
    if (this.disposed) return;
    const s = this.byId.get(seatId);
    if (!s) return;
    if (pointerId !== undefined && s.activePointerId !== null && s.activePointerId !== pointerId) {
      return;
    }
    s.activePointerId = null;
    if (!s.physicalHeld) return;
    s.physicalHeld = false;
    this.handleRelease(s);
  }

  /** Pointer moved — a >40px drag acts as a lift (anti-cheat / slip). */
  move(seatId: number, x: number, y: number): void {
    if (this.disposed || this.paused) return;
    const s = this.byId.get(seatId);
    if (!s || s.activePointerId === null) return;
    if (this.phase !== "window" && this.phase !== "cue") return;
    const dist = Math.hypot(x - s.startX, y - s.startY);
    if (dist > 40 && !s.dragFired) {
      s.dragFired = true;
      s.activePointerId = null;
      s.physicalHeld = false;
      this.handleRelease(s);
    }
  }

  /** Global keyboard fallback (Space/Enter/Q/P/Z/M per seat layout). */
  key(code: string, down: boolean): void {
    const id = this.keyMap.get(code);
    if (id === undefined) return;
    const seat = this.byId.get(id);
    if (!seat || seat.isBot) return;
    if (down) this.pressDown(id);
    else this.pressUp(id);
  }

  private resetHold(s: SeatRuntime): void {
    this.clearPress(s);
    if (this.inPlay(s)) {
      s.outcome = "waiting";
      s.outcomeToken += 1;
    }
  }

  /** Clear the active press session after the finger lifts (action resolved). */
  private clearPress(s: SeatRuntime): void {
    s.pressActive = false;
    s.physicalHeld = false;
    s.latched = false;
    s.downAt = null;
    s.holdProgress = 0;
    s.activePointerId = null;
  }

  private handleRelease(s: SeatRuntime): void {
    if (this.phase === "ready") {
      const now = performance.now();
      if (s.pressActive && s.downAt !== null && now - s.downAt < HOLD_LOCK_MS) {
        // Quick tap latches a virtual hold so the 400ms ready-lock still arms.
        s.latched = true;
      } else {
        this.resetHold(s);
      }
      this.emit();
      return;
    }
    if (this.phase === "cue") {
      this.registerEarly(s);
      return;
    }
    if (this.phase === "window") {
      this.registerLift(s);
    }
  }

  // ------------------------------------------------------------ ready lock ---
  private holdTick(): void {
    if (this.disposed || this.paused || this.phase !== "ready") return;
    const now = performance.now();
    let changed = false;

    for (const s of this.seats) {
      if (!this.inPlay(s) || !s.pressActive || s.downAt === null || s.outcome === "ready") continue;
      const p = Math.min(1, (now - s.downAt) / HOLD_LOCK_MS);
      s.holdProgress = p;
      if (s.outcome === "waiting" || s.outcome === "idle") {
        s.outcome = "holding";
        s.outcomeToken += 1;
      }
      changed = true;
      if (p >= 1) {
        s.holdProgress = 1;
        s.outcome = "ready";
        s.outcomeToken += 1;
        if (!s.isBot) this.audio.lockBlip();
        if (!s.isBot && navigator.vibrate) navigator.vibrate(12);
      }
    }

    if (changed) this.emit();
    this.checkAllReady();
  }

  private checkAllReady(): void {
    if (this.phase !== "ready" || this.allReadyScheduled) return;
    const active = this.participatingSeats();
    if (active.length === 0) return;
    if (active.every((s) => s.outcome === "ready")) {
      this.allReadyScheduled = true;
      this.audio.beat(0);
      this.later(() => {
        this.allReadyScheduled = false;
        if (!this.disposed && !this.paused && this.phase === "ready") this.beginCue();
      }, 430);
    }
  }

  private enterReady(): void {
    this.clearTimers();
    this.roast = null;
    this.roastTimer = null;
    this.lifts.clear();
    this.decided.clear();
    this.early.clear();
    this.allReadyScheduled = false;
    this.resolutionLine = null;
    this.phase = "ready";
    this.cueStage = "idle";

    const now = performance.now();
    for (const s of this.seats) {
      s.isFastest = false;
      s.lastGain = null;
      s.lastReactionMs = null;
      if (!this.inPlay(s)) {
        // Keep the rubber-stamp OUT visible on eliminated pads every round.
        s.outcome = "out";
        s.outcomeToken += 1;
        continue;
      }
      // A hold that never broke carries straight into the next round.
      if (s.pressActive && s.downAt !== null) {
        const elapsed = now - s.downAt;
        s.holdProgress = Math.min(1, elapsed / HOLD_LOCK_MS);
        s.outcome = elapsed >= HOLD_LOCK_MS ? "ready" : "holding";
        if (s.outcome === "ready") s.holdProgress = 1;
      } else {
        s.pressActive = false;
        s.physicalHeld = false;
        s.latched = false;
        s.downAt = null;
        s.activePointerId = null;
        s.holdProgress = 0;
        s.outcome = "waiting";
      }
      s.outcomeToken += 1;
    }

    // Bots lock in shortly after the round opens.
    for (const b of this.seats.filter((x) => x.isBot && this.inPlay(x))) {
      const botReadyDelay = 280 + this.rng() * 620;
      this.later(() => {
        if (this.phase !== "ready" || this.paused || this.disposed) return;
        if (b.outcome !== "ready") {
          b.outcome = "ready";
          b.holdProgress = 1;
          b.outcomeToken += 1;
          this.emit();
          this.checkAllReady();
        }
      }, botReadyDelay);
    }

    this.emit();
  }

  // --------------------------------------------------------------- cue flow ---
  private beginCue(): void {
    const session = this.sessionId;
    const item = pickNextItem({
      round: this.round,
      rng: this.rng,
      flyStreak: this.flyStreak,
      recentIds: this.recentIds,
      scriptedFirst: true,
    });
    this.item = item;
    this.recentIds.push(item.id);
    if (this.recentIds.length > 12) this.recentIds.shift();
    this.flyStreak = item.canFly ? this.flyStreak + 1 : 0;

    this.lifts.clear();
    this.decided.clear();
    this.early.clear();
    this.roundParticipantIds = new Set(this.participatingSeats().map((seat) => seat.id));
    this.resolutionLine = null;
    if (this.config.rule === "fastest") {
      this.phase = "window";
      this.cueStage = "name";
      this.windowStart = performance.now();
      this.windowMs = 0;
      this.windowNonce += 1;
      this.emit();
      this.scheduleFastestFingerBots(session);
      return;
    }

    this.phase = "cue";
    this.cueStage = "name";
    for (const s of this.participatingSeats()) {
      if (s.outcome !== "ready") {
        s.outcome = "ready";
        s.outcomeToken += 1;
      }
    }
    this.emit();

    this.audio.beat(0);

    let proceeded = false;
    const proceedToUd = (): void => {
      if (proceeded) return;
      proceeded = true;
      if (session !== this.sessionId || this.disposed) return;
      const trickyBait = item.difficulty === "tricky" && !item.canFly;
      const gap = suspenseGapMs(this.rng, trickyBait);
      this.later(() => {
        if (session === this.sessionId) this.fireUd(session);
      }, gap);
    };

    // Clip A (subject name) with an end-watcher, plus a watchdog timer.
    this.audio.speakSubject(item, this.config.voiceLang, proceedToUd);
    const estimate = estimateNameMs(item.labels.hinglish, this.config.voiceLang);
    this.later(() => proceedToUd(), estimate + 900);
  }

  private scheduleFastestFingerBots(session: number): void {
    for (const bot of this.participatingSeats().filter((seat) => seat.isBot)) {
      const [minReaction, maxReaction] = BOT_PROFILES[bot.botProfile ?? "raju"].reaction;
      const reaction = Math.round(minReaction + this.rng() * (maxReaction - minReaction));
      this.later(() => {
        if (session !== this.sessionId || this.phase !== "window") return;
        this.registerLift(bot, reaction);
      }, reaction);
    }
  }

  private fireUd(session: number): void {
    if (session !== this.sessionId || this.disposed || this.paused) return;
    if (this.phase !== "cue" || !this.item) return;

    this.windowMs = reactionWindowMs(this.config.speed, this.config.rule, this.round);
    this.windowStart = performance.now();
    this.windowNonce += 1;
    this.phase = "window";
    this.cueStage = "ud";

    const variant = this.audio.speakUd();
    this.audio.udCrack(variant);

    // Schedule bot actions against the exact window origin.
    for (const b of this.participatingSeats().filter((s) => s.isBot)) {
      const decision = botDecide(b.botProfile ?? "raju", this.item, this.windowMs, this.rng);
      if (decision.lifts && decision.atMs !== null) {
        const at = decision.atMs;
        this.later(() => {
          if (session !== this.sessionId || this.phase !== "window") return;
          this.registerLift(b, at);
        }, at);
      }
    }

    this.emit();
    this.later(() => this.closeWindow(session), this.windowMs);
  }

  // ------------------------------------------------------------ resolution ---
  private registerEarly(s: SeatRuntime): void {
    if (this.decided.has(s.id) || this.phase !== "cue") return;
    this.early.add(s.id);
    this.decided.add(s.id);
    this.clearPress(s);
    s.outcome = "lift-early";
    s.outcomeToken += 1;
    this.audio.falseStart();
    if (navigator.vibrate) navigator.vibrate([45, 30, 45]);
    this.applyMistake(s, "false-start");
    this.emit();
  }

  private registerLift(s: SeatRuntime, forcedReaction?: number): void {
    if (this.phase !== "window" || this.decided.has(s.id) || !this.item) return;
    const reaction = Math.max(1, Math.round(forcedReaction ?? performance.now() - this.windowStart));
    if (this.config.rule === "fastest") {
      this.registerFastestFingerLift(s, reaction);
      return;
    }

    this.lifts.set(s.id, reaction);
    this.decided.add(s.id);
    this.clearPress(s);

    if (this.item.canFly) {
      s.outcome = "correct";
      s.outcomeToken += 1;
      this.applyCorrectLift(s, reaction);
      this.audio.correct(s.streak);
      if (!s.isBot && navigator.vibrate) navigator.vibrate(15);
    } else {
      s.outcome = "wrong";
      s.outcomeToken += 1;
      s.lastReactionMs = reaction;
      this.audio.buzzer();
      if (!s.isBot && navigator.vibrate) navigator.vibrate([80, 45, 80]);
      this.applyMistake(s, "fly-animal");
    }
    this.emit();
  }

  private registerFastestFingerLift(s: SeatRuntime, reaction: number): void {
    this.lifts.set(s.id, reaction);
    this.decided.add(s.id);
    this.clearPress(s);

    if (this.item?.canFly) {
      s.outcome = "correct";
      s.outcomeToken += 1;
      s.lastReactionMs = reaction;
      s.reactionSum += reaction;
      s.liftCount += 1;
      s.correctCount += 1;
      s.streak += 1;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
      if (s.fastestLiftMs === null || reaction < s.fastestLiftMs) s.fastestLiftMs = reaction;
      s.lastGain = Math.round(100 * streakMultiplier(s.streak));
      s.score += s.lastGain;
    } else {
      s.outcome = "wrong";
      s.outcomeToken += 1;
      s.lastReactionMs = reaction;
      this.audio.buzzer();
      if (!s.isBot && navigator.vibrate) navigator.vibrate([80, 45, 80]);
      s.streak = 0;
      s.wrongCount += 1;
      this.eliminate(s, "fly-animal");
      if (!s.isBot) {
        this.profile.totalFlown += 1;
        saveProfile(this.profile);
      }
    }

    if ([...this.roundParticipantIds].every((seatId) => this.lifts.has(seatId))) {
      this.resolveFastestFingerRound();
    } else {
      this.emit();
    }
  }

  private resolveFastestFingerRound(): void {
    this.phase = "reveal";
    this.cueStage = "idle";

    const order = [...this.lifts.entries()].sort((a, b) => a[1] - b[1]);
    const fastest = this.byId.get(order[0]?.[0]);
    const last = this.byId.get(order[order.length - 1]?.[0]);
    if (this.item?.canFly && fastest) {
      fastest.isFastest = true;
      fastest.score += 25;
      fastest.lastGain = (fastest.lastGain ?? 0) + 25;
    }
    if (this.item?.canFly && last && last !== fastest) {
      last.alive = false;
      last.outcome = "out";
      last.outcomeToken += 1;
      last.outReason = "Last finger!";
      last.wrongCount += 1;
      last.streak = 0;
      this.audio.buzzer();
    }

    const lang = this.config.textLang;
    const fastestName = fastest?.name ?? "";
    const lastName = last?.name ?? "";
    this.resolutionLine = this.item?.canFly
      ? lang === "hi"
        ? `${fastestName} सबसे तेज़! ${lastName} सबसे आख़िरी — OUT! 🏁`
        : lang === "en"
          ? `${fastestName} was fastest! ${lastName} was last — OUT! 🏁`
          : `${fastestName} sabse tez! ${lastName} sabse aakhri — OUT! 🏁`
      : lang === "hi"
        ? `${this.item?.labels.hi} नहीं उड़ता — lift करने वाले OUT! कोई point नहीं! 🐃`
        : lang === "en"
          ? `${this.item?.labels.en} can't fly — every player who lifted is OUT! No points! 🐃`
          : `${this.item?.labels.hinglish} nahi udta — lift karne wale sab OUT! Koi point nahi! 🐃`;
    this.emit();

    const session = this.sessionId;
    this.later(() => this.afterReveal(session), 1850);
  }

  private applyCorrectLift(s: SeatRuntime, reaction: number): void {
    const bonus = speedBonus(reaction, this.windowMs);
    s.streak += 1;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    s.correctCount += 1;
    s.lastReactionMs = reaction;
    s.reactionSum += reaction;
    s.liftCount += 1;
    if (s.fastestLiftMs === null || reaction < s.fastestLiftMs) s.fastestLiftMs = reaction;
    const mult = streakMultiplier(s.streak);
    const gain = Math.round((100 + bonus) * mult);
    s.score += gain;
    s.lastGain = gain;
    if (!s.isBot) this.trackProfileCorrect(s);
  }

  private applyCorrectHold(s: SeatRuntime): void {
    s.streak += 1;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    s.correctCount += 1;
    const mult = streakMultiplier(s.streak);
    const gain = Math.round(100 * mult);
    s.score += gain;
    s.lastGain = gain;
    s.outcome = "safe-hold";
    s.outcomeToken += 1;
    this.audio.pop();
    if (!s.isBot) this.trackProfileCorrect(s);
  }

  private trackProfileCorrect(s: SeatRuntime): void {
    this.profile.totalSaved += 1;
    this.profile.longestStreak = Math.max(this.profile.longestStreak, s.bestStreak);
    if (s.fastestLiftMs !== null) {
      this.profile.fastestLiftMs =
        this.profile.fastestLiftMs === null
          ? s.fastestLiftMs
          : Math.min(this.profile.fastestLiftMs, s.fastestLiftMs);
    }
    saveProfile(this.profile);
  }

  private applyMistake(s: SeatRuntime, kind: RoastKind): void {
    s.streak = 0;
    s.wrongCount += 1;

    if (this.config.rule === "quick15" || this.config.rule === "quick25") {
      s.score = Math.max(0, s.score - 50);
      s.lastGain = -50;
    } else if (this.config.rule === "lives3") {
      s.hearts = Math.max(0, s.hearts - 1);
      s.lastGain = 0;
      this.audio.heartLoss();
      if (s.hearts <= 0) this.eliminate(s, kind);
    } else {
      this.eliminate(s, kind);
    }

    if (!s.isBot && kind === "fly-animal") {
      this.profile.totalFlown += 1;
      saveProfile(this.profile);
    }

    if (!s.isBot) {
      const text = roastFor(this.item as GameItem, this.config.textLang, kind === "info" ? "fly-animal" : kind, this.rng);
      this.showRoast(s.id, kind, text);
      if (this.config.voiceOn) this.audio.speakRoast(text, this.config.textLang);
    }
  }

  private eliminate(s: SeatRuntime, kind: RoastKind): void {
    s.alive = false;
    s.outcome = "out";
    s.outcomeToken += 1;
    s.outReason =
      kind === "fly-animal"
        ? "Animal uda diya!"
        : kind === "miss-bird"
          ? "Udti chidiya miss!"
          : "False start!";
  }

  private showRoast(seatId: number, kind: RoastKind, text: string): void {
    if (this.roastTimer !== null) {
      this.clearTimerById(this.roastTimer);
      this.roastTimer = null;
    }
    const lang = this.config.textLang;
    const titles: Record<RoastKind, string> = {
      "fly-animal":
        lang === "hi" ? "अरे! क्या कर दिया!" : lang === "hinglish" ? "Arre! Kya kar diya!" : "Oh no! What did you do!",
      "miss-bird":
        lang === "hi" ? "अरे! चूक गए!" : lang === "hinglish" ? "Arre! Chook gaye!" : "You missed it!",
      "false-start":
        lang === "hi" ? "धैर्य रखो!" : lang === "hinglish" ? "Dhairy rakho!" : "Too soon!",
      info: lang === "hi" ? "सुनो!" : lang === "hinglish" ? "Suno!" : "Listen!",
    };
    const emojis: Record<RoastKind, string> = {
      "fly-animal": "🐃💨",
      "miss-bird": "🪶💨",
      "false-start": "✋⚠️",
      info: "💡",
    };
    this.roast = {
      id: this.roastSeq++,
      seatId,
      kind,
      title: titles[kind],
      sub: text,
      emoji: emojis[kind],
    };
    this.roastTimer = this.later(() => {
      this.roast = null;
      this.roastTimer = null;
      this.emit();
    }, 2900);
  }

  private clearTimerById(id: number): void {
    window.clearTimeout(id);
    this.timers.delete(id);
  }

  private closeWindow(session: number): void {
    if (session !== this.sessionId || this.disposed) return;
    if (this.phase !== "window" || !this.item) return;

    this.phase = "reveal";
    this.cueStage = "idle";

    for (const s of this.participatingSeats()) {
      if (this.decided.has(s.id)) continue; // lift / early already evaluated
      if (this.lifts.has(s.id)) continue;
      if (this.item.canFly) {
        // Held through the whole window on a flying creature -> miss.
        s.outcome = "miss";
        s.outcomeToken += 1;
        this.applyMistake(s, "miss-bird");
        if (!s.isBot && navigator.vibrate) navigator.vibrate(60);
      } else {
        this.applyCorrectHold(s);
      }
    }

    // Fastest Finger bonus (+25) among correct lifts this round.
    const fastest = this.seats
      .filter((s) => this.inPlay(s) && s.outcome === "correct" && s.lastReactionMs !== null)
      .sort((a, b) => (a.lastReactionMs ?? 9999) - (b.lastReactionMs ?? 9999))[0];
    if (fastest && (fastest.lastReactionMs ?? Number.POSITIVE_INFINITY) <= this.windowMs) {
      fastest.isFastest = true;
      fastest.score += 25;
      fastest.lastGain = (fastest.lastGain ?? 0) + 25;
    }

    this.resolutionLine = this.buildResolutionLine();
    this.emit();

    const delay = this.roast ? 3000 : 1850;
    this.later(() => this.afterReveal(session), delay);
  }

  private buildResolutionLine(): string {
    const item = this.item;
    if (!item) return "";
    const lang = this.config.textLang;
    const name = item.labels[lang] ?? item.labels.hinglish;
    const anyFlyWrong = this.seats.some((s) => s.outcome === "wrong" || (s.outcome === "out" && s.outReason === "Animal uda diya!"));
    const anyMiss = this.seats.some((s) => s.outcome === "miss");
    if (anyFlyWrong) {
      return lang === "hi"
        ? `किसी ने ${name} उड़ा दिया! 😱`
        : lang === "hinglish"
          ? `Kisi ne ${name} uda diya! 😱`
          : `Someone launched ${name}! 😱`;
    }
    if (anyMiss) {
      return lang === "hi"
        ? `${name} उड़ गया — उठाना था! 🪶`
        : lang === "hinglish"
          ? `${name} ud gaya — uthana tha! 🪶`
          : `${name} flew — you had to lift! 🪶`;
    }
    if (item.canFly) {
      return lang === "hi"
        ? `शाबाश! ${name} पर सब तेज़! 🎉`
        : lang === "hinglish"
          ? `Shabash! ${name} par sab tez! 🎉`
          : `Nice! Everyone caught ${name}! 🎉`;
    }
    return lang === "hi"
      ? `सही! ${name} नहीं उड़ता — hold! 👏`
      : lang === "hinglish"
        ? `Sahi! ${name} nahi udta — hold! 👏`
        : `Correct! ${name} can't fly — hold! 👏`;
  }

  private afterReveal(session: number): void {
    if (session !== this.sessionId || this.disposed || this.paused) return;
    if (this.checkFinish()) {
      this.finishMatch();
      return;
    }
    this.round += 1;
    this.enterReady();
  }

  private checkFinish(): boolean {
    const rule = this.config.rule;
    if (rule === "quick15" || rule === "quick25") {
      const total = rule === "quick15" ? 15 : 25;
      return this.round >= total;
    }
    const alive = this.seats.filter((s) => s.alive);
    const primary = this.seats[0];
    if (this.config.mode === "solo" || rule === "endless") {
      if (primary && !primary.alive) return true;
      if (alive.length === 1 && primary && alive[0].id === primary.id) return true;
      return false;
    }
    // Local multiplayer elimination: last player standing.
    return alive.length <= 1;
  }

  private finishMatch(): void {
    this.phase = "finished";
    this.cueStage = "idle";
    this.clearTimers();
    this.roast = null;
    this.roastTimer = null;

    type RankedSeat = SeatResult & { avgLiftMs: number | null };
    const ranked: RankedSeat[] = this.seats
      .map((s): RankedSeat => {
        const decided = s.correctCount + s.wrongCount;
        const accuracy = decided === 0 ? 100 : Math.round((s.correctCount / decided) * 100);
        const avgLift = s.liftCount > 0 ? Math.round(s.reactionSum / s.liftCount) : null;
        return {
          seatId: s.id,
          name: s.name,
          isBot: s.isBot,
          position: s.position,
          score: s.score,
          correct: s.correctCount,
          wrong: s.wrongCount,
          bestStreak: s.bestStreak,
          fastestLiftMs: s.fastestLiftMs,
          avgLiftMs: avgLift,
          accuracy,
          alive: s.alive,
          rank: 0,
          isWinner: false,
        };
      })
      .sort((a, b) => {
        // In elimination rules, surviving players always rank above eliminated.
        if (this.config.rule !== "quick15" && this.config.rule !== "quick25" && a.alive !== b.alive) {
          return a.alive ? -1 : 1;
        }
        if (b.score !== a.score) return b.score - a.score;
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        const aAvg = a.avgLiftMs ?? Number.POSITIVE_INFINITY;
        const bAvg = b.avgLiftMs ?? Number.POSITIVE_INFINITY;
        if (aAvg !== bAvg) return aAvg - bAvg;
        return (a.fastestLiftMs ?? 99999) - (b.fastestLiftMs ?? 99999);
      })
      .map((r, i) => ({ ...r, rank: i + 1, isWinner: i === 0 }));

    const winnerId = ranked[0]?.seatId ?? null;
    const winnerSeat = winnerId !== null ? this.byId.get(winnerId) : undefined;
    // Solo: the human occupies seat 0 and wins only while still alive.
    // Party modes (pass2/table3/table4) are all-human hot-seat, so a human wins.
    const primarySeat = this.seats[0];
    const playerWon =
      this.config.mode === "solo"
        ? !!primarySeat && primarySeat.alive
        : !!winnerSeat && !winnerSeat.isBot;

    const rule = this.config.rule;
    const perfect =
      (rule === "quick15" || rule === "quick25") && this.seats.every((s) => s.wrongCount === 0);

    // Persist local profile.
    this.profile.gamesPlayed += 1;
    const humanScores = this.seats.filter((s) => !s.isBot).map((s) => s.score);
    this.profile.bestScore = Math.max(this.profile.bestScore, ...humanScores, 0);
    if (playerWon) this.profile.wins += 1;

    const endReason: MatchSummary["endReason"] =
      rule === "quick15" || rule === "quick25"
        ? "rounds-complete"
        : this.seats[0] && !this.seats[0].alive && this.config.mode === "solo"
          ? "player-eliminated"
          : "last-standing";

    const summary: MatchSummary = {
      mode: this.config.mode,
      rule,
      roundsPlayed: this.round,
      seats: ranked.map(({ avgLiftMs: _avg, ...rest }) => rest),
      winnerId,
      playerWon,
      perfect,
      newBadges: [],
      endReason,
    };
    summary.newBadges = evaluateBadges(this.profile, summary);
    saveProfile(this.profile);

    this.result = summary;
    this.audio.fanfare(playerWon || this.config.mode !== "solo");
    this.emit();
  }
}
