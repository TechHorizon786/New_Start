// ---------------------------------------------------------------------------
// Chidiya Ud! — shared domain types
// ---------------------------------------------------------------------------

export type TextLang = "hi" | "hinglish" | "en";
export type VoiceLang = "hi" | "hinglish" | "en";

export type GameMode = "solo" | "pass2" | "table3" | "table4";

export type RuleId = "classic" | "lives3" | "quick15" | "quick25" | "endless" | "fastest";

export type BotProfileId = "chintu" | "raju" | "ustad";

export type SpeedDifficulty = "easy" | "medium" | "hard";

export type ItemDifficulty = "easy" | "medium" | "tricky";

export type ItemCategory = "bird" | "insect" | "animal" | "aquatic" | "tricky";

export interface ItemLabels {
  hi: string;
  hinglish: string;
  en: string;
}

export interface GameItem {
  id: string;
  category: ItemCategory;
  canFly: boolean;
  difficulty: ItemDifficulty;
  emoji: string;
  labels: ItemLabels;
  /** Optional per-item funny roast lines (otherwise templates are used). */
  roast?: Partial<Record<TextLang, string>>;
}

export interface SeatConfig {
  id: number;
  name: string;
  isBot: boolean;
  botProfile?: BotProfileId;
}

export interface MatchConfig {
  mode: GameMode;
  rule: RuleId;
  speed: SpeedDifficulty;
  textLang: TextLang;
  voiceLang: VoiceLang;
  voiceOn: boolean;
  sfxOn: boolean;
  seats: SeatConfig[];
}

export type SeatPosition =
  | "bottom"
  | "top"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

/** Visual / interaction state of one seat for the current round. */
export type SeatOutcome =
  | "idle" // eliminated / not participating
  | "waiting" // must press & hold the pad
  | "holding" // press detected, counting toward 400 ms lock
  | "ready" // hold locked, waiting for cue
  | "lift-early" // false start before "Ud!"
  | "correct" // correct lift of a flying creature
  | "wrong" // incorrectly lifted a non-flyer ("Animal uda diya")
  | "miss" // failed to lift a flying creature
  | "safe-hold" // correctly kept holding a non-flyer
  | "out"; // eliminated stamp shown

export interface SeatRuntime {
  id: number;
  name: string;
  isBot: boolean;
  botProfile?: BotProfileId;
  position: SeatPosition;
  /** Whole-card rotation in degrees so opposite players see upright content. */
  tilt: number;
  keyCode: string;

  // --- live pointer / hold interaction ---
  activePointerId: number | null;
  physicalHeld: boolean;
  /** A quick tap during ready latches a virtual hold for accessibility. */
  latched: boolean;
  pressActive: boolean;
  downAt: number | null;
  holdProgress: number;
  startX: number;
  startY: number;
  dragFired: boolean;

  // --- match state ---
  alive: boolean;
  hearts: number;
  maxHearts: number;
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  wrongCount: number;
  fastestLiftMs: number | null;
  lastReactionMs: number | null;
  /** Sum of correct lift reaction times (tie-breaker average). */
  reactionSum: number;
  liftCount: number;
  lastGain: number | null;
  isFastest: boolean;
  outcome: SeatOutcome;
  /** Increments every time an outcome is assigned (retriggers animations). */
  outcomeToken: number;
  outReason: string | null;
}

export type RoundPhase = "ready" | "cue" | "window" | "reveal" | "finished";

export type CueStage = "idle" | "name" | "ud";

export type RoastKind = "fly-animal" | "miss-bird" | "false-start" | "info";

export interface RoastMessage {
  id: number;
  seatId: number;
  kind: RoastKind;
  title: string;
  sub: string;
  emoji: string;
}

export interface SeatResult {
  seatId: number;
  name: string;
  isBot: boolean;
  position: SeatPosition;
  score: number;
  correct: number;
  wrong: number;
  bestStreak: number;
  fastestLiftMs: number | null;
  accuracy: number;
  alive: boolean;
  rank: number;
  isWinner: boolean;
}

export interface MatchSummary {
  mode: GameMode;
  rule: RuleId;
  roundsPlayed: number;
  seats: SeatResult[];
  winnerId: number | null;
  playerWon: boolean;
  perfect: boolean;
  newBadges: string[];
  endReason: "last-standing" | "rounds-complete" | "player-eliminated";
}

export interface DraftConfig {
  mode: GameMode;
  rule: RuleId;
  speed: SpeedDifficulty;
  textLang: TextLang;
  voiceLang: VoiceLang;
  voiceOn: boolean;
  sfxOn: boolean;
}
