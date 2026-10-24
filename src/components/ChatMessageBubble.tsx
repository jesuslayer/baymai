import { StyleSheet, Text, View } from "react-native";
import type { ChatCard, ChatMessage, WarningItem } from "@/src/domain/types";
import { colors, spacing } from "@/src/theme";
import { formatAllergy, formatCondition, formatLab, formatMedication } from "@/src/application/PatientContextService";
import { useT } from "@/src/i18n";
import { EmergencyCard } from "./EmergencyCard";

function CardView({ card }: { card: ChatCard }) {
  const { t } = useT();
  switch (card.type) {
    case "emergency":
      return <EmergencyCard reason={card.reason} compact />;
    case "medications":
      return <ListCard title={t("cards.medications")} lines={card.items.map(formatMedication)} />;
    case "allergies":
      return <ListCard title={t("cards.allergies")} lines={card.items.map(formatAllergy)} />;
    case "conditions":
      return <ListCard title={t("cards.conditions")} lines={card.items.map(formatCondition)} />;
    case "lab_results":
      return <ListCard title={t("cards.labs")} lines={card.items.map(formatLab)} />;
    case "analysis":
      return <ListCard title={t("cards.document")} lines={[`${card.documentName} · ${t(`vault.status.${card.status}`)}`]} />;
    case "note_saved":
      return <ListCard title={t("cards.note")} lines={[t("cards.noteSaved")]} />;
    case "warnings":
      return <WarningsCard items={card.items} />;
    default:
      return null;
  }
}

function ListCard({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View style={styles.listCard}>
      <Text style={styles.listTitle}>{title.toUpperCase()}</Text>
      {lines.map((line, i) => (
        <Text style={styles.listLine} key={`${i}-${line}`}>
          {line}
        </Text>
      ))}
    </View>
  );
}

function WarningsCard({ items }: { items: WarningItem[] }) {
  const { t } = useT();
  return (
    <View style={styles.listCard}>
      <Text style={styles.listTitle}>{t("cards.warnings").toUpperCase()}</Text>
      {items.map((w) => (
        <View key={w.id} style={[styles.warning, w.severity === "alta" && styles.warningHigh]}>
          <Text style={[styles.warningSeverity, w.severity === "alta" && styles.warningSeverityHigh]}>
            {t(`cards.severity.${w.severity}`)}
            {w.kind !== "precaution" ? ` · ${w.drugs.join(" + ")}` : ""}
          </Text>
          <Text style={styles.listLine}>{w.risk}</Text>
          {!!w.advice && <Text style={styles.warningAdvice}>{w.advice}</Text>}
          <Text style={styles.warningSource}>{t("cards.source", { source: w.source })}</Text>
        </View>
      ))}
    </View>
  );
}

export function ChatMessageBubble({ message }: { message: ChatMessage }) {
  const { t } = useT();
  const isUser = message.role === "user";
  return (
    <View style={[styles.message, isUser && styles.userMessage]}>
      <Text style={styles.label}>{isUser ? t("assistant.you") : t("assistant.assistant")}</Text>
      <Text style={styles.text}>{message.content}</Text>
      {message.card && <CardView card={message.card} />}
    </View>
  );
}

export function PartialBubble({ text }: { text: string }) {
  const { t } = useT();
  return (
    <View style={styles.message}>
      <Text style={styles.label}>{t("assistant.assistant")}</Text>
      <Text style={styles.text}>{text || "…"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  message: { backgroundColor: colors.paper, padding: spacing.md, borderRadius: 14, gap: 7 },
  userMessage: { backgroundColor: colors.accentSoft },
  label: { color: colors.accent, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  text: { color: colors.ink, fontSize: 15, lineHeight: 22 },
  listCard: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8, gap: 4 },
  listTitle: { color: colors.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  listLine: { color: colors.ink, fontSize: 14 },
  warning: { borderLeftWidth: 3, borderLeftColor: colors.line, paddingLeft: 8, paddingVertical: 4, gap: 2 },
  warningHigh: { borderLeftColor: colors.warning },
  warningSeverity: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  warningSeverityHigh: { color: colors.warning },
  warningAdvice: { color: colors.ink, fontSize: 13, fontStyle: "italic" },
  warningSource: { color: colors.muted, fontSize: 11 },
});
