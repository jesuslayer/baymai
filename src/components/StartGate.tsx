import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Screen } from "@/src/components/Screen";
import { colors, spacing } from "@/src/theme";
import { useT } from "@/src/i18n";
import { sanitizePhone } from "@/src/utils/phone";

/** Covers the app while the database opens, when it cannot be opened, and until the notice is accepted. */
export type GateState = "loading" | "error" | "notice" | "ready";

type Props = {
  state: GateState;
  emergencyNumber: string;
  onAccept: (emergencyNumber: string) => void;
  onRetry: () => void;
  onReset: () => void;
};

export function StartGate({ state, ...props }: Props) {
  if (state === "ready") return null;
  return (
    <View style={styles.cover}>
      {state === "loading" && (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      )}
      {state === "error" && <DatabaseError onRetry={props.onRetry} onReset={props.onReset} />}
      {state === "notice" && <Notice emergencyNumber={props.emergencyNumber} onAccept={props.onAccept} />}
    </View>
  );
}

function Notice({ emergencyNumber, onAccept }: Pick<Props, "emergencyNumber" | "onAccept">) {
  const { t } = useT();
  const [number, setNumber] = useState(emergencyNumber);
  const accept = () => {
    const clean = sanitizePhone(number);
    if (clean) onAccept(clean);
    else Alert.alert(t("settings.missingNumberTitle"), t("settings.missingNumberBody"));
  };
  return (
    <Screen>
      <Text style={styles.kicker}>{t("start.kicker")}</Text>
      <Text style={styles.title}>{t("start.title")}</Text>
      <Text style={styles.body}>{t("start.point1")}</Text>
      <Text style={styles.body}>{t("start.point2")}</Text>
      <Text style={styles.body}>{t("start.point3")}</Text>
      <View>
        <Text style={styles.label}>{t("start.numberLabel")}</Text>
        <TextInput
          value={number}
          onChangeText={setNumber}
          keyboardType="phone-pad"
          style={styles.input}
          accessibilityLabel={t("start.numberLabel")}
        />
        <Text style={styles.hint}>{t("start.numberBody")}</Text>
      </View>
      <Pressable style={styles.primary} onPress={accept} accessibilityRole="button">
        <Text style={styles.primaryText}>{t("start.accept")}</Text>
      </Pressable>
    </Screen>
  );
}

function DatabaseError({ onRetry, onReset }: Pick<Props, "onRetry" | "onReset">) {
  const { t } = useT();
  const confirmReset = () =>
    Alert.alert(t("start.resetTitle"), t("start.resetBody"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.delete"), style: "destructive", onPress: onReset },
    ]);
  return (
    <Screen>
      <Text style={styles.title}>{t("start.dbErrorTitle")}</Text>
      <Text style={styles.body}>{t("start.dbErrorBody")}</Text>
      <Pressable style={styles.primary} onPress={onRetry} accessibilityRole="button">
        <Text style={styles.primaryText}>{t("common.retry")}</Text>
      </Pressable>
      <Pressable style={styles.reset} onPress={confirmReset} accessibilityRole="button">
        <Text style={styles.resetText}>{t("start.reset")}</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.canvas, paddingTop: 32 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  kicker: { color: colors.accent, letterSpacing: 1.5, fontSize: 12, fontWeight: "700" },
  title: { color: colors.ink, fontSize: 26, fontWeight: "700" },
  body: { color: colors.ink, fontSize: 16, lineHeight: 24 },
  label: { color: colors.muted, fontSize: 13, fontWeight: "600", marginBottom: 6 },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  input: { backgroundColor: colors.paper, color: colors.ink, padding: 12, borderRadius: 10, fontSize: 20 },
  primary: { backgroundColor: colors.accent, padding: spacing.md, borderRadius: 24, alignItems: "center" },
  primaryText: { color: colors.paper, fontWeight: "700", fontSize: 16 },
  reset: { padding: spacing.md, alignItems: "center" },
  resetText: { color: colors.warning, fontWeight: "700" },
});
