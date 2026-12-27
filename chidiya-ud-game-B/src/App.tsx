import { useState } from "react";
import GameScreen from "@/components/ArenaScreen";
import HomeScreen from "@/components/HomeScreen";
import SetupScreen from "@/components/SetupScreen";
import { loadProfile, saveProfile, type Profile } from "@/game/storage";
import type { DraftConfig, MatchConfig } from "@/game/types";

type Screen =
  | { name: "home" }
  | { name: "setup"; draft: DraftConfig }
  | { name: "game"; config: MatchConfig };

export default function App() {
  const [profile, setProfile] = useState<Profile>(() => loadProfile());
  const [screen, setScreen] = useState<Screen>({ name: "home" });

  const updateSettings = (patch: Partial<Profile["settings"]>) => {
    setProfile((p) => {
      const next: Profile = { ...p, settings: { ...p.settings, ...patch } };
      saveProfile(next);
      return next;
    });
  };

  const saveNames = (names: string[]) => {
    setProfile((p) => {
      const next: Profile = { ...p, playerNames: names };
      saveProfile(next);
      return next;
    });
  };

  const startMatch = (config: MatchConfig) => {
    updateSettings({
      textLang: config.textLang,
      voiceLang: config.voiceLang,
      voiceOn: config.voiceOn,
      sfxOn: config.sfxOn,
      speed: config.speed,
    });
    setScreen({ name: "game", config });
  };

  const goHome = () => {
    // The match engine persists stats directly; pull the fresh copy.
    setProfile(loadProfile());
    setScreen({ name: "home" });
  };

  return (
    <div className="min-h-dvh bg-paper font-display text-ink">
      {screen.name === "home" && (
        <HomeScreen profile={profile} onStart={(draft) => setScreen({ name: "setup", draft })} />
      )}

      {screen.name === "setup" && (
        <SetupScreen
          draft={screen.draft}
          profile={profile}
          onBack={() => setScreen({ name: "home" })}
          onStart={startMatch}
          onSaveNames={saveNames}
        />
      )}

      {screen.name === "game" && (
        <GameScreen
          config={screen.config}
          onHome={goHome}
          onSettingsChange={updateSettings}
        />
      )}
    </div>
  );
}
