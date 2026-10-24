import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "@/src/theme";
import {
  availableDiskBytes,
  cancelDownload,
  deleteModel,
  downloadModel,
  formatBytes,
  getModelState,
  pauseDownload,
  resumeDownload,
  subscribeModel,
  type ModelSpec,
  type ModelState,
} from "@/src/application/ModelManager";
import { useT, type TKey } from "@/src/i18n";

type Props = {
  spec: ModelSpec;
  active: boolean;
  onActivate: (id: string) => void;
};

export function ModelDownloadCard({ spec, active, onActivate }: Props) {
  const [state, setState] = useState<ModelState>(() => getModelState(spec.id));
  const { t } = useT();
  const label = t(`models.catalog.${spec.id}.label` as TKey);
  const description = t(`models.catalog.${spec.id}.description` as TKey);

  useEffect(() => {
    setState(getModelState(spec.id));
    return subscribeModel(spec.id, setState);
  }, [spec.id]);

  const askAndDownload = () => {
    const total = state.totalBytes;
    const free = availableDiskBytes();
    if (free !== null && free < total * 1.1) {
      Alert.alert(t("models.noSpaceTitle"), t("models.noSpaceBody", { needed: formatBytes(total), free: formatBytes(free) }));
      return;
    }
    Alert.alert(t("models.consentTitle"), t("models.consentBody", { size: formatBytes(total) }), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("models.consentAction"), onPress: () => void downloadModel(spec.id) },
    ]);
  };

  const askDelete = () =>
    Alert.alert(t("models.deleteTitle"), t("models.deleteBody", { label }), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.delete"), style: "destructive", onPress: () => deleteModel(spec.id) },
    ]);

  const percent = Math.round(state.progress * 100);

  return (
    <View style={[styles.card, active && styles.cardActive]}>
      <View style={styles.header}>
        <Text style={styles.title}>{label}</Text>
        {active && <Text style={styles.badge}>{t("models.inUse")}</Text>}
      </View>
      <Text style={styles.body}>{description}</Text>

      {state.status === "unsupported" && <Text style={styles.hint}>{t("models.unsupported")}</Text>}

      {state.status === "absent" && (
        <Pressable style={styles.primary} onPress={askAndDownload}>
          <Text style={styles.primaryText}>{t("models.download", { size: formatBytes(state.totalBytes) })}</Text>
        </Pressable>
      )}

      {(state.status === "downloading" || state.status === "paused") && (
        <>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${percent}%` }]} />
          </View>
          <Text style={styles.hint}>
            {state.status === "paused" ? t("models.paused") : ""}
            {t("models.progress", { percent, done: formatBytes(state.bytesWritten), total: formatBytes(state.totalBytes) })}
          </Text>
          <View style={styles.row}>
            {state.status === "downloading" ? (
              <Pressable style={styles.outline} onPress={() => void pauseDownload(spec.id)}>
                <Text style={styles.outlineText}>{t("models.pause")}</Text>
              </Pressable>
            ) : (
              <Pressable style={styles.outline} onPress={() => void resumeDownload(spec.id)}>
                <Text style={styles.outlineText}>{t("models.resume")}</Text>
              </Pressable>
            )}
            <Pressable style={styles.outline} onPress={() => void cancelDownload(spec.id)}>
              <Text style={styles.outlineDanger}>{t("common.cancel")}</Text>
            </Pressable>
          </View>
        </>
      )}

      {state.status === "error" && (
        <>
          <Text style={styles.error}>{state.error ?? t("models.failed")}</Text>
          <View style={styles.row}>
            <Pressable style={styles.outline} onPress={() => void downloadModel(spec.id)}>
              <Text style={styles.outlineText}>{t("common.retry")}</Text>
            </Pressable>
            <Pressable style={styles.outline} onPress={() => deleteModel(spec.id)}>
              <Text style={styles.outlineDanger}>{t("models.deleteLeftovers")}</Text>
            </Pressable>
          </View>
        </>
      )}

      {state.status === "ready" && (
        <View style={styles.row}>
          {!active && (
            <Pressable style={styles.primarySmall} onPress={() => onActivate(spec.id)}>
              <Text style={styles.primaryText}>{t("models.use")}</Text>
            </Pressable>
          )}
          <Pressable style={styles.outline} onPress={askDelete}>
            <Text style={styles.outlineDanger}>{t("common.delete")}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.paper, padding: spacing.md, borderRadius: 12, gap: 8 },
  cardActive: { borderWidth: 1, borderColor: colors.accent },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { color: colors.ink, fontSize: 15, fontWeight: "700", flex: 1, paddingRight: 8 },
  badge: { color: colors.accent, fontSize: 10, fontWeight: "700" },
  body: { color: colors.muted, lineHeight: 19, fontSize: 13 },
  hint: { color: colors.muted, fontSize: 12 },
  error: { color: colors.warning, fontSize: 13 },
  bar: { height: 6, backgroundColor: colors.line, borderRadius: 3, overflow: "hidden" },
  barFill: { height: 6, backgroundColor: colors.accent },
  row: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  primary: { backgroundColor: colors.accent, padding: 12, borderRadius: 20, alignItems: "center" },
  primarySmall: { backgroundColor: colors.accent, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18 },
  primaryText: { color: colors.paper, fontWeight: "700" },
  outline: { borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18 },
  outlineText: { color: colors.accent, fontWeight: "700" },
  outlineDanger: { color: colors.warning, fontWeight: "700" },
});
