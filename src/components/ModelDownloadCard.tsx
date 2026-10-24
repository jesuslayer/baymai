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

type Props = {
  spec: ModelSpec;
  active: boolean;
  onActivate: (id: string) => void;
};

export function ModelDownloadCard({ spec, active, onActivate }: Props) {
  const [state, setState] = useState<ModelState>(() => getModelState(spec.id));

  useEffect(() => {
    setState(getModelState(spec.id));
    return subscribeModel(spec.id, setState);
  }, [spec.id]);

  const askAndDownload = () => {
    const total = state.totalBytes;
    const free = availableDiskBytes();
    if (free !== null && free < total * 1.1) {
      Alert.alert(
        "Espacio insuficiente",
        `Necesitas unos ${formatBytes(total)} libres y hay ${formatBytes(free)}.`,
      );
      return;
    }
    Alert.alert(
      "Descargar modelo",
      `Se descargarán ${formatBytes(total)} desde Hugging Face una sola vez. Es la única conexión a internet que hace la app. Usa Wi-Fi si puedes. Después, todo funciona sin conexión.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Descargar", onPress: () => void downloadModel(spec.id) },
      ],
    );
  };

  const askDelete = () =>
    Alert.alert("Borrar modelo", `¿Borrar ${spec.label} del dispositivo?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Borrar", style: "destructive", onPress: () => deleteModel(spec.id) },
    ]);

  const percent = Math.round(state.progress * 100);

  return (
    <View style={[styles.card, active && styles.cardActive]}>
      <View style={styles.header}>
        <Text style={styles.title}>{spec.label}</Text>
        {active && <Text style={styles.badge}>EN USO</Text>}
      </View>
      <Text style={styles.body}>{spec.description}</Text>

      {state.status === "unsupported" && (
        <Text style={styles.hint}>Disponible solo en la aplicación instalada (Android/iOS).</Text>
      )}

      {state.status === "absent" && (
        <Pressable style={styles.primary} onPress={askAndDownload}>
          <Text style={styles.primaryText}>Descargar ({formatBytes(state.totalBytes)})</Text>
        </Pressable>
      )}

      {(state.status === "downloading" || state.status === "paused") && (
        <>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${percent}%` }]} />
          </View>
          <Text style={styles.hint}>
            {state.status === "paused" ? "En pausa · " : ""}
            {percent}% · {formatBytes(state.bytesWritten)} de {formatBytes(state.totalBytes)}
          </Text>
          <View style={styles.row}>
            {state.status === "downloading" ? (
              <Pressable style={styles.outline} onPress={() => void pauseDownload(spec.id)}>
                <Text style={styles.outlineText}>Pausar</Text>
              </Pressable>
            ) : (
              <Pressable style={styles.outline} onPress={() => void resumeDownload(spec.id)}>
                <Text style={styles.outlineText}>Reanudar</Text>
              </Pressable>
            )}
            <Pressable style={styles.outline} onPress={() => void cancelDownload(spec.id)}>
              <Text style={styles.outlineDanger}>Cancelar</Text>
            </Pressable>
          </View>
        </>
      )}

      {state.status === "error" && (
        <>
          <Text style={styles.error}>{state.error ?? "La descarga falló."}</Text>
          <View style={styles.row}>
            <Pressable style={styles.outline} onPress={() => void downloadModel(spec.id)}>
              <Text style={styles.outlineText}>Reintentar</Text>
            </Pressable>
            <Pressable style={styles.outline} onPress={() => deleteModel(spec.id)}>
              <Text style={styles.outlineDanger}>Borrar restos</Text>
            </Pressable>
          </View>
        </>
      )}

      {state.status === "ready" && (
        <View style={styles.row}>
          {!active && (
            <Pressable style={styles.primarySmall} onPress={() => onActivate(spec.id)}>
              <Text style={styles.primaryText}>Usar este modelo</Text>
            </Pressable>
          )}
          <Pressable style={styles.outline} onPress={askDelete}>
            <Text style={styles.outlineDanger}>Borrar</Text>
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
