import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { getDb } from "@/src/infrastructure/db/database";
import { migrateFromAsyncStorage } from "@/src/infrastructure/db/asyncStorageMigration";
import { settingsRepo } from "@/src/infrastructure/db/repositories";
import { registerLocalProviderIfAvailable } from "@/src/infrastructure/ai/registerLocal";
import { applyLanguageSetting, type LanguageSetting } from "@/src/i18n";

// Native engine (llama.rn) is only present in dev/production builds.
registerLocalProviderIfAvailable();

export default function RootLayout() {
  useEffect(() => {
    // Open the database, run migrations and apply the stored language as soon as the app starts.
    getDb()
      .then(migrateFromAsyncStorage)
      .then(() => settingsRepo.get("language"))
      .then((stored) => {
        if (stored === "es" || stored === "en") applyLanguageSetting(stored as LanguageSetting);
      })
      .catch((err) => console.warn("[MedVault] database init failed", err));
  }, []);
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
