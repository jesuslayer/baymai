import { StyleSheet, Text, View } from "react-native";
import type { ChatCard, ChatMessage } from "@/src/domain/types";
import { colors, spacing } from "@/src/theme";
import { formatAllergy, formatCondition, formatLab, formatMedication } from "@/src/application/PatientContextService";
import { EmergencyCard } from "./EmergencyCard";

function CardView({ card }: { card: ChatCard }) {
  switch (card.type) {
    case "emergency":
      return <EmergencyCard reason={card.reason} compact />;
    case "medications":
      return <ListCard title="Medicamentos" lines={card.items.map(formatMedication)} />;
    case "allergies":
      return <ListCard title="Alergias" lines={card.items.map(formatAllergy)} />;
    case "conditions":
      return <ListCard title="Condiciones" lines={card.items.map(formatCondition)} />;
    case "lab_results":
      return <ListCard title="Laboratorios" lines={card.items.map(formatLab)} />;
    case "analysis":
      return <ListCard title="Documento" lines={[`${card.documentName} · ${card.status}`]} />;
    case "note_saved":
      return <ListCard title="Nota" lines={["Guardada en el expediente"]} />;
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

export function ChatMessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <View style={[styles.message, isUser && styles.userMessage]}>
      <Text style={styles.label}>{isUser ? "TÚ" : "ASISTENTE"}</Text>
      <Text style={styles.text}>{message.content}</Text>
      {message.card && <CardView card={message.card} />}
    </View>
  );
}

export function PartialBubble({ text }: { text: string }) {
  return (
    <View style={styles.message}>
      <Text style={styles.label}>ASISTENTE</Text>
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
});
