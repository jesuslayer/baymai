import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { colors, spacing } from "@/src/theme";
import { medicationsRepo } from "@/src/infrastructure/db/repositories";

// Temporary manual-entry screen. Replaced by the analysis review flow in the next phase.
export default function ReviewScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [frequency, setFrequency] = useState("");
  const save = async () => {
    if (!name.trim()) {
      Alert.alert("Falta el nombre", "Escribe el nombre del medicamento.");
      return;
    }
    await medicationsRepo.insert({
      name: name.trim(),
      dose: dose.trim() || null,
      frequency: frequency.trim() || null,
      duration: null,
      route: null,
      active: true,
      source: "user",
      confirmed: true,
      documentId: null,
    });
    Alert.alert("Guardado", "El medicamento fue confirmado y guardado localmente.", [
      { text: "Ver expediente", onPress: () => router.replace("/vault") },
    ]);
  };
  return (
    <Screen>
      <Text style={styles.kicker}>EXPEDIENTE · NUEVO REGISTRO</Text>
      <Text style={styles.title}>Añade un medicamento</Text>
      <Text style={styles.body}>
        El análisis automático de documentos llegará en la siguiente versión. Mientras,
        puedes registrar tus medicamentos a mano.
      </Text>
      <Text style={styles.label}>Medicamento</Text>
      <TextInput value={name} onChangeText={setName} style={styles.input} placeholder="Ej. Losartán" placeholderTextColor={colors.muted} />
      <Text style={styles.label}>Dosis</Text>
      <TextInput value={dose} onChangeText={setDose} style={styles.input} placeholder="Ej. 50 mg" placeholderTextColor={colors.muted} />
      <Text style={styles.label}>Frecuencia</Text>
      <TextInput value={frequency} onChangeText={setFrequency} style={styles.input} placeholder="Ej. Cada 24 horas" placeholderTextColor={colors.muted} />
      <Pressable style={styles.primary} onPress={save}>
        <Text style={styles.primaryText}>Confirmar y guardar</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={() => router.back()}>
        <Text style={styles.secondaryText}>Cancelar</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: { color: colors.accent, letterSpacing: 1.5, fontSize: 11, fontWeight: "700" },
  title: { color: colors.ink, fontSize: 28, fontWeight: "700", marginTop: 6 },
  body: { color: colors.muted, lineHeight: 21, marginTop: 8 },
  label: { color: colors.muted, fontSize: 12, fontWeight: "600", marginTop: spacing.sm },
  input: {
    backgroundColor: colors.paper,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    color: colors.ink,
    fontSize: 16,
    paddingVertical: 11,
  },
  primary: { backgroundColor: colors.accent, padding: 15, borderRadius: 24, alignItems: "center", marginTop: spacing.lg },
  primaryText: { color: colors.paper, fontWeight: "700" },
  secondary: { padding: 14, alignItems: "center" },
  secondaryText: { color: colors.muted, fontWeight: "600" },
});
