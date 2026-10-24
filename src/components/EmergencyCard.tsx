import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "@/src/theme";
import { emergencyRepo } from "@/src/infrastructure/db/repositories";
import { openDialer, sanitizePhone } from "@/src/utils/phone";
import { useT } from "@/src/i18n";

type Props = { reason: string; compact?: boolean };

/**
 * Emergency card (spec §10). Every call needs an explicit tap and a confirmation:
 * the app never dials on its own.
 */
export function EmergencyCard({ reason, compact }: Props) {
  const [dismissed, setDismissed] = useState(false);
  const { t } = useT();

  const call = async (number: string, action: "dialer" | "contact") => {
    const clean = sanitizePhone(number);
    if (!clean) {
      Alert.alert(t("emergency.noNumberTitle"), t("emergency.noNumberBody"));
      return;
    }
    await emergencyRepo.addEvent(action, clean);
    if (!(await openDialer(clean))) Alert.alert(t("emergency.noDialerTitle"), t("emergency.noDialerBody"));
  };

  const confirm = (title: string, number: string, action: "dialer" | "contact") =>
    Alert.alert(title, t("emergency.confirmBody", { number }), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("emergency.confirmCall"), onPress: () => call(number, action) },
    ]);

  const callEmergency = async () => {
    const number = await emergencyRepo.getNumber();
    confirm(t("emergency.confirmEmergencyTitle"), number, "dialer");
  };

  const callContact = async () => {
    const contact = (await emergencyRepo.contacts())[0];
    if (!contact) {
      Alert.alert(t("emergency.noContactTitle"), t("emergency.noContactBody"));
      return;
    }
    confirm(t("emergency.confirmContactTitle", { name: contact.name }), contact.phone, "contact");
  };

  if (dismissed) {
    return (
      <View style={styles.dismissed}>
        <Text style={styles.dismissedText}>{t("emergency.dismissed")}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, compact && styles.compact]}>
      <Text style={styles.title}>{t("emergency.title")}</Text>
      <Text style={styles.reason}>{reason}</Text>
      <Text style={styles.body}>{t("emergency.body")}</Text>
      <Pressable style={styles.primary} onPress={callEmergency}>
        <Text style={styles.primaryText}>{t("emergency.callEmergency")}</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={callContact}>
        <Text style={styles.secondaryText}>{t("emergency.callContact")}</Text>
      </Pressable>
      <Pressable style={styles.dismiss} onPress={() => setDismissed(true)}>
        <Text style={styles.dismissText}>{t("emergency.dismiss")}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
    backgroundColor: "#FFF8ED",
    padding: spacing.md,
    borderRadius: 14,
    gap: 8,
  },
  compact: { padding: spacing.sm },
  title: { color: colors.ink, fontWeight: "700", fontSize: 16 },
  reason: { color: colors.warning, fontWeight: "600" },
  body: { color: colors.muted, lineHeight: 20 },
  primary: { backgroundColor: colors.warning, padding: 12, borderRadius: 20, alignItems: "center", marginTop: 4 },
  primaryText: { color: colors.paper, fontWeight: "700" },
  secondary: { borderWidth: 1, borderColor: colors.warning, padding: 11, borderRadius: 20, alignItems: "center" },
  secondaryText: { color: colors.warning, fontWeight: "700" },
  dismiss: { padding: 8, alignItems: "center" },
  dismissText: { color: colors.muted, fontWeight: "600" },
  dismissed: { padding: spacing.sm },
  dismissedText: { color: colors.muted, fontSize: 12 },
});
