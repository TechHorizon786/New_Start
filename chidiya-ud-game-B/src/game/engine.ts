// ---------------------------------------------------------------------------
// Chidiya Ud! — pure game logic: layout, timing, scoring, bots, item picker
// ---------------------------------------------------------------------------

import { HEAVY_BAIT_ITEMS, ITEMS } from "./items";
import type {
  BotProfileId,
  GameItem,
  GameMode,
  RuleId,
  SeatPosition,
  SpeedDifficulty,
  TextLang,
} from "./types";

export const HOLD_LOCK_MS = 400;
export const READY_ALL_DELAY_MS = 430;
export const DRAG_CANCEL_PX = 40;

// ----------------------------------------------------------------- layout ----
export interface SeatLayoutInfo {
  position: SeatPosition;
  /** Whole-card rotation for tabletop orientation (180 = opposite player). */
  tilt: number;
  keyCode: string;
  /** Short desktop key hint label. */
  keyLabel: string;
  slot: "top" | "middle" | "bottom";
}

/**
 * Logical seat id -> table position / orientation / keyboard fallback.
 * Seat 0 is always the primary (bottom) player.
 */
export function layoutFor(mode: GameMode, seatCount: number): SeatLayoutInfo[] {
  if (mode === "pass2" || (mode === "solo" && seatCount === 2)) {
    return [
      { position: "bottom", tilt: 0, keyCode: "Space", keyLabel: "Space", slot: "bottom" },
      { position: "top", tilt: 180, keyCode: "Enter", keyLabel: "Enter", slot: "top" },
    ];
  }

  if (mode === "table4") {
    return [
      { position: "top-left", tilt: 0, keyCode: "KeyQ", keyLabel: "Q", slot: "top" },
      { position: "top-right", tilt: 0, keyCode: "KeyP", keyLabel: "P", slot: "top" },
      { position: "bottom-left", tilt: 0, keyCode: "KeyZ", keyLabel: "Z", slot: "bottom" },
      { position: "bottom-right", tilt: 0, keyCode: "KeyM", keyLabel: "M", slot: "bottom" },
    ];
  }

  if (seatCount === 4) {
    // 1P vs 3 bots: human wide pad at bottom, three bots across the top.
    return [
      { position: "bottom", tilt: 0, keyCode: "Space", keyLabel: "Space", slot: "bottom" },
      { position: "top-left", tilt: -3, keyCode: "KeyQ", keyLabel: "Q", slot: "top" },
      { position: "top", tilt: 0, keyCode: "Enter", keyLabel: "Enter", slot: "top" },
      { position: "top-right", tilt: 3, keyCode: "KeyP", keyLabel: "P", slot: "top" },
    ];
  }

  // 3 seats (solo with 2 bots OR 3P tabletop): bottom wide + two top angled.
  return [
    { position: "bottom", tilt: 0, keyCode: "Space", keyLabel: "Space", slot: "bottom" },
    { position: "top-left", tilt: -3, keyCode: "KeyQ", keyLabel: "Q", slot: "top" },
    { position: "top-right", tilt: 3, keyCode: "KeyP", keyLabel: "P", slot: "top" },
  ];
}

// ----------------------------------------------------------------- timing ----
export function reactionWindowMs(speed: SpeedDifficulty, rule: RuleId, round: number): number {
  if (rule === "endless") {
    // Speed climbs every 5 rounds, floor at 450 ms.
    return Math.max(450, 1150 - Math.floor((round - 1) / 5) * 110);
  }
  if (speed === "easy") return 1400;
  if (speed === "hard") return 700;
  return 1000;
}

export function suspenseGapMs(rng: () => number, trickyBait: boolean): number {
  // 180 ms fast streak ... 420 ms tricky bait suspense.
  if (trickyBait) return 320 + Math.round(rng() * 100);
  return 180 + Math.round(rng() * 200);
}

export function estimateNameMs(text: string, lang: TextLang): number {
  const perChar = lang === "hi" ? 62 : 54;
  return Math.min(780, Math.max(430, text.length * perChar + 180));
}

// ---------------------------------------------------------------- scoring ----
export function streakMultiplier(streakAfterHit: number): number {
  if (streakAfterHit >= 10) return 3;
  if (streakAfterHit >= 6) return 2;
  if (streakAfterHit >= 3) return 1.5;
  return 1;
}

export function speedBonus(reactionMs: number, windowMs: number): number {
  const ratio = 1 - reactionMs / windowMs;
  return Math.max(1, Math.min(50, Math.round(50 * ratio)));
}

export function formatMs(ms: number | null | undefined): string {
  if (ms == null) return "—";
  return `${Math.round(ms)}ms`;
}

// ------------------------------------------------------------- bot profiles --
export interface BotProfile {
  id: BotProfileId;
  name: string;
  emoji: string;
  tagline: { hi: string; hinglish: string; en: string };
  /** Reaction range in ms. */
  reaction: [number, number];
  /** Chance of wrongly lifting a non-flying animal. */
  mistakeChance: number;
  /** Chance of missing a flying creature entirely. */
  missChance: number;
  accent: string;
}

export const BOT_PROFILES: Record<BotProfileId, BotProfile> = {
  chintu: {
    id: "chintu",
    name: "Chintu",
    emoji: "🐣",
    tagline: {
      hi: "आसान • भोला-भाला",
      hinglish: "Easy • Bhola-bhala",
      en: "Easy • Goofy beginner",
    },
    reaction: [650, 1150],
    mistakeChance: 0.28,
    missChance: 0.1,
    accent: "#20b457",
  },
  raju: {
    id: "raju",
    name: "Raju",
    emoji: "🐵",
    tagline: {
      hi: "मध्यम • पक्का खिलाड़ी",
      hinglish: "Medium • Pakka player",
      en: "Medium • Steady player",
    },
    reaction: [420, 820],
    mistakeChance: 0.16,
    missChance: 0.05,
    accent: "#11a3dd",
  },
  ustad: {
    id: "ustad",
    name: "Ustad",
    emoji: "🦅",
    tagline: {
      hi: "कठिन • तेज़ तर्रार",
      hinglish: "Hard • Tez tarraar",
      en: "Hard • Lightning reflexes",
    },
    reaction: [260, 540],
    mistakeChance: 0.07,
    missChance: 0.02,
    accent: "#7c3aed",
  },
};

export interface BotDecision {
  lifts: boolean;
  atMs: number | null;
  mistaken: boolean;
}

export function botDecide(
  profileId: BotProfileId,
  item: GameItem,
  windowMs: number,
  rng: () => number,
): BotDecision {
  const p = BOT_PROFILES[profileId];
  if (item.canFly) {
    if (rng() < p.missChance) return { lifts: false, atMs: null, mistaken: false };
    const lo = Math.min(p.reaction[0], windowMs * 0.55);
    const hi = Math.min(p.reaction[1], windowMs * 0.92);
    const at = Math.max(150, Math.min(windowMs - 30, lo + rng() * Math.max(40, hi - lo)));
    return { lifts: true, atMs: Math.round(at), mistaken: false };
  }
  // Non-flyer: small chance to accidentally "fly" it (the core childhood trap).
  if (rng() < p.mistakeChance) {
    const at = windowMs * (0.35 + rng() * 0.55);
    return { lifts: true, atMs: Math.round(at), mistaken: true };
  }
  return { lifts: false, atMs: null, mistaken: false };
}

// ------------------------------------------------------------- item picker ---
export interface PickContext {
  round: number;
  rng: () => number;
  /** Consecutive flying items immediately before this pick. */
  flyStreak: number;
  recentIds: string[];
  /** Scripted first round (Chidiya) for onboarding. */
  scriptedFirst?: boolean;
}

export function pickNextItem(ctx: PickContext): GameItem {
  if (ctx.scriptedFirst && ctx.round === 1) {
    const first = ITEMS.find((i) => i.labels.hinglish === "Chidiya");
    if (first) return first;
  }

  const rng = ctx.rng;

  // Rhythm bait: after 3-4 flying creatures, deliberately drop a heavy animal.
  const forceBait =
    ctx.flyStreak >= 4 || (ctx.flyStreak >= 3 && rng() < 0.78);

  if (forceBait && HEAVY_BAIT_ITEMS.length > 0) {
    const pool = HEAVY_BAIT_ITEMS.filter((i) => !ctx.recentIds.includes(i.id));
    const list = pool.length > 0 ? pool : HEAVY_BAIT_ITEMS;
    return list[Math.floor(rng() * list.length)];
  }

  const wantFly = rng() < 0.52;
  let candidates = ITEMS.filter((i) => i.canFly === wantFly);

  // Ease the opening rounds with easy/medium entries; bring tricky in later.
  if (ctx.round <= 2) {
    candidates = candidates.filter((i) => i.difficulty === "easy");
  } else if (ctx.round <= 5) {
    candidates = candidates.filter((i) => i.difficulty !== "tricky" || rng() < 0.5);
  }

  const notRecent = candidates.filter((i) => !ctx.recentIds.includes(i.id));
  if (notRecent.length > 0) candidates = notRecent;
  if (candidates.length === 0) return ITEMS[Math.floor(rng() * ITEMS.length)];
  return candidates[Math.floor(rng() * candidates.length)];
}

// ---------------------------------------------------------------- roasts -----
function fill(tpl: string, name: string): string {
  return tpl.split("{name}").join(name);
}

const FLY_ANIMAL_ROAST: Record<TextLang, string[]> = {
  hi: [
    "अरे! {name} कब से उड़ने लगा? 😮",
    "रुको-रुको! {name} के तो पंख ही नहीं!",
    "वाह! {name} को भी आसमान में भेज दिया!",
    "{name} उड़ा दिया! अब बोलो 'चिड़िया उड़'! 😂",
  ],
  hinglish: [
    "Arre! {name} kab se udne laga? 😮",
    "Ruko-ruko! {name} ke to pankh hi nahi!",
    "Wah! {name} ko bhi uda diya! 😂",
    "{name} udane ka naya record! 🐃💨",
  ],
  en: [
    "Whoa! {name} doesn't have wings! 😮",
    "Hold up — {name} can't fly!",
    "You just launched {name} into the sky! 😂",
    "{name} Airlines is now boarding! 🐃✈️",
  ],
};

const MISS_BIRD_ROAST: Record<TextLang, string[]> = {
  hi: [
    "अरे! {name} उड़ गया, और तुम बैठे रहे! 🪶",
    "देखो! {name} ने उड़ान भर ली, उठाना था!",
    "{name} बोला 'अलविदा' और तुम सो गए!",
  ],
  hinglish: [
    "Arre! {name} ud gaya, aur tum reh gaye! 🪶",
    "Uthao! {name} ud raha tha — miss ho gaya!",
    "{name} ne udaan bhar li, tum hold karte rahe!",
  ],
  en: [
    "Too slow! {name} flew away! 🪶",
    "Missed it! {name} was flying — lift!",
    "{name} took off while you held the pad!",
  ],
};

const FALSE_START_ROAST: Record<TextLang, string[]> = {
  hi: [
    "इतनी जल्दी क्या है? 'उड़!' तो बोला ही नहीं! ✋",
    "फॉल्स स्टार्ट! पहले पूरा नाम सुनो, फिर उड़!",
    "अरे धैर्य! 'Ud!' का इंतज़ार करो!",
  ],
  hinglish: [
    "Itni jaldi kya hai? 'Ud!' toh bola hi nahi! ✋",
    "False start! Pehle cue suno, phir lift karo!",
    "Hey jaldi-baaz! 'Ud!' ka wait karo!",
  ],
  en: [
    "False start! Wait for the 'Ud!' call! ✋",
    "Too soon! Listen for 'Ud!' before lifting.",
    "Hold your horses — the call hasn't landed!",
  ],
};

function pick(arr: string[], rng: () => number): string {
  return arr[Math.floor(rng() * arr.length)];
}

export function roastFor(
  item: GameItem,
  lang: TextLang,
  kind: "fly-animal" | "miss-bird" | "false-start",
  rng: () => number = Math.random,
): string {
  const name = item.labels[lang] ?? item.labels.hinglish;
  if (kind === "fly-animal" && item.roast?.[lang]) return item.roast[lang] as string;
  if (kind === "fly-animal") return fill(pick(FLY_ANIMAL_ROAST[lang], rng), name);
  if (kind === "miss-bird") return fill(pick(MISS_BIRD_ROAST[lang], rng), name);
  return pick(FALSE_START_ROAST[lang], rng);
}

// ----------------------------------------------------------------- misc ------
export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RULE_META: Record<
  RuleId,
  {
    name: { hi: string; hinglish: string; en: string };
    short: string;
    emoji: string;
    blurb: { hi: string; hinglish: string; en: string };
    color: string;
    rounds?: number;
    soloOnly?: boolean;
  }
> = {
  classic: {
    name: { hi: "क्लासिक इंस्टेंट-आउट", hinglish: "Classic Instant-Out", en: "Classic Instant-Out" },
    short: "Classic",
    emoji: "💥",
    blurb: {
      hi: "एक गलती = OUT! आखिरी खिलाड़ी जीतता है।",
      hinglish: "Ek galti = OUT! Last player standing jeetega.",
      en: "One mistake = OUT. Last player standing wins.",
    },
    color: "#ff4d6d",
  },
  lives3: {
    name: { hi: "3-लाइव्स आर्केड", hinglish: "3-Lives Arcade", en: "3-Lives Arcade" },
    short: "3 Lives",
    emoji: "❤️",
    blurb: {
      hi: "3 दिल मिलेंगे; तीन गलतियों पर OUT।",
      hinglish: "3 hearts; 3 galtiyon par OUT.",
      en: "Three hearts — out after three mistakes.",
    },
    color: "#ef4444",
  },
  quick15: {
    name: { hi: "क्विक स्कोर • 15", hinglish: "Quick Score 15", en: "Quick Score · 15" },
    short: "15 Rounds",
    emoji: "⏱️",
    blurb: {
      hi: "15 राउंड, सब खेलते रहेंगे; सबसे ज़्यादा स्कोर जीतता है।",
      hinglish: "15 rounds, everyone plays; highest score wins.",
      en: "15 rounds, no elimination; highest score wins.",
    },
    color: "#11a3dd",
    rounds: 15,
  },
  quick25: {
    name: { hi: "क्विक स्कोर • 25", hinglish: "Quick Score 25", en: "Quick Score · 25" },
    short: "25 Rounds",
    emoji: "🏁",
    blurb: {
      hi: "25 राउंड का लंबा मुकाबला; पेनल्टी -50।",
      hinglish: "25 rounds; galat lift par -50 penalty.",
      en: "25 rounds with -50 penalties. Best score wins.",
    },
    color: "#7c3aed",
    rounds: 25,
  },
  endless: {
    name: { hi: "एंडलेस रश", hinglish: "Endless Rush", en: "Endless Rush" },
    short: "Endless",
    emoji: "🚀",
    blurb: {
      hi: "स्पीड हर 5 राउंड में बढ़ेगी जब तक OUT न हो जाओ!",
      hinglish: "Speed har 5 rounds mein badhegi, OUT tak!",
      en: "Speed ramps every 5 rounds until you bail.",
    },
    color: "#20b457",
    soloOnly: true,
  },
  fastest: {
    name: { hi: "फास्टेस्ट फिंगर", hinglish: "Fastest Finger", en: "Fastest Finger" },
    short: "Fastest Finger",
    emoji: "🏁",
    blurb: {
      hi: "उड़ने वाले पर सबसे तेज़ को बोनस, आख़िरी खिलाड़ी OUT। न उड़ने वाले पर पहली और आख़िरी lift OUT।",
      hinglish: "Flyer par fastest ko bonus, last OUT. Non-flyer par first aur last lift OUT.",
      en: "On flyers, fastest gets a bonus and last is OUT. On non-flyers, first and last lifts are OUT.",
    },
    color: "#f59e0b",
  },
};

export const MODE_META: Record<
  GameMode,
  {
    name: { hi: string; hinglish: string; en: string };
    emoji: string;
    blurb: { hi: string; hinglish: string; en: string };
    players: string;
  }
> = {
  solo: {
    name: { hi: "1P vs बॉट्स", hinglish: "1P vs Bots", en: "Solo vs Bots" },
    emoji: "🤖",
    players: "1 Human + 1–3 Bots",
    blurb: {
      hi: "अपने पैड पर खेलो; टेबल साइज़ 2–4 सीट और बॉट डिफ़िकल्टी चुनो।",
      hinglish: "Bottom pad par khelo; 2–4 seats aur bot difficulty chuno.",
      en: "Play the bottom pad; pick 2–4 seats and bot smarts.",
    },
  },
  pass2: {
    name: { hi: "2P पास-एंड-प्ले", hinglish: "2P Pass & Play", en: "2P Pass & Play" },
    emoji: "👥",
    players: "2 Humans",
    blurb: {
      hi: "स्क्रीन के दो आधे — ऊपर वाला 180° घुमा हुआ।",
      hinglish: "Do opposite halves; top half 180° rotated.",
      en: "Two opposite halves; the top pad is rotated 180°.",
    },
  },
  table3: {
    name: { hi: "3P टेबलटॉप", hinglish: "3P Tabletop", en: "3P Tabletop" },
    emoji: "🧩",
    players: "3 Humans",
    blurb: {
      hi: "नीचे एक चौड़ा पैड + ऊपर बाएँ/दाएँ दो एंगल्ड पैड।",
      hinglish: "Bottom wide pad + top-left/top-right angled pads.",
      en: "Wide bottom pad plus two angled top pads.",
    },
  },
  table4: {
    name: { hi: "4P टेबलटॉप", hinglish: "4P Tabletop", en: "4P Tabletop" },
    emoji: "🪑",
    players: "4 Humans",
    blurb: {
      hi: "चारों कोनों पर पैड, बीच में शेयर्ड प्रॉम्प्ट रिंग।",
      hinglish: "Chaaron corners pads, center shared prompt ring.",
      en: "Four corner pads with a shared prompt ring in the center.",
    },
  },
};
