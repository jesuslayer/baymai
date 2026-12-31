import { useCallback, useEffect, useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { getDb, resetDatabase } from "@/src/infrastructure/db/database";
import { migrateFromAsyncStorage } from "@/src/infrastructure/db/asyncStorageMigration";
import { emergencyRepo, settingsRepo } from "@/src/infrastructure/db/repositories";
import { deleteAllStoredFiles } from "@/src/infrastructure/files/documentStore";
import { registerLocalProviderIfAvailable } from "@/src/infrastructure/ai/registerLocal";
import { applyLanguageSetting } from "@/src/i18n";
import { StartGate, type GateState } from "@/src/components/StartGate";

// Native engine (llama.rn) is only present in dev/production builds.
registerLocalProviderIfAvailable();

export default function RootLayout() {
  const [gate, setGate] = useState<GateState>("loading");
  const [number, setNumber] = useState("");

  // Open the database, run migrations and apply the stored language before showing anything.
  const start = useCallback(async () => {
    setGate("loading");
    try {
      await getDb();
      await migrateFromAsyncStorage();
      const stored = await settingsRepo.get("language");
      if (stored === "es" || stored === "en") applyLanguageSetting(stored);
      setNumber(await emergencyRepo.getNumber());
      setGate((await settingsRepo.get("notice_accepted")) === "true" ? "ready" : "notice");
    } catch (err) {
      console.warn("[BayMai] database init failed", err);
      setGate("error");
    }
  }, []);

  useEffect(() => {
    void start();
  }, [start]);

  const accept = async (emergencyNumber: string) => {
    try {
      await emergencyRepo.setNumber(emergencyNumber);
      await settingsRepo.set("notice_accepted", "true");
      setGate("ready");
    } catch {
      setGate("error");
    }
  };

  const reset = async () => {
    try {
      await resetDatabase();
      deleteAllStoredFiles();
    } catch (err) {
      console.warn("[BayMai] reset failed", err);
    }
    await start();
  };

  return (
    <>
      <StatusBar style="dark" />
      {/* Mounted only when ready: screens read the database at once, and screen readers must not reach past the notice. */}
      {gate === "ready" && <Stack screenOptions={{ headerShown: false }} />}
      <StartGate state={gate} emergencyNumber={number} onAccept={accept} onRetry={start} onReset={reset} />
    </>
  );
}
