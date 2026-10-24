import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { BottomNav } from "@/src/components/BottomNav";
import { colors, spacing } from "@/src/theme";
import type { Allergy, LabResult, MedicalCondition, Medication } from "@/src/domain/types";
import {
  allergiesRepo,
  conditionsRepo,
  labResultsRepo,
  medicationsRepo,
} from "@/src/infrastructure/db/repositories";

type VaultData = {
  medications: Medication[];
  allergies: Allergy[];
  conditions: MedicalCondition[];
  labs: LabResult[];
};

export default function VaultScreen() {
  const [data, setData] = useState<VaultData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        medicationsRepo.list(),
        allergiesRepo.list(),
        conditionsRepo.list(),
        labResultsRepo.list(),
      ])
        .then(([medications, allergies, conditions, labs]) => {
          if (active) setData({ medications, allergies, conditions, labs });
        })
        .catch((err) => {
          if (active) setError(String(err?.message ?? err));
        });
      return () => {
        active = false;
      };
    }, []),
  );

  const isEmpty =
    data &&
    !data.medications.length &&
    !data.allergies.length &&
    !data.conditions.length &&
    !data.labs.length;

  return (
    <View style={styles.root}>
      <Screen>
        <Text style={styles.kicker}>EXPEDIENTE</Text>
        <Text style={styles.title}>Tu información médica</Text>
        <Text style={styles.body}>
          Datos confirmados y guardados localmente en este dispositivo.
        </Text>
        {!data && !error && <ActivityIndicator color={colors.accent} />}
        {error && <Text style={styles.error}>No se pudo abrir el expediente: {error}</Text>}
        {isEmpty && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Todavía no hay datos</Text>
            <Text style={styles.body}>
              Adjunta un documento desde el Asistente o carga datos de ejemplo
              en Ajustes.
            </Text>
          </View>
        )}
        {data && data.medications.length > 0 && (
          <>
            <Text style={styles.section}>Medicamentos</Text>
            {data.medications.map((item) => (
              <View style={styles.row} key={item.id}>
                <View style={styles.rowText}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>
                    {[item.dose, item.frequency, item.route].filter(Boolean).join(" · ")}
                  </Text>
                </View>
                <Text style={item.active ? styles.active : styles.inactive}>
                  {item.active ? "ACTIVO" : "INACTIVO"}
                </Text>
              </View>
            ))}
          </>
        )}
        {data && data.allergies.length > 0 && (
          <>
            <Text style={styles.section}>Alergias</Text>
            {data.allergies.map((item) => (
              <View style={styles.record} key={item.id}>
                <Text style={styles.value}>{item.substance}</Text>
                <Text style={styles.meta}>
                  {[item.reaction, item.severity].filter(Boolean).join(" · ") || "Sin detalles"}
                </Text>
              </View>
            ))}
          </>
        )}
        {data && data.conditions.length > 0 && (
          <>
            <Text style={styles.section}>Condiciones</Text>
            {data.conditions.map((item) => (
              <View style={styles.record} key={item.id}>
                <Text style={styles.value}>{item.name}</Text>
                <Text style={styles.meta}>
                  {[item.status, item.diagnosedAt && `Desde ${item.diagnosedAt}`]
                    .filter(Boolean)
                    .join(" · ") || "Registrada por el usuario"}
                </Text>
              </View>
            ))}
          </>
        )}
        {data && data.labs.length > 0 && (
          <>
            <Text style={styles.section}>Laboratorios</Text>
            {data.labs.map((item) => (
              <View style={styles.record} key={item.id}>
                <Text style={styles.label}>{item.takenAt ?? "Sin fecha"}</Text>
                <Text style={styles.value}>
                  {item.test}
                  {item.value ? `: ${item.value}${item.unit ? ` ${item.unit}` : ""}` : ""}
                </Text>
                {item.referenceRange && (
                  <Text style={styles.meta}>Referencia {item.referenceRange}</Text>
                )}
              </View>
            ))}
          </>
        )}
      </Screen>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  kicker: { color: colors.accent, letterSpacing: 1.5, fontSize: 11, fontWeight: "700" },
  title: { color: colors.ink, fontSize: 28, fontWeight: "700", marginTop: 6 },
  body: { color: colors.muted, lineHeight: 21, marginTop: 8 },
  error: { color: colors.warning, lineHeight: 21 },
  empty: { backgroundColor: colors.paper, padding: spacing.md, borderRadius: 14 },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  section: { color: colors.ink, fontSize: 17, fontWeight: "700", marginTop: spacing.sm },
  row: {
    backgroundColor: colors.paper,
    padding: spacing.md,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowText: { flex: 1, paddingRight: 8 },
  name: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  meta: { color: colors.muted, fontSize: 13, marginTop: 5 },
  active: { color: colors.accent, fontSize: 10, fontWeight: "700" },
  inactive: { color: colors.muted, fontSize: 10, fontWeight: "700" },
  record: { borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 12 },
  label: { color: colors.muted, fontSize: 12 },
  value: { color: colors.ink, fontSize: 16, fontWeight: "600", marginTop: 4 },
});
