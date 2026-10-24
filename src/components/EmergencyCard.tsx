import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "@/src/theme";
import { emergencyRepo } from "@/src/infrastructure/db/repositories";
import { openDialer, sanitizePhone } from "@/src/utils/phone";

type Props = { reason: string; compact?: boolean };

/**
 * Emergency card (spec §10). Every call needs an explicit tap and a confirmation:
 * the app never dials on its own.
 */
export function EmergencyCard({ reason, compact }: Props) {
  const [dismissed, setDismissed] = useState(false);

  const call = async (number: string, action: "dialer" | "contact") => {
    const clean = sanitizePhone(number);
    if (!clean) {
      Alert.alert("Número no configurado", "Configura un número válido en Ajustes.");
      return;
    }
    await emergencyRepo.addEvent(action, clean);
    if (!(await openDialer(clean)))
      Alert.alert("Marcador no disponible", "Este dispositivo no puede abrir el marcador telefónico.");
  };

  const confirm = (title: string, number: string, action: "dialer" | "contact") =>
    Alert.alert(title, `¿Abrir el marcador con el número ${number}?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Llamar", onPress: () => call(number, action) },
    ]);

  const callEmergency = async () => {
    const number = await emergencyRepo.getNumber();
    confirm("Llamar a emergencias", number, "dialer");
  };

  const callContact = async () => {
    const contact = (await emergencyRepo.contacts())[0];
    if (!contact) {
      Alert.alert("Sin contacto", "Agrega un contacto de emergencia en Ajustes.");
      return;
    }
    confirm(`Llamar a ${contact.name}`, contact.phone, "contact");
  };

  if (dismissed) {
    return (
      <View style={styles.dismissed}>
        <Text style={styles.dismissedText}>Tarjeta de emergencia descartada.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, compact && styles.compact]}>
      <Text style={styles.title}>🚨 Posible emergencia médica</Text>
      <Text style={styles.reason}>{reason}</Text>
      <Text style={styles.body}>
        Si tus síntomas son intensos, llama a emergencias ahora. Ninguna llamada se hace sin tu
        confirmación.
      </Text>
      <Pressable style={styles.primary} onPress={callEmergency}>
        <Text style={styles.primaryText}>Llamar emergencias</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={callContact}>
        <Text style={styles.secondaryText}>Llamar contacto</Text>
      </Pressable>
      <Pressable style={styles.dismiss} onPress={() => setDismissed(true)}>
        <Text style={styles.dismissText}>Estoy bien / descartar</Text>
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
