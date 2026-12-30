import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { BottomNav } from "@/src/components/BottomNav";
import { AddRecordForm } from "@/src/components/AddRecordForm";
import { colors, spacing } from "@/src/theme";
import type {
  Allergy,
  AnalysisJob,
  LabResult,
  MedicalCondition,
  MedicalDocument,
  Medication,
} from "@/src/domain/types";
import {
  allergiesRepo,
  analysisRepo,
  conditionsRepo,
  documentsRepo,
  labResultsRepo,
  medicationsRepo,
} from "@/src/infrastructure/db/repositories";
import { deleteStoredDocument } from "@/src/infrastructure/files/documentStore";
import { checkVaultInteractions } from "@/src/application/InteractionChecker";
import { useT } from "@/src/i18n";

type VaultData = {
  medications: Medication[];
  allergies: Allergy[];
  conditions: MedicalCondition[];
  labs: LabResult[];
  documents: MedicalDocument[];
  jobs: Record<string, AnalysisJob>;
};

export default function VaultScreen() {
  const router = useRouter();
  const { t } = useT();
  const [data, setData] = useState<VaultData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const focused = useRef(false);
  const latestLoad = useRef(0);

  const reload = useCallback(() => {
    const load = ++latestLoad.current;
    // A slower, older load must not overwrite a newer one (for example after removing an item).
    const current = () => focused.current && load === latestLoad.current;
    Promise.all([
      medicationsRepo.list(),
      allergiesRepo.list(),
      conditionsRepo.list(),
      labResultsRepo.list(),
      documentsRepo.list(),
      analysisRepo.latestByDocument(),
    ])
      .then(([medications, allergies, conditions, labs, documents, jobs]) => {
        if (!current()) return;
        setData({ medications, allergies, conditions, labs, documents, jobs });
        setError(null);
      })
      .catch((err) => {
        if (current()) setError(String(err?.message ?? err));
      });
  }, []);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      reload();
      return () => {
        focused.current = false;
      };
    }, [reload]),
  );

  const confirmRemove = (name: string, remove: () => Promise<void>) => {
    Alert.alert(t("vault.removeTitle"), t("vault.removeBody", { name }), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("vault.remove"),
        style: "destructive",
        onPress: async () => {
          try {
            await remove();
            reload();
          } catch (err) {
            Alert.alert(t("vault.remove"), err instanceof Error ? err.message : String(err));
          }
        },
      },
    ]);
  };

  const removeButton = (name: string, remove: () => Promise<void>) => (
    <Pressable
      style={styles.remove}
      onPress={() => confirmRemove(name, remove)}
      accessibilityRole="button"
      accessibilityLabel={`${t("vault.remove")} ${name}`}
    >
      <Text style={styles.removeText}>{t("vault.remove")}</Text>
    </Pressable>
  );

  const warnings = data ? checkVaultInteractions(data.medications, data.allergies) : [];

  const isEmpty =
    data &&
    !data.medications.length &&
    !data.allergies.length &&
    !data.conditions.length &&
    !data.labs.length &&
    !data.documents.length;

  return (
    <View style={styles.root}>
      <Screen>
        <Text style={styles.kicker}>{t("vault.kicker")}</Text>
        <Text style={styles.title}>{t("vault.title")}</Text>
        <Text style={styles.body}>{t("vault.body")}</Text>
        <AddRecordForm onSaved={reload} />
        {!data && !error && <ActivityIndicator color={colors.accent} />}
        {error && <Text style={styles.error}>{t("vault.openError", { message: error })}</Text>}
        {isEmpty && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{t("vault.emptyTitle")}</Text>
            <Text style={styles.body}>{t("vault.emptyBody")}</Text>
          </View>
        )}
        {warnings.length > 0 && (
          <>
            <Text style={styles.section}>{t("vault.warningsTitle")}</Text>
            {warnings.map((w) => (
              <View key={w.id} style={[styles.warning, w.severity === "alta" && styles.warningHigh]}>
                <Text style={[styles.warningSeverity, w.severity === "alta" && styles.warningSeverityHigh]}>
                  {t(`cards.severity.${w.severity}`)} · {w.drugs.join(" + ")}
                </Text>
                <Text style={styles.warningRisk}>{w.risk}</Text>
                {!!w.advice && <Text style={styles.warningAdvice}>{w.advice}</Text>}
                <Text style={styles.warningSource}>{t("cards.source", { source: w.source })}</Text>
              </View>
            ))}
          </>
        )}
        {data && data.medications.length > 0 && (
          <>
            <Text style={styles.section}>{t("vault.medications")}</Text>
            {data.medications.map((item) => (
              <View style={styles.row} key={item.id}>
                <View style={styles.rowText}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>
                    {[item.dose, item.frequency, item.route].filter(Boolean).join(" · ")}
                  </Text>
                </View>
                <Text style={item.active ? styles.active : styles.inactive}>
                  {item.active ? t("vault.active") : t("vault.inactive")}
                </Text>
                {removeButton(item.name, () => medicationsRepo.remove(item.id))}
              </View>
            ))}
          </>
        )}
        {data && data.allergies.length > 0 && (
          <>
            <Text style={styles.section}>{t("vault.allergies")}</Text>
            {data.allergies.map((item) => (
              <View style={styles.record} key={item.id}>
                <View style={styles.rowText}>
                  <Text style={styles.value}>{item.substance}</Text>
                  <Text style={styles.meta}>
                    {[item.reaction, item.severity].filter(Boolean).join(" · ") || t("vault.noDetails")}
                  </Text>
                </View>
                {removeButton(item.substance, () => allergiesRepo.remove(item.id))}
              </View>
            ))}
          </>
        )}
        {data && data.conditions.length > 0 && (
          <>
            <Text style={styles.section}>{t("vault.conditions")}</Text>
            {data.conditions.map((item) => (
              <View style={styles.record} key={item.id}>
                <View style={styles.rowText}>
                  <Text style={styles.value}>{item.name}</Text>
                  <Text style={styles.meta}>
                    {[item.status, item.diagnosedAt && t("vault.since", { date: item.diagnosedAt })]
                      .filter(Boolean)
                      .join(" · ") || t("vault.registeredByUser")}
                  </Text>
                </View>
                {removeButton(item.name, () => conditionsRepo.remove(item.id))}
              </View>
            ))}
          </>
        )}
        {data && data.labs.length > 0 && (
          <>
            <Text style={styles.section}>{t("vault.labs")}</Text>
            {data.labs.map((item) => (
              <View style={styles.record} key={item.id}>
                <View style={styles.rowText}>
                  <Text style={styles.label}>{item.takenAt ?? t("vault.noDate")}</Text>
                  <Text style={styles.value}>
                    {item.test}
                    {item.value ? `: ${item.value}${item.unit ? ` ${item.unit}` : ""}` : ""}
                  </Text>
                  {item.referenceRange && (
                    <Text style={styles.meta}>{t("vault.reference", { range: item.referenceRange })}</Text>
                  )}
                </View>
                {removeButton(item.test, () => labResultsRepo.remove(item.id))}
              </View>
            ))}
          </>
        )}
        {data && data.documents.length > 0 && (
          <>
            <Text style={styles.section}>{t("vault.documents")}</Text>
            {data.documents.map((doc) => {
              const job = data.jobs[doc.id];
              const status = job ? t(`vault.status.${job.status}`) : t("vault.status.DRAFT");
              const open = job && ["DRAFT", "WAITING_CONSENT", "NEEDS_REVIEW", "FAILED"].includes(job.status);
              return (
                <View style={styles.row} key={doc.id}>
                  <Pressable
                    style={styles.documentOpen}
                    onPress={() => job && router.push({ pathname: "/review", params: { jobId: job.id } })}
                  >
                    <View style={styles.rowText}>
                      <Text style={styles.name}>{doc.name}</Text>
                      <Text style={styles.meta}>
                        {doc.kind.toUpperCase()} · {doc.createdAt.slice(0, 10)}
                      </Text>
                    </View>
                    <Text style={open ? styles.pending : styles.inactive}>{status.toUpperCase()}</Text>
                  </Pressable>
                  {removeButton(doc.name, () => deleteStoredDocument(doc))}
                </View>
              );
            })}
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
  body: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 8 },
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
  meta: { color: colors.muted, fontSize: 15, marginTop: 5 },
  active: { color: colors.accent, fontSize: 10, fontWeight: "700" },
  inactive: { color: colors.muted, fontSize: 10, fontWeight: "700" },
  pending: { color: colors.warning, fontSize: 10, fontWeight: "700" },
  record: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  label: { color: colors.muted, fontSize: 12 },
  value: { color: colors.ink, fontSize: 16, fontWeight: "600", marginTop: 4 },
  documentOpen: { flex: 1, minHeight: 44, flexDirection: "row", alignItems: "center" },
  remove: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center", paddingLeft: spacing.sm },
  removeText: { color: colors.warning, fontSize: 15, fontWeight: "700" },
  warning: {
    backgroundColor: colors.paper,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.line,
    padding: spacing.md,
    gap: 4,
  },
  warningHigh: { borderLeftColor: colors.warning },
  warningSeverity: { color: colors.muted, fontSize: 13, fontWeight: "700" },
  warningSeverityHigh: { color: colors.warning },
  warningRisk: { color: colors.ink, fontSize: 15, lineHeight: 22 },
  warningAdvice: { color: colors.ink, fontSize: 15, lineHeight: 22, fontStyle: "italic" },
  warningSource: { color: colors.muted, fontSize: 13 },
});
