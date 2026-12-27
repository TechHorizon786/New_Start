/* Temporary SSR smoke test for the main screens. */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import HomeScreen from "./src/components/HomeScreen";
import SetupScreen from "./src/components/SetupScreen";
import SummaryScreen from "./src/components/SummaryScreen";
import { DEFAULT_PROFILE } from "./src/game/storage";
import type { MatchSummary } from "./src/game/types";

const profile = {
  ...DEFAULT_PROFILE,
  badges: ["first-flight", "bhains-record-10", "tabletop-champ-4p"],
  bestScore: 1250,
  longestStreak: 7,
  fastestLiftMs: 210,
  totalSaved: 64,
  totalFlown: 12,
  gamesPlayed: 9,
  wins: 6,
};

const homeHtml = renderToStaticMarkup(createElement(HomeScreen, { profile, onStart: () => undefined }));
console.log("Home bytes:", homeHtml.length);
if (!homeHtml.includes("Chidiya Ud")) throw new Error("home missing brand");
if (!homeHtml.includes("चिड़िया")) throw new Error("home missing Hindi title");
if (!homeHtml.includes("Bhains")) throw new Error("home missing marquee content");

const setupHtml = renderToStaticMarkup(
  createElement(SetupScreen, {
    draft: {
      mode: "solo",
      rule: "classic",
      speed: "easy",
      textLang: "hi",
      voiceLang: "hinglish",
      voiceOn: true,
      sfxOn: true,
    },
    profile,
    onBack: () => undefined,
    onStart: () => undefined,
    onSaveNames: () => undefined,
  }),
);
console.log("Setup bytes:", setupHtml.length);
if (!setupHtml.includes("Seat Setup")) throw new Error("setup missing heading");
if (!setupHtml.includes("Chintu")) throw new Error("setup missing bot profiles");

const summary: MatchSummary = {
  mode: "table4",
  rule: "classic",
  roundsPlayed: 9,
  seats: [
    {
      seatId: 0,
      name: "Aarav",
      isBot: false,
      position: "bottom-left",
      score: 820,
      correct: 8,
      wrong: 1,
      bestStreak: 4,
      fastestLiftMs: 280,
      accuracy: 89,
      alive: true,
      rank: 1,
      isWinner: true,
    },
    {
      seatId: 1,
      name: "Diya",
      isBot: false,
      position: "top-left",
      score: 640,
      correct: 7,
      wrong: 2,
      bestStreak: 3,
      fastestLiftMs: 330,
      accuracy: 78,
      alive: false,
      rank: 2,
      isWinner: false,
    },
  ],
  winnerId: 0,
  playerWon: true,
  perfect: false,
  newBadges: ["tabletop-champ-4p"],
  endReason: "last-standing",
};
const sumHtml = renderToStaticMarkup(
  createElement(SummaryScreen, { summary, profile, onRematch: () => undefined, onHome: () => undefined }),
);
console.log("Summary bytes:", sumHtml.length);
if (!sumHtml.includes("Vijeta")) throw new Error("summary missing winner label");
if (!sumHtml.includes("Tabletop Champion")) throw new Error("summary missing new badge");

console.log("\n✅ UI SSR SMOKE TESTS PASSED\n");
