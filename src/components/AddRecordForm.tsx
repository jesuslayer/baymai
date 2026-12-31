import { useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, spacing } from "@/src/theme";
import { allergiesRepo, conditionsRepo, medicationsRepo } from "@/src/infrastructure/db/repositories";
import { useT } from "@/src/i18n";

type Kind = "medication" | "allergy" | "condition";

const KINDS: Kind[] = ["medication", "allergy", "condition"];

const BUTTON_KEYS = {
  medication: "vault.addMedication",
  allergy: "vault.addAllergy",
  condition: "vault.addCondition",
} as const;

// The first field of each form is the required one.
const FIELD_KEYS = {
  medication: ["review.fieldMedication", "review.fieldDose", "review.fieldFrequency"],
  allergy: ["review.fieldSubstance", "review.fieldReaction"],
  condition: ["review.fieldCondition", "review.fieldStatus"],
} as const;

const EMPTY_VALUES = ["", "", ""];

async function insertRecord(kind: Kind, [main, second, third]: string[]): Promise<void> {
  const base = { source: "user" as const, confirmed: true, documentId: null };
  const optional = (value: string) => value.trim() || null;
  const required = main.trim();
  if (kind === "medication") {
    await medicationsRepo.insert({
      ...base,
      name: required,
      dose: optional(second),
      frequency: optional(third),
      duration: null,
      route: null,
      active: true,
    });
  } else if (kind === "allergy") {
    await allergiesRepo.insert({ ...base, substance: required, reaction: optional(second), severity: null });
  } else {
    await conditionsRepo.insert({ ...base, name: required, status: optional(second), diagnosedAt: null });
  }
}

export function AddRecordForm({ onSaved }: { onSaved: () => void }) {
  const { t } = useT();
  const [kind, setKind] = useState<Kind | null>(null);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [saving, setSaving] = useState(false);
  // State updates are not immediate, so a ref is what stops a quick second tap from inserting twice.
  const savingRef = useRef(false);

  const open = (next: Kind | null) => {
    setKind(next);
    setValues(EMPTY_VALUES);
  };

  const save = async () => {
    if (!kind || savingRef.current) return;
    if (!values[0].trim()) {
      Alert.alert(t("vault.missingName"));
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      await insertRecord(kind, values);
      open(null);
      onSaved();
    } catch (err) {
      Alert.alert(t("common.save"), err instanceof Error ? err.message : String(err));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.heading}>{t("vault.add")}</Text>
      <View style={styles.buttons}>
        {KINDS.map((item) => (
          <Pressable
            key={item}
            style={[styles.outlineButton, kind === item && styles.selected]}
            disabled={saving}
            onPress={() => open(kind === item ? null : item)}
            accessibilityRole="button"
            accessibilityState={{ expanded: kind === item, disabled: saving }}
          >
            <Text style={styles.outlineText}>{t(BUTTON_KEYS[item])}</Text>
          </Pressable>
        ))}
      </View>
      {kind && (
        <View style={styles.form}>
          {FIELD_KEYS[kind].map((key, index) => (
            <View key={`${kind}-${key}`}>
              <Text style={styles.label}>{t(key)}</Text>
              <TextInput
                style={styles.input}
                value={values[index]}
                onChangeText={(text) => setValues((current) => current.map((v, i) => (i === index ? text : v)))}
                editable={!saving}
                autoCorrect={false}
                autoFocus={index === 0}
                accessibilityLabel={t(key)}
              />
            </View>
          ))}
          <View style={styles.buttons}>
            <Pressable
              style={[styles.primary, saving && styles.disabled]}
              disabled={saving}
              onPress={save}
              accessibilityRole="button"
              accessibilityState={{ disabled: saving }}
            >
              <Text style={styles.primaryText}>{t("common.save")}</Text>
            </Pressable>
            <Pressable
              style={styles.outlineButton}
              disabled={saving}
              onPress={() => open(null)}
              accessibilityRole="button"
              accessibilityState={{ disabled: saving }}
            >
              <Text style={styles.outlineText}>{t("common.cancel")}</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  heading: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  outlineButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  selected: { backgroundColor: colors.accentSoft },
  outlineText: { color: colors.accent, fontSize: 15, fontWeight: "700" },
  form: { backgroundColor: colors.paper, padding: spacing.md, borderRadius: 14, gap: spacing.sm },
  label: { color: colors.muted, fontSize: 15, marginBottom: spacing.xs },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: spacing.sm,
    color: colors.ink,
    fontSize: 16,
  },
  primary: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    borderRadius: 10,
    backgroundColor: colors.accent,
  },
  primaryText: { color: colors.paper, fontSize: 15, fontWeight: "700" },
  disabled: { opacity: 0.5 },
});
