// ---------------------------------------------------------------------------
// Chidiya Ud! — 100% offline profile, stats & 12 badges (localStorage JSON)
// ---------------------------------------------------------------------------

import type { DraftConfig, MatchSummary, TextLang, VoiceLang } from "./types";

const STORAGE_KEY = "chidiya-ud-profile-v1";

export interface ProfileSettings {
  textLang: TextLang;
  voiceLang: VoiceLang;
  voiceOn: boolean;
  sfxOn: boolean;
  speed: DraftConfig["speed"];
}

export interface Profile {
  bestScore: number;
  longestStreak: number;
  fastestLiftMs: number | null;
  totalSaved: number;
  /** "Bhains Udane Ka Record" — non-flyers accidentally flown. */
  totalFlown: number;
  gamesPlayed: number;
  wins: number;
  badges: string[];
  playerNames: string[];
  settings: ProfileSettings;
}

export const DEFAULT_PROFILE: Profile = {
  bestScore: 0,
  longestStreak: 0,
  fastestLiftMs: null,
  totalSaved: 0,
  totalFlown: 0,
  gamesPlayed: 0,
  wins: 0,
  badges: [],
  playerNames: ["Aarav", "Diya", "Kabir", "Meera"],
  settings: {
    textLang: "hi",
    voiceLang: "hinglish",
    voiceOn: true,
    sfxOn: true,
    speed: "easy",
  },
};

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredCloneSafe(DEFAULT_PROFILE);
    const parsed = JSON.parse(raw) as Partial<Profile>;
    return {
      ...structuredCloneSafe(DEFAULT_PROFILE),
      ...parsed,
      settings: { ...DEFAULT_PROFILE.settings, ...(parsed.settings ?? {}) },
      playerNames:
        Array.isArray(parsed.playerNames) && parsed.playerNames.length === 4
          ? parsed.playerNames
          : [...DEFAULT_PROFILE.playerNames],
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
    };
  } catch {
    return structuredCloneSafe(DEFAULT_PROFILE);
  }
}

export function saveProfile(profile: Profile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    /* storage unavailable — game still works in-memory */
  }
}

function structuredCloneSafe<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

// ----------------------------------------------------------------- badges ----
export interface BadgeDef {
  id: string;
  emoji: string;
  name: { hi: string; hinglish: string; en: string };
  desc: { hi: string; hinglish: string; en: string };
  check: (p: Profile, last: MatchSummary | null) => boolean;
}

export const BADGES: BadgeDef[] = [
  {
    id: "first-flight",
    emoji: "🐣",
    name: { hi: "पहली उड़ान", hinglish: "First Flight", en: "First Flight" },
    desc: {
      hi: "अपना पहला मैच पूरा करो",
      hinglish: "Khelo apna pehla match",
      en: "Finish your very first match",
    },
    check: (p) => p.gamesPlayed >= 1,
  },
  {
    id: "hattrick-3",
    emoji: "🔥",
    name: { hi: "हैट-ट्रिक", hinglish: "Hat-Trick", en: "Hat-Trick" },
    desc: {
      hi: "3 लगातार सही जवाब",
      hinglish: "3 sahi streak",
      en: "Reach a 3-hit streak",
    },
    check: (p) => p.longestStreak >= 3,
  },
  {
    id: "on-fire-6",
    emoji: "🚀",
    name: { hi: "आग लगा दी", hinglish: "On Fire", en: "On Fire" },
    desc: {
      hi: "6 लगातार सही जवाब",
      hinglish: "6 sahi streak",
      en: "Reach a 6-hit streak",
    },
    check: (p) => p.longestStreak >= 6,
  },
  {
    id: "das-ka-dum-10",
    emoji: "👑",
    name: { hi: "दस का दम", hinglish: "Das Ka Dum", en: "Ten-Hit King" },
    desc: {
      hi: "10 लगातार सही जवाब",
      hinglish: "10 sahi streak",
      en: "Reach a 10-hit streak",
    },
    check: (p) => p.longestStreak >= 10,
  },
  {
    id: "bijli-ungli-350",
    emoji: "⚡",
    name: { hi: "बिजली उंगली", hinglish: "Bijli Ungli", en: "Lightning Finger" },
    desc: {
      hi: "350ms से तेज़ सही लिफ्ट",
      hinglish: "350ms se tez lift",
      en: "Correct lift under 350 ms",
    },
    check: (p) => p.fastestLiftMs != null && p.fastestLiftMs <= 350,
  },
  {
    id: "supersonic-220",
    emoji: "🦸",
    name: { hi: "सुपरसोनिक", hinglish: "Supersonic", en: "Supersonic" },
    desc: {
      hi: "220ms से भी तेज़!",
      hinglish: "220ms se bhi tez!",
      en: "Correct lift under 220 ms",
    },
    check: (p) => p.fastestLiftMs != null && p.fastestLiftMs <= 220,
  },
  {
    id: "rakshak-50",
    emoji: "🛟",
    name: { hi: "पंख रक्षक", hinglish: "Pankh Rakshak", en: "Wing Guardian" },
    desc: {
      hi: "50 जानवरों को सही बचाओ",
      hinglish: "50 animals sahi save karo",
      en: "Make 50 correct calls",
    },
    check: (p) => p.totalSaved >= 50,
  },
  {
    id: "bhains-record-10",
    emoji: "🐃",
    name: {
      hi: "भैंस उड़ाने का रिकॉर्ड",
      hinglish: "Bhains Udane Ka Record",
      en: "Buffalo Launch Record",
    },
    desc: {
      hi: "गलती से 10 न उड़ने वाले उड़ाओ",
      hinglish: "Galti se 10 non-flyers uda o",
      en: "Accidentally fly 10 non-flyers",
    },
    check: (p) => p.totalFlown >= 10,
  },
  {
    id: "score-500",
    emoji: "💯",
    name: { hi: "पांच सौ का पंजा", hinglish: "500 Club", en: "500 Club" },
    desc: {
      hi: "एक मैच में 500+ स्कोर",
      hinglish: "Ek match mein 500+ score",
      en: "Score 500+ in one match",
    },
    check: (p) => p.bestScore >= 500,
  },
  {
    id: "tabletop-champ-4p",
    emoji: "🏆",
    name: { hi: "चार दिशाओं का चैंपियन", hinglish: "Tabletop Champion", en: "Tabletop Champion" },
    desc: {
      hi: "4P टेबलटॉप मैच जीतो",
      hinglish: "4P tabletop match jeeto",
      en: "Win a 4-player tabletop match",
    },
    check: (_p, last) => !!last && last.mode === "table4" && last.playerWon,
  },
  {
    id: "endless-yatri-10",
    emoji: "🛸",
    name: { hi: "एंडलेस यात्री", hinglish: "Endless Yatri", en: "Endless Traveller" },
    desc: {
      hi: "Endless में 10+ राउंड टिको",
      hinglish: "Endless mein 10+ rounds tik o",
      en: "Survive 10+ Endless rounds",
    },
    check: (_p, last) => !!last && last.rule === "endless" && last.roundsPlayed >= 10,
  },
  {
    id: "perfect-party",
    emoji: "🌟",
    name: { hi: "परफेक्ट पार्टी", hinglish: "Perfect Party", en: "Perfect Party" },
    desc: {
      hi: "बिना किसी गलती के 15/25 राउंड पूरे",
      hinglish: "Bina galti ke Quick Score complete",
      en: "Finish a Quick Score game with zero mistakes",
    },
    check: (_p, last) => !!last && last.perfect,
  },
];

/** Evaluates badges against the updated profile; mutates p.badges and returns newly earned ids. */
export function evaluateBadges(profile: Profile, last: MatchSummary | null): string[] {
  const newly: string[] = [];
  for (const badge of BADGES) {
    if (!profile.badges.includes(badge.id) && badge.check(profile, last)) {
      profile.badges.push(badge.id);
      newly.push(badge.id);
    }
  }
  return newly;
}
