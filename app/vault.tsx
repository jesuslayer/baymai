import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Screen } from "@/src/components/Screen";
import { BottomNav } from "@/src/components/BottomNav";
import { colors, spacing } from "@/src/theme";
import { Medication, MedicalRecord } from "@/src/data/mock";
import { vaultStore } from "@/src/storage/vault";
export default function VaultScreen() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  useEffect(() => {
    Promise.all([vaultStore.getMedications(), vaultStore.getRecords()]).then(
      ([meds, recs]) => {
        setMedications(meds);
        setRecords(recs);
      },
    );
  }, []);
  return (
    <View style={styles.root}>
      <Screen>
        <Text style={styles.kicker}>EXPEDIENTE</Text>
        <Text style={styles.title}>Tu información médica</Text>
        <Text style={styles.body}>
          Datos confirmados y guardados localmente en este dispositivo.
        </Text>
        {!medications.length && <ActivityIndicator color={colors.accent} />}
        <Text style={styles.section}>Medicamentos activos</Text>
        {medications.map((item) => (
          <View style={styles.row} key={item.name}>
            <View>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>
                {item.dose} · {item.frequency}
              </Text>
            </View>
            <Text style={styles.active}>ACTIVO</Text>
          </View>
        ))}
        <Text style={styles.section}>Resumen</Text>
        {records.map((item) => (
          <View style={styles.record} key={item.label}>
            <Text style={styles.label}>{item.label}</Text>
            <Text style={styles.value}>{item.value}</Text>
            <Text style={styles.meta}>{item.meta}</Text>
          </View>
        ))}
      </Screen>
      <BottomNav />
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  kicker: {
    color: colors.accent,
    letterSpacing: 1.5,
    fontSize: 11,
    fontWeight: "700",
  },
  title: { color: colors.ink, fontSize: 28, fontWeight: "700", marginTop: 6 },
  body: { color: colors.muted, lineHeight: 21, marginTop: 8 },
  section: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: "700",
    marginTop: spacing.sm,
  },
  row: {
    backgroundColor: colors.paper,
    padding: spacing.md,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  meta: { color: colors.muted, fontSize: 13, marginTop: 5 },
  active: { color: colors.accent, fontSize: 10, fontWeight: "700" },
  record: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingVertical: 12,
  },
  label: { color: colors.muted, fontSize: 12 },
  value: { color: colors.ink, fontSize: 16, fontWeight: "600", marginTop: 4 },
});
