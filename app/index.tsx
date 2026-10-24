import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { BottomNav } from "@/src/components/BottomNav";
import { ChatMessageBubble, PartialBubble } from "@/src/components/ChatMessageBubble";
import { EmergencyCard } from "@/src/components/EmergencyCard";
import { colors, spacing } from "@/src/theme";
import { useAssistant } from "@/src/hooks/useAssistant";
import { attachDocument } from "@/src/application/AnalysisService";
import { useT } from "@/src/i18n";

export default function AssistantScreen() {
  const router = useRouter();
  const { t } = useT();
  const { messages, partial, sending, loading, providerLabel, error, send, reload } = useAssistant();
  const [message, setMessage] = useState("");
  const [showEmergency, setShowEmergency] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const id = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(id);
  }, [messages.length, partial, showEmergency]);

  // Refresh the history when coming back from the review screen.
  useFocusEffect(
    useCallback(() => {
      reload().catch(() => undefined);
    }, [reload]),
  );

  const pick = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["image/*", "application/pdf"],
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    try {
      const { job } = await attachDocument({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType ?? null,
        size: asset.size ?? null,
      });
      await reload();
      router.push({ pathname: "/review", params: { jobId: job.id } });
    } catch (err: any) {
      Alert.alert(t("assistant.attachFailed"), String(err?.message ?? err));
    }
  };

  const submit = async () => {
    const text = message.trim();
    if (!text || sending) return;
    setMessage("");
    await send(text);
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>{t("assistant.kicker")}</Text>
            <Text style={styles.title}>{t("assistant.title")}</Text>
          </View>
          <View style={styles.privacy}>
            <View style={styles.dot} />
            <Text style={styles.privacyText}>{t("common.private")}</Text>
            {!!providerLabel && <Text style={styles.providerText}>{providerLabel}</Text>}
          </View>
        </View>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.message}>
            <Text style={styles.messageLabel}>{t("assistant.assistant")}</Text>
            <Text style={styles.messageText}>{t("assistant.welcome")}</Text>
          </View>
          {loading && <ActivityIndicator color={colors.accent} />}
          {messages.map((m) => (
            <ChatMessageBubble key={m.id} message={m} />
          ))}
          {sending && <PartialBubble text={partial ?? ""} />}
          {error && <Text style={styles.error}>{t("assistant.error", { message: error })}</Text>}
          {showEmergency ? (
            <EmergencyCard reason={t("assistant.manualEmergency")} />
          ) : (
            <Pressable style={styles.emergency} onPress={() => setShowEmergency(true)}>
              <Text style={styles.emergencyTitle}>{t("assistant.urgentTitle")}</Text>
              <Text style={styles.emergencyBody}>{t("assistant.urgentBody")}</Text>
            </Pressable>
          )}
        </ScrollView>
        <View style={styles.composer}>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder={t("assistant.placeholder")}
            placeholderTextColor={colors.muted}
            style={styles.input}
            multiline
            editable={!sending}
            onSubmitEditing={submit}
            blurOnSubmit
          />
          <View style={styles.composerRow}>
            <Pressable onPress={pick}>
              <Text style={styles.attach}>{t("assistant.attach")}</Text>
            </Pressable>
            <Pressable onPress={submit} style={[styles.send, sending && styles.sendDisabled]}>
              <Text style={styles.sendText}>{sending ? t("assistant.thinking") : t("assistant.send")}</Text>
            </Pressable>
          </View>
        </View>
        <BottomNav />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  kicker: { color: colors.accent, letterSpacing: 1.5, fontSize: 11, fontWeight: "700" },
  title: { color: colors.ink, fontSize: 24, fontWeight: "700", marginTop: 4 },
  privacy: { alignItems: "flex-end", gap: 4, paddingTop: 5 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  privacyText: { color: colors.muted, fontSize: 12 },
  providerText: { color: colors.muted, fontSize: 10 },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  message: { backgroundColor: colors.paper, padding: spacing.md, borderRadius: 14, gap: 7 },
  messageLabel: { color: colors.accent, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  messageText: { color: colors.ink, fontSize: 15, lineHeight: 22 },
  error: { color: colors.warning, fontSize: 13 },
  emergency: {
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
    padding: spacing.md,
    backgroundColor: "#FFF8ED",
    gap: 5,
    borderRadius: 10,
  },
  emergencyTitle: { color: colors.ink, fontWeight: "700" },
  emergencyBody: { color: colors.muted, fontSize: 13 },
  composer: {
    backgroundColor: colors.paper,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: 16,
    gap: 10,
  },
  input: { minHeight: 44, maxHeight: 120, color: colors.ink, fontSize: 15, textAlignVertical: "top" },
  composerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  attach: { color: colors.accent, fontWeight: "600" },
  send: { backgroundColor: colors.accent, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20 },
  sendDisabled: { opacity: 0.6 },
  sendText: { color: colors.paper, fontWeight: "700" },
});
