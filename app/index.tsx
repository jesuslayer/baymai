import { useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { BottomNav } from "@/src/components/BottomNav";
import { colors, spacing } from "@/src/theme";
import { vaultStore } from "@/src/storage/vault";

export default function AssistantScreen() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const pick = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["image/*", "application/pdf"],
      copyToCacheDirectory: true,
    });
    if (!result.canceled) router.push("/review");
  };
  const send = () => {
    if (message.trim()) {
      setSent(true);
      setMessage("");
    }
  };
  const callNumber = async (number: string, action: "dialer" | "contact") => {
    const sanitized = number.replace(/[^0-9+]/g, "");
    if (!sanitized) {
      Alert.alert(
        "Numero no configurado",
        "Configura un numero valido en Ajustes.",
      );
      return;
    }
    await vaultStore.addEmergencyEvent({
      id: Date.now().toString(),
      action,
      number: sanitized,
      createdAt: new Date().toISOString(),
    });
    const target = `tel:${sanitized}`;
    if (await Linking.canOpenURL(target)) await Linking.openURL(target);
    else
      Alert.alert(
        "Marcador no disponible",
        "Este dispositivo no puede abrir el marcador telefonico.",
      );
  };
  const callEmergency = async () => {
    await callNumber(await vaultStore.getEmergencyNumber(), "dialer");
  };
  const callContact = async () => {
    const contact = (await vaultStore.getEmergencyContacts())[0];
    if (!contact) {
      Alert.alert(
        "Sin contacto",
        "Agrega un contacto de emergencia en Ajustes.",
      );
      return;
    }
    await callNumber(contact.phone, "contact");
  };
  const emergency = () =>
    Alert.alert(
      "Posible emergencia",
      "Si tus sintomas son graves, llama a emergencias ahora.",
      [
        { text: "Llamar emergencias", onPress: callEmergency },
        { text: "Llamar contacto", onPress: callContact },
        { text: "Descartar", style: "cancel" },
      ],
    );
  return (
    <View style={styles.root}>
      <Screen>
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>MEDVAULT / LOCAL-FIRST</Text>
            <Text style={styles.title}>Tu salud, en contexto.</Text>
          </View>
          <View style={styles.privacy}>
            <View style={styles.dot} />
            <Text style={styles.privacyText}>Privado</Text>
          </View>
        </View>
        <View style={styles.intro}>
          <Text style={styles.introTitle}>En que puedo ayudarte?</Text>
          <Text style={styles.introBody}>
            Consulta tu expediente, analiza un documento o prepara una pregunta
            para tu medico.
          </Text>
        </View>
        <View style={styles.message}>
          <Text style={styles.messageLabel}>ASISTENTE</Text>
          <Text style={styles.messageText}>
            Hola. Puedo organizar y explicar la informacion que guardes. No
            diagnostico ni cambio tratamientos.
          </Text>
        </View>
        {sent && (
          <View style={[styles.message, styles.userMessage]}>
            <Text style={styles.messageLabel}>TU</Text>
            <Text style={styles.messageText}>
              Consulta recibida. Esta demo respondera con datos simulados.
            </Text>
          </View>
        )}
        <Pressable style={styles.emergency} onPress={emergency}>
          <Text style={styles.emergencyTitle}>Necesitas ayuda urgente?</Text>
          <Text style={styles.emergencyBody}>
            Llama a emergencias o a un contacto guardado. Requiere confirmacion.
          </Text>
        </Pressable>
        <View style={styles.composer}>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Escribe una consulta sobre tu expediente..."
            placeholderTextColor={colors.muted}
            style={styles.input}
            multiline
          />
          <View style={styles.composerRow}>
            <Pressable onPress={pick}>
              <Text style={styles.attach}>+ Adjuntar</Text>
            </Pressable>
            <Pressable onPress={send} style={styles.send}>
              <Text style={styles.sendText}>Enviar</Text>
            </Pressable>
          </View>
        </View>
      </Screen>
      <BottomNav />
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  kicker: {
    color: colors.accent,
    letterSpacing: 1.5,
    fontSize: 11,
    fontWeight: "700",
  },
  title: { color: colors.ink, fontSize: 28, fontWeight: "700", marginTop: 6 },
  privacy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 5,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  privacyText: { color: colors.muted, fontSize: 12 },
  intro: { paddingVertical: 16 },
  introTitle: { color: colors.ink, fontSize: 21, fontWeight: "600" },
  introBody: {
    color: colors.muted,
    lineHeight: 21,
    marginTop: 8,
    maxWidth: 330,
  },
  message: {
    backgroundColor: colors.paper,
    padding: spacing.md,
    borderRadius: 14,
    gap: 7,
  },
  userMessage: { backgroundColor: colors.accentSoft },
  messageLabel: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  messageText: { color: colors.ink, fontSize: 15, lineHeight: 22 },
  emergency: {
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
    padding: spacing.md,
    backgroundColor: "#FFF8ED",
    gap: 5,
  },
  emergencyTitle: { color: colors.ink, fontWeight: "700" },
  emergencyBody: { color: colors.muted, fontSize: 13 },
  composer: {
    backgroundColor: colors.paper,
    padding: spacing.md,
    borderRadius: 16,
    gap: 12,
  },
  input: {
    minHeight: 58,
    color: colors.ink,
    fontSize: 15,
    textAlignVertical: "top",
  },
  composerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  attach: { color: colors.accent, fontWeight: "600" },
  send: {
    backgroundColor: colors.accent,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sendText: { color: colors.paper, fontWeight: "700" },
});
