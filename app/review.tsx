import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { colors, spacing } from "@/src/theme";
import type { AnalysisJob, AnalysisResult, MedicalDocument } from "@/src/domain/types";
import { analysisRepo, documentsRepo } from "@/src/infrastructure/db/repositories";
import { discardAnalysis, runAnalysis, saveReview } from "@/src/application/AnalysisService";
import { getActiveProvider } from "@/src/infrastructure/ai/providerFactory";
import { useT } from "@/src/i18n";

type Editable<T> = T & { keep: boolean; key: string };

const LOW_CONFIDENCE = 0.5;

function withKeys<T>(items: T[], prefix: string): Editable<T>[] {
  return items.map((item, i) => ({ ...item, keep: true, key: `${prefix}-${i}` }));
}

export default function ReviewScreen() {
  const router = useRouter();
  const { t } = useT();
  const { jobId } = useLocalSearchParams<{ jobId?: string }>();
  const [job, setJob] = useState<AnalysisJob | null>(null);
  const [document, setDocument] = useState<MedicalDocument | null>(null);
  const [providerLabel, setProviderLabel] = useState("");
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const [meds, setMeds] = useState<Editable<AnalysisResult["medications"][number]>[]>([]);
  const [allergies, setAllergies] = useState<Editable<AnalysisResult["allergies"][number]>[]>([]);
  const [conditions, setConditions] = useState<Editable<AnalysisResult["conditions"][number]>[]>([]);
  const [labs, setLabs] = useState<Editable<AnalysisResult["lab_results"][number]>[]>([]);
  const [labDate, setLabDate] = useState<string>("");

  const load = useCallback(async () => {
    if (!jobId) {
      setNotFound(true);
      return;
    }
    const [j, provider] = await Promise.all([analysisRepo.get(jobId), getActiveProvider()]);
    if (!j) {
      setNotFound(true);
      return;
    }
    const d = await documentsRepo.get(j.documentId);
    setJob(j);
    setDocument(d);
    setProviderLabel(provider.label);
    if (j.result) {
      setMeds(withKeys(j.result.medications, "m"));
      setAllergies(withKeys(j.result.allergies, "a"));
      setConditions(withKeys(j.result.conditions, "c"));
      setLabs(withKeys(j.result.lab_results, "l"));
      setLabDate(j.result.date ?? "");
    }
  }, [jobId]);

  useEffect(() => {
    load().catch((err) => Alert.alert("Error", String(err?.message ?? err)));
  }, [load]);

  const consentAndRun = async () => {
    if (!job) return;
    await analysisRepo.update(job.id, { status: "WAITING_CONSENT" });
    setRunning(true);
    try {
      await runAnalysis(job.id);
      await load();
    } finally {
      setRunning(false);
    }
  };

  const save = async () => {
    if (!job) return;
    setSaving(true);
    try {
      const count = await saveReview(job.id, {
        medications: meds.filter((m) => m.keep && m.name.trim()).map(({ keep, key, ...m }) => m),
        allergies: allergies.filter((a) => a.keep && a.substance.trim()).map(({ keep, key, ...a }) => a),
        conditions: conditions.filter((c) => c.keep && c.name.trim()).map(({ keep, key, ...c }) => c),
        labResults: labs.filter((l) => l.keep && l.test.trim()).map(({ keep, key, ...l }) => l),
        labDate: labDate.trim() || null,
      });
      Alert.alert(
        t("review.savedAlertTitle"),
        count ? t("review.savedAlertBody", { count }) : t("review.savedAlertNone"),
        [{ text: t("review.viewVault"), onPress: () => router.replace("/vault") }],
      );
      if (typeof window !== "undefined" && !("ReactNativeWebView" in window)) router.replace("/vault");
    } finally {
      setSaving(false);
    }
  };

  const discard = async () => {
    if (job) await discardAnalysis(job.id);
    router.back();
  };

  const totalKept = useMemo(
    () => [meds, allergies, conditions, labs].reduce((n, list) => n + list.filter((i) => i.keep).length, 0),
    [meds, allergies, conditions, labs],
  );

  if (notFound) {
    return (
      <Screen>
        <Text style={styles.title}>{t("review.notFound")}</Text>
        <Pressable style={styles.secondary} onPress={() => router.back()}>
          <Text style={styles.secondaryText}>{t("common.back")}</Text>
        </Pressable>
      </Screen>
    );
  }
  if (!job || !document) {
    return (
      <Screen>
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  const header = (
    <View style={styles.source}>
      <Text style={styles.sourceLabel}>{t("review.attachedDoc")}</Text>
      <Text style={styles.sourceName}>{document.name}</Text>
      <Text style={styles.confidence}>
        {document.kind.toUpperCase()}
        {document.size ? ` · ${(document.size / 1024).toFixed(0)} KB` : ""}
        {job.result ? ` · ${t("review.confidence", { percent: (job.result.confidence * 100).toFixed(0) })}` : ""}
      </Text>
      {document.kind === "image" && <Image source={{ uri: document.uri }} style={styles.preview} resizeMode="contain" />}
    </View>
  );

  // --- Consent step ---
  if (job.status === "DRAFT" || job.status === "WAITING_CONSENT" || running) {
    return (
      <Screen>
        <Text style={styles.kicker}>{t("review.consentKicker")}</Text>
        <Text style={styles.title}>{t("review.consentTitle")}</Text>
        {header}
        <Text style={styles.body}>{t("review.consentBody", { provider: providerLabel })}</Text>
        {running ? (
          <View style={styles.running}>
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.body}>{t("review.running")}</Text>
          </View>
        ) : (
          <>
            <Pressable style={styles.primary} onPress={consentAndRun}>
              <Text style={styles.primaryText}>{t("review.analyze")}</Text>
            </Pressable>
            <Pressable style={styles.secondary} onPress={discard}>
              <Text style={styles.secondaryText}>{t("common.discard")}</Text>
            </Pressable>
          </>
        )}
      </Screen>
    );
  }

  // --- Failed ---
  if (job.status === "FAILED" || job.status === "PROCESSING_LOCAL") {
    return (
      <Screen>
        <Text style={styles.kicker}>{t("review.failedKicker")}</Text>
        <Text style={styles.title}>{t("review.failedTitle")}</Text>
        {header}
        <Text style={styles.body}>{job.error ?? t("review.interrupted")}</Text>
        <Pressable style={styles.primary} onPress={consentAndRun}>
          <Text style={styles.primaryText}>{t("review.retry")}</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={discard}>
          <Text style={styles.secondaryText}>{t("common.discard")}</Text>
        </Pressable>
      </Screen>
    );
  }

  // --- Already closed ---
  if (job.status === "SAVED" || job.status === "DISCARDED") {
    return (
      <Screen>
        <Text style={styles.kicker}>
          {t("review.reviewKicker").split(" · ")[0]} · {job.status === "SAVED" ? t("review.closedSaved") : t("review.closedDiscarded")}
        </Text>
        <Text style={styles.title}>{job.status === "SAVED" ? t("review.savedTitle") : t("review.discardedTitle")}</Text>
        {header}
        <Pressable style={styles.secondary} onPress={() => router.back()}>
          <Text style={styles.secondaryText}>{t("common.back")}</Text>
        </Pressable>
      </Screen>
    );
  }

  // --- Review step (NEEDS_REVIEW) ---
  const result = job.result!;
  const confidenceLabel = (c: number) => `${c < LOW_CONFIDENCE ? t("review.check") : ""}${(c * 100).toFixed(0)}%`;
  return (
    <Screen>
      <Text style={styles.kicker}>{t("review.reviewKicker")}</Text>
      <Text style={styles.title}>{t("review.reviewTitle")}</Text>
      <Text style={styles.body}>{t("review.reviewBody")}</Text>
      {header}
      {result.warnings.length > 0 && (
        <View style={styles.warnings}>
          {result.warnings.map((w, i) => (
            <Text style={styles.warningText} key={i}>
              ⚠ {w}
            </Text>
          ))}
        </View>
      )}
      {(result.patient || result.doctor || result.institution || result.date) && (
        <Text style={styles.meta}>
          {[
            result.patient && t("review.patient", { name: result.patient }),
            result.doctor && t("review.doctor", { name: result.doctor }),
            result.institution,
            result.date,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      )}

      {meds.length > 0 && <Text style={styles.section}>{t("review.medications", { count: meds.length })}</Text>}
      {meds.map((m, i) => (
        <View style={[styles.item, !m.keep && styles.itemOff]} key={m.key}>
          <View style={styles.itemHeader}>
            <Text style={[styles.itemConfidence, m.confidence < LOW_CONFIDENCE && styles.lowConfidence]}>{confidenceLabel(m.confidence)}</Text>
            <Switch value={m.keep} onValueChange={(v) => setMeds(update(meds, i, { keep: v }))} trackColor={{ true: colors.accent }} />
          </View>
          <Field label={t("review.fieldMedication")} value={m.name} onChange={(v) => setMeds(update(meds, i, { name: v }))} />
          <Field label={t("review.fieldDose")} value={m.dose ?? ""} onChange={(v) => setMeds(update(meds, i, { dose: v || null }))} />
          <Field label={t("review.fieldFrequency")} value={m.frequency ?? ""} onChange={(v) => setMeds(update(meds, i, { frequency: v || null }))} />
          <Field label={t("review.fieldDuration")} value={m.duration ?? ""} onChange={(v) => setMeds(update(meds, i, { duration: v || null }))} />
          <Field label={t("review.fieldRoute")} value={m.route ?? ""} onChange={(v) => setMeds(update(meds, i, { route: v || null }))} />
        </View>
      ))}

      {allergies.length > 0 && <Text style={styles.section}>{t("review.allergies", { count: allergies.length })}</Text>}
      {allergies.map((a, i) => (
        <View style={[styles.item, !a.keep && styles.itemOff]} key={a.key}>
          <View style={styles.itemHeader}>
            <Text style={[styles.itemConfidence, a.confidence < LOW_CONFIDENCE && styles.lowConfidence]}>{confidenceLabel(a.confidence)}</Text>
            <Switch value={a.keep} onValueChange={(v) => setAllergies(update(allergies, i, { keep: v }))} trackColor={{ true: colors.accent }} />
          </View>
          <Field label={t("review.fieldSubstance")} value={a.substance} onChange={(v) => setAllergies(update(allergies, i, { substance: v }))} />
          <Field label={t("review.fieldReaction")} value={a.reaction ?? ""} onChange={(v) => setAllergies(update(allergies, i, { reaction: v || null }))} />
        </View>
      ))}

      {conditions.length > 0 && <Text style={styles.section}>{t("review.conditions", { count: conditions.length })}</Text>}
      {conditions.map((c, i) => (
        <View style={[styles.item, !c.keep && styles.itemOff]} key={c.key}>
          <View style={styles.itemHeader}>
            <Text style={[styles.itemConfidence, c.confidence < LOW_CONFIDENCE && styles.lowConfidence]}>{confidenceLabel(c.confidence)}</Text>
            <Switch value={c.keep} onValueChange={(v) => setConditions(update(conditions, i, { keep: v }))} trackColor={{ true: colors.accent }} />
          </View>
          <Field label={t("review.fieldCondition")} value={c.name} onChange={(v) => setConditions(update(conditions, i, { name: v }))} />
          <Field label={t("review.fieldStatus")} value={c.status ?? ""} onChange={(v) => setConditions(update(conditions, i, { status: v || null }))} />
        </View>
      ))}

      {labs.length > 0 && (
        <>
          <Text style={styles.section}>{t("review.labs", { count: labs.length })}</Text>
          <Field label={t("review.labDate")} value={labDate} onChange={setLabDate} />
        </>
      )}
      {labs.map((l, i) => (
        <View style={[styles.item, !l.keep && styles.itemOff]} key={l.key}>
          <View style={styles.itemHeader}>
            <Text style={[styles.itemConfidence, l.confidence < LOW_CONFIDENCE && styles.lowConfidence]}>{confidenceLabel(l.confidence)}</Text>
            <Switch value={l.keep} onValueChange={(v) => setLabs(update(labs, i, { keep: v }))} trackColor={{ true: colors.accent }} />
          </View>
          <Field label={t("review.fieldTest")} value={l.test} onChange={(v) => setLabs(update(labs, i, { test: v }))} />
          <Field label={t("review.fieldValue")} value={l.value ?? ""} onChange={(v) => setLabs(update(labs, i, { value: v || null }))} />
          <Field label={t("review.fieldUnit")} value={l.unit ?? ""} onChange={(v) => setLabs(update(labs, i, { unit: v || null }))} />
          <Field label={t("review.fieldRange")} value={l.reference_range ?? ""} onChange={(v) => setLabs(update(labs, i, { reference_range: v || null }))} />
        </View>
      ))}

      {!meds.length && !allergies.length && !conditions.length && !labs.length && (
        <Text style={styles.body}>{t("review.nothingFound")}</Text>
      )}

      {result.raw_text ? (
        <View style={styles.raw}>
          <Text style={styles.sourceLabel}>{t("review.rawText")}</Text>
          <Text style={styles.rawText}>{result.raw_text}</Text>
        </View>
      ) : null}

      <Pressable style={[styles.primary, (saving || !totalKept) && styles.disabled]} onPress={save} disabled={saving || !totalKept}>
        <Text style={styles.primaryText}>{saving ? t("review.saving") : t("review.saveButton", { count: totalKept })}</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={discard}>
        <Text style={styles.secondaryText}>{t("review.discardAnalysis")}</Text>
      </Pressable>
    </Screen>
  );
}

function update<T>(list: T[], index: number, patch: Partial<T>): T[] {
  return list.map((item, i) => (i === index ? { ...item, ...patch } : item));
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} style={styles.input} placeholder="—" placeholderTextColor={colors.muted} />
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: { color: colors.accent, letterSpacing: 1.5, fontSize: 11, fontWeight: "700" },
  title: { color: colors.ink, fontSize: 28, fontWeight: "700", marginTop: 6 },
  body: { color: colors.muted, lineHeight: 21, marginTop: 8 },
  meta: { color: colors.muted, fontSize: 13 },
  source: { backgroundColor: colors.accentSoft, padding: spacing.md, borderRadius: 12, gap: 5 },
  sourceLabel: { color: colors.accent, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  sourceName: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  confidence: { color: colors.muted, fontSize: 12 },
  preview: { width: "100%", height: 220, marginTop: 8, borderRadius: 8, backgroundColor: colors.paper },
  running: { alignItems: "center", gap: 10, paddingVertical: spacing.lg },
  warnings: { backgroundColor: "#FFF8ED", padding: spacing.sm, borderRadius: 10, gap: 4 },
  warningText: { color: colors.warning, fontSize: 13 },
  section: { color: colors.ink, fontSize: 17, fontWeight: "700", marginTop: spacing.sm },
  item: { backgroundColor: colors.paper, padding: spacing.md, borderRadius: 12, gap: 6 },
  itemOff: { opacity: 0.45 },
  itemHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  itemConfidence: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  lowConfidence: { color: colors.warning },
  label: { color: colors.muted, fontSize: 12, fontWeight: "600", marginTop: 4 },
  input: { borderBottomWidth: 1, borderBottomColor: colors.line, color: colors.ink, fontSize: 16, paddingVertical: 8 },
  raw: { backgroundColor: colors.paper, padding: spacing.md, borderRadius: 12, gap: 6 },
  rawText: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  primary: { backgroundColor: colors.accent, padding: 15, borderRadius: 24, alignItems: "center", marginTop: spacing.md },
  primaryText: { color: colors.paper, fontWeight: "700" },
  disabled: { opacity: 0.5 },
  secondary: { padding: 14, alignItems: "center" },
  secondaryText: { color: colors.muted, fontWeight: "600" },
});
