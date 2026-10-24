import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { getDb } from "@/src/infrastructure/db/database";
import { migrateFromAsyncStorage } from "@/src/infrastructure/db/asyncStorageMigration";
import { registerLocalProviderIfAvailable } from "@/src/infrastructure/ai/registerLocal";

// Native engine (llama.rn) is only present in dev/production builds.
registerLocalProviderIfAvailable();

export default function RootLayout() {
  useEffect(() => {
    // Open the database and run migrations as soon as the app starts.
    getDb()
      .then(migrateFromAsyncStorage)
      .catch((err) => console.warn("[MedVault] database init failed", err));
  }, []);
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
