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

type Editable<T> = T & { keep: boolean; key: string };

const LOW_CONFIDENCE = 0.5;

function withKeys<T>(items: T[], prefix: string): Editable<T>[] {
  return items.map((item, i) => ({ ...item, keep: true, key: `${prefix}-${i}` }));
}

export default function ReviewScreen() {
  const router = useRouter();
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
        "Guardado",
        count ? `${count} registro${count > 1 ? "s" : ""} confirmado${count > 1 ? "s" : ""} y guardado${count > 1 ? "s" : ""} localmente.` : "No se guardó ningún registro.",
        [{ text: "Ver expediente", onPress: () => router.replace("/vault") }],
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
        <Text style={styles.title}>Documento no encontrado</Text>
        <Pressable style={styles.secondary} onPress={() => router.back()}>
          <Text style={styles.secondaryText}>Volver</Text>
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
      <Text style={styles.sourceLabel}>DOCUMENTO ADJUNTO</Text>
      <Text style={styles.sourceName}>{document.name}</Text>
      <Text style={styles.confidence}>
        {document.kind.toUpperCase()}
        {document.size ? ` · ${(document.size / 1024).toFixed(0)} KB` : ""}
        {job.result ? ` · Confianza estimada ${(job.result.confidence * 100).toFixed(0)}%` : ""}
      </Text>
      {document.kind === "image" && <Image source={{ uri: document.uri }} style={styles.preview} resizeMode="contain" />}
    </View>
  );

  // --- Consent step ---
  if (job.status === "DRAFT" || job.status === "WAITING_CONSENT" || running) {
    return (
      <Screen>
        <Text style={styles.kicker}>ANÁLISIS · CONSENTIMIENTO</Text>
        <Text style={styles.title}>¿Analizar este documento?</Text>
        {header}
        <Text style={styles.body}>
          El análisis se hace en este dispositivo con el proveedor "{providerLabel}". Nada se envía a
          internet. Después podrás revisar, editar o descartar cada dato antes de guardarlo.
        </Text>
        {running ? (
          <View style={styles.running}>
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.body}>Leyendo el documento… puede tardar un momento.</Text>
          </View>
        ) : (
          <>
            <Pressable style={styles.primary} onPress={consentAndRun}>
              <Text style={styles.primaryText}>Analizar localmente</Text>
            </Pressable>
            <Pressable style={styles.secondary} onPress={discard}>
              <Text style={styles.secondaryText}>Descartar</Text>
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
        <Text style={styles.kicker}>ANÁLISIS · SIN RESULTADO</Text>
        <Text style={styles.title}>No pude leer el documento</Text>
        {header}
        <Text style={styles.body}>{job.error ?? "El análisis se interrumpió."}</Text>
        <Pressable style={styles.primary} onPress={consentAndRun}>
          <Text style={styles.primaryText}>Intentar de nuevo</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={discard}>
          <Text style={styles.secondaryText}>Descartar</Text>
        </Pressable>
      </Screen>
    );
  }

  // --- Already closed ---
  if (job.status === "SAVED" || job.status === "DISCARDED") {
    return (
      <Screen>
        <Text style={styles.kicker}>ANÁLISIS · {job.status === "SAVED" ? "GUARDADO" : "DESCARTADO"}</Text>
        <Text style={styles.title}>{job.status === "SAVED" ? "Datos guardados" : "Análisis descartado"}</Text>
        {header}
        <Pressable style={styles.secondary} onPress={() => router.back()}>
          <Text style={styles.secondaryText}>Volver</Text>
        </Pressable>
      </Screen>
    );
  }

  // --- Review step (NEEDS_REVIEW) ---
  const result = job.result!;
  return (
    <Screen>
      <Text style={styles.kicker}>ANÁLISIS · REVISIÓN</Text>
      <Text style={styles.title}>Confirma la información</Text>
      <Text style={styles.body}>
        La extracción es una sugerencia. Revisa cada campo, apaga lo que no corresponda y edita lo que
        haga falta antes de guardar.
      </Text>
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
          {[result.patient && `Paciente: ${result.patient}`, result.doctor && `Médico: ${result.doctor}`, result.institution, result.date]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      )}

      {meds.length > 0 && <Text style={styles.section}>Medicamentos ({meds.length})</Text>}
      {meds.map((m, i) => (
        <View style={[styles.item, !m.keep && styles.itemOff]} key={m.key}>
          <View style={styles.itemHeader}>
            <Text style={[styles.itemConfidence, m.confidence < LOW_CONFIDENCE && styles.lowConfidence]}>
              {m.confidence < LOW_CONFIDENCE ? "Revisar · " : ""}
              {(m.confidence * 100).toFixed(0)}%
            </Text>
            <Switch value={m.keep} onValueChange={(v) => setMeds(update(meds, i, { keep: v }))} trackColor={{ true: colors.accent }} />
          </View>
          <Field label="Medicamento" value={m.name} onChange={(v) => setMeds(update(meds, i, { name: v }))} />
          <Field label="Dosis" value={m.dose ?? ""} onChange={(v) => setMeds(update(meds, i, { dose: v || null }))} />
          <Field label="Frecuencia" value={m.frequency ?? ""} onChange={(v) => setMeds(update(meds, i, { frequency: v || null }))} />
          <Field label="Duración" value={m.duration ?? ""} onChange={(v) => setMeds(update(meds, i, { duration: v || null }))} />
          <Field label="Vía" value={m.route ?? ""} onChange={(v) => setMeds(update(meds, i, { route: v || null }))} />
        </View>
      ))}

      {allergies.length > 0 && <Text style={styles.section}>Alergias ({allergies.length})</Text>}
      {allergies.map((a, i) => (
        <View style={[styles.item, !a.keep && styles.itemOff]} key={a.key}>
          <View style={styles.itemHeader}>
            <Text style={[styles.itemConfidence, a.confidence < LOW_CONFIDENCE && styles.lowConfidence]}>{(a.confidence * 100).toFixed(0)}%</Text>
            <Switch value={a.keep} onValueChange={(v) => setAllergies(update(allergies, i, { keep: v }))} trackColor={{ true: colors.accent }} />
          </View>
          <Field label="Sustancia" value={a.substance} onChange={(v) => setAllergies(update(allergies, i, { substance: v }))} />
          <Field label="Reacción" value={a.reaction ?? ""} onChange={(v) => setAllergies(update(allergies, i, { reaction: v || null }))} />
        </View>
      ))}

      {conditions.length > 0 && <Text style={styles.section}>Condiciones ({conditions.length})</Text>}
      {conditions.map((c, i) => (
        <View style={[styles.item, !c.keep && styles.itemOff]} key={c.key}>
          <View style={styles.itemHeader}>
            <Text style={[styles.itemConfidence, c.confidence < LOW_CONFIDENCE && styles.lowConfidence]}>{(c.confidence * 100).toFixed(0)}%</Text>
            <Switch value={c.keep} onValueChange={(v) => setConditions(update(conditions, i, { keep: v }))} trackColor={{ true: colors.accent }} />
          </View>
          <Field label="Condición" value={c.name} onChange={(v) => setConditions(update(conditions, i, { name: v }))} />
          <Field label="Estado" value={c.status ?? ""} onChange={(v) => setConditions(update(conditions, i, { status: v || null }))} />
        </View>
      ))}

      {labs.length > 0 && (
        <>
          <Text style={styles.section}>Laboratorios ({labs.length})</Text>
          <Field label="Fecha de la toma (AAAA-MM-DD)" value={labDate} onChange={setLabDate} />
        </>
      )}
      {labs.map((l, i) => (
        <View style={[styles.item, !l.keep && styles.itemOff]} key={l.key}>
          <View style={styles.itemHeader}>
            <Text style={[styles.itemConfidence, l.confidence < LOW_CONFIDENCE && styles.lowConfidence]}>{(l.confidence * 100).toFixed(0)}%</Text>
            <Switch value={l.keep} onValueChange={(v) => setLabs(update(labs, i, { keep: v }))} trackColor={{ true: colors.accent }} />
          </View>
          <Field label="Prueba" value={l.test} onChange={(v) => setLabs(update(labs, i, { test: v }))} />
          <Field label="Valor" value={l.value ?? ""} onChange={(v) => setLabs(update(labs, i, { value: v || null }))} />
          <Field label="Unidad" value={l.unit ?? ""} onChange={(v) => setLabs(update(labs, i, { unit: v || null }))} />
          <Field label="Rango de referencia" value={l.reference_range ?? ""} onChange={(v) => setLabs(update(labs, i, { reference_range: v || null }))} />
        </View>
      ))}

      {!meds.length && !allergies.length && !conditions.length && !labs.length && (
        <Text style={styles.body}>No encontré datos estructurados en este documento. Puedes descartarlo o intentar con otra foto.</Text>
      )}

      {result.raw_text ? (
        <View style={styles.raw}>
          <Text style={styles.sourceLabel}>TEXTO LEÍDO</Text>
          <Text style={styles.rawText}>{result.raw_text}</Text>
        </View>
      ) : null}

      <Pressable style={[styles.primary, (saving || !totalKept) && styles.disabled]} onPress={save} disabled={saving || !totalKept}>
        <Text style={styles.primaryText}>{saving ? "Guardando…" : `Confirmar y guardar (${totalKept})`}</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={discard}>
        <Text style={styles.secondaryText}>Descartar análisis</Text>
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
