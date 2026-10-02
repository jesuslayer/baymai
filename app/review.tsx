import { useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { colors, spacing } from "@/src/theme";
import { vaultStore } from "@/src/storage/vault";

export default function ReviewScreen() {
  const router = useRouter();
  const [name, setName] = useState("Losartán");
  const [dose, setDose] = useState("50 mg");
  const [frequency, setFrequency] = useState("Cada 24 horas");
  const save = async () => {
    await vaultStore.addMedication({ name, dose, frequency, active: true });
    Alert.alert(
      "Guardado",
      "El medicamento fue confirmado y guardado localmente.",
      [{ text: "Ver expediente", onPress: () => router.replace("/vault") }],
    );
  };
  return (
    <Screen>
      <Text style={styles.kicker}>ANÁLISIS · REVISIÓN</Text>
      <Text style={styles.title}>Confirma la información</Text>
      <Text style={styles.body}>
        La extracción es una sugerencia. Revisa cada campo antes de guardarlo.
      </Text>
      <View style={styles.source}>
        <Text style={styles.sourceLabel}>DOCUMENTO ADJUNTO</Text>
        <Text style={styles.sourceName}>receta_medica.pdf</Text>
        <Text style={styles.confidence}>Confianza estimada · 92%</Text>
      </View>
      <Text style={styles.label}>Medicamento</Text>
      <TextInput value={name} onChangeText={setName} style={styles.input} />
      <Text style={styles.label}>Dosis</Text>
      <TextInput value={dose} onChangeText={setDose} style={styles.input} />
      <Text style={styles.label}>Frecuencia</Text>
      <TextInput
        value={frequency}
        onChangeText={setFrequency}
        style={styles.input}
      />
      <Pressable style={styles.primary} onPress={save}>
        <Text style={styles.primaryText}>Confirmar y guardar</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={() => router.back()}>
        <Text style={styles.secondaryText}>Descartar análisis</Text>
      </Pressable>
    </Screen>
  );
}
const styles = StyleSheet.create({
  kicker: {
    color: colors.accent,
    letterSpacing: 1.5,
    fontSize: 11,
    fontWeight: "700",
  },
  title: { color: colors.ink, fontSize: 28, fontWeight: "700", marginTop: 6 },
  body: { color: colors.muted, lineHeight: 21, marginTop: 8 },
  source: {
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    borderRadius: 12,
    gap: 5,
    marginTop: spacing.md,
  },
  sourceLabel: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  sourceName: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  confidence: { color: colors.muted, fontSize: 12 },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: spacing.sm,
  },
  input: {
    backgroundColor: colors.paper,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    color: colors.ink,
    fontSize: 16,
    paddingVertical: 11,
  },
  primary: {
    backgroundColor: colors.accent,
    padding: 15,
    borderRadius: 24,
    alignItems: "center",
    marginTop: spacing.lg,
  },
  primaryText: { color: colors.paper, fontWeight: "700" },
  secondary: { padding: 14, alignItems: "center" },
  secondaryText: { color: colors.muted, fontWeight: "600" },
});
