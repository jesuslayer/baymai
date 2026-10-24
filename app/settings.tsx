import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { BottomNav } from "@/src/components/BottomNav";
import { colors, spacing } from "@/src/theme";
import type { EmergencyContact, ProviderId } from "@/src/domain/types";
import { emergencyRepo, settingsRepo } from "@/src/infrastructure/db/repositories";
import { clearAllTables, getDatabaseInfo } from "@/src/infrastructure/db/database";
import { loadDemoData } from "@/src/infrastructure/db/demoData";
import { deleteAllStoredFiles } from "@/src/infrastructure/files/documentStore";
import { sanitizePhone } from "@/src/utils/phone";
import { ModelDownloadCard } from "@/src/components/ModelDownloadCard";
import { MODEL_CATALOG, getActiveModelId, isModelReady, setActiveModelId } from "@/src/application/ModelManager";
import {
  getPreferredProviderId,
  isLocalProviderAvailable,
  setPreferredProviderId,
} from "@/src/infrastructure/ai/providerFactory";
import { applyLanguageSetting, getLanguageSetting, useT, type LanguageSetting } from "@/src/i18n";

export default function SettingsScreen() {
  const { t } = useT();
  const [number, setNumber] = useState("911");
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [phone, setPhone] = useState("");
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [encrypted, setEncrypted] = useState(false);
  const [provider, setProvider] = useState<ProviderId>("mock");
  const [activeModel, setActiveModel] = useState<string | null>(null);
  const [language, setLanguage] = useState<LanguageSetting>(getLanguageSetting());
  const localAvailable = isLocalProviderAvailable();

  const load = useCallback(async () => {
    const [storedNumber, storedContacts, demo, preferred, model] = await Promise.all([
      emergencyRepo.getNumber(),
      emergencyRepo.contacts(),
      settingsRepo.get("demo_loaded"),
      getPreferredProviderId(),
      getActiveModelId(),
    ]);
    setNumber(storedNumber);
    setContacts(storedContacts);
    setDemoLoaded(demo === "true");
    setEncrypted(getDatabaseInfo().encrypted);
    setProvider(preferred);
    setActiveModel(model);
    setLanguage(getLanguageSetting());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load().catch((err) => console.warn("[MedVault] settings load failed", err));
    }, [load]),
  );

  const chooseLanguage = async (next: LanguageSetting) => {
    applyLanguageSetting(next);
    setLanguage(next);
    if (next === "auto") await settingsRepo.remove("language");
    else await settingsRepo.set("language", next);
  };

  const chooseProvider = async (id: ProviderId) => {
    if (id === "local") {
      if (!localAvailable) {
        Alert.alert(t("settings.localUnavailableTitle"), t("settings.localUnavailableBody"));
        return;
      }
      if (!MODEL_CATALOG.some((m) => isModelReady(m.id))) {
        Alert.alert(t("settings.downloadFirstTitle"), t("settings.downloadFirstBody"));
        return;
      }
    }
    await setPreferredProviderId(id);
    setProvider(id);
  };

  const activateModel = async (id: string) => {
    await setActiveModelId(id);
    setActiveModel(id);
    if (localAvailable) {
      await setPreferredProviderId("local");
      setProvider("local");
    }
  };

  const saveEmergency = async () => {
    const clean = sanitizePhone(number);
    if (!clean) {
      Alert.alert(t("settings.missingNumberTitle"), t("settings.missingNumberBody"));
      return;
    }
    await emergencyRepo.setNumber(clean);
    setNumber(clean);
    Alert.alert(t("settings.numberSavedTitle"), t("settings.numberSavedBody"));
  };

  const saveContact = async () => {
    const cleanPhone = sanitizePhone(phone);
    if (!name.trim() || !cleanPhone) {
      Alert.alert(t("settings.missingContactTitle"), t("settings.missingContactBody"));
      return;
    }
    await emergencyRepo.saveContact({
      name: name.trim(),
      relationship: relationship.trim() || t("settings.relationshipDefault"),
      phone: cleanPhone,
    });
    setName("");
    setRelationship("");
    setPhone("");
    await load();
    Alert.alert(t("settings.contactSavedTitle"), t("settings.contactSavedBody"));
  };

  const removeContact = (contact: EmergencyContact) =>
    Alert.alert(t("settings.removeContactTitle"), t("settings.removeContactBody", { name: contact.name }), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("settings.removeContact"),
        style: "destructive",
        onPress: async () => {
          await emergencyRepo.removeContact(contact.id);
          await load();
        },
      },
    ]);

  const demo = async () => {
    await loadDemoData();
    await load();
    Alert.alert(t("settings.demoLoadedTitle"), t("settings.demoLoadedBody"));
  };

  const clear = () =>
    Alert.alert(t("settings.clearTitle"), t("settings.clearConfirmBody"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("settings.clearAction"),
        style: "destructive",
        onPress: async () => {
          await clearAllTables();
          deleteAllStoredFiles();
          await load();
          Alert.alert(t("settings.clearedTitle"), t("settings.clearedBody"));
        },
      },
    ]);

  const choice = (label: string, selected: boolean, onPress: () => void, disabled = false) => (
    <Pressable
      key={label}
      style={[styles.choice, selected && styles.choiceActive, disabled && styles.choiceDisabled]}
      onPress={onPress}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextActive]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.root}>
      <Screen>
        <Text style={styles.kicker}>{t("settings.kicker")}</Text>
        <Text style={styles.title}>{t("settings.title")}</Text>
        <View style={styles.item}>
          <Text style={styles.itemTitle}>{t("settings.storageTitle")}</Text>
          <Text style={styles.body}>
            {t("settings.storageBody", { encrypted: encrypted ? t("settings.encryptedSuffix") : "" })}
          </Text>
          {!encrypted && <Text style={styles.hint}>{t("settings.notEncryptedHint")}</Text>}
        </View>
        <View style={styles.form}>
          <Text style={styles.section}>{t("settings.languageTitle")}</Text>
          <Text style={styles.body}>{t("settings.languageBody")}</Text>
          <View style={styles.choicesRow}>
            {choice(t("settings.languageAuto"), language === "auto", () => void chooseLanguage("auto"))}
            {choice(t("settings.languageEs"), language === "es", () => void chooseLanguage("es"))}
            {choice(t("settings.languageEn"), language === "en", () => void chooseLanguage("en"))}
          </View>
        </View>
        <View style={styles.form}>
          <Text style={styles.section}>{t("settings.aiTitle")}</Text>
          <Text style={styles.body}>{t("settings.aiBody")}</Text>
          <View style={styles.choices}>
            {choice(t("settings.providerRules"), provider === "mock", () => void chooseProvider("mock"))}
            {choice(t("settings.providerLocal"), provider === "local", () => void chooseProvider("local"), !localAvailable)}
            <View style={[styles.choice, styles.choiceDisabled]}>
              <Text style={styles.choiceText}>{t("settings.providerCloud")}</Text>
            </View>
          </View>
          {MODEL_CATALOG.map((spec) => (
            <ModelDownloadCard key={spec.id} spec={spec} active={activeModel === spec.id} onActivate={activateModel} />
          ))}
        </View>
        <View style={styles.form}>
          <Text style={styles.section}>{t("settings.emergencyTitle")}</Text>
          <Text style={styles.label}>{t("settings.emergencyNumber")}</Text>
          <TextInput value={number} onChangeText={setNumber} keyboardType="phone-pad" style={styles.input} />
          <Pressable style={styles.outlineButton} onPress={saveEmergency}>
            <Text style={styles.outlineText}>{t("settings.saveNumber")}</Text>
          </Pressable>
          <Text style={styles.label}>{t("settings.contactName")}</Text>
          <TextInput value={name} onChangeText={setName} style={styles.input} />
          <Text style={styles.label}>{t("settings.relationship")}</Text>
          <TextInput
            value={relationship}
            onChangeText={setRelationship}
            placeholder={t("settings.relationshipPlaceholder")}
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          <Text style={styles.label}>{t("settings.phone")}</Text>
          <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" style={styles.input} />
          <Pressable style={styles.primary} onPress={saveContact}>
            <Text style={styles.primaryText}>{t("settings.saveContact")}</Text>
          </Pressable>
          {contacts.map((contact) => (
            <Pressable style={styles.contact} key={contact.id} onLongPress={() => removeContact(contact)}>
              <Text style={styles.contactName}>{contact.name}</Text>
              <Text style={styles.body}>
                {contact.relationship} / {contact.phone}
              </Text>
              <Text style={styles.hint}>{t("settings.longPressToRemove")}</Text>
            </Pressable>
          ))}
        </View>
        {!demoLoaded && (
          <Pressable style={styles.item} onPress={demo}>
            <Text style={styles.itemTitle}>{t("settings.demoTitle")}</Text>
            <Text style={styles.body}>{t("settings.demoBody")}</Text>
          </Pressable>
        )}
        <Pressable style={styles.item} onPress={clear}>
          <Text style={styles.itemTitle}>{t("settings.clearTitle")}</Text>
          <Text style={styles.body}>{t("settings.clearBody")}</Text>
        </Pressable>
      </Screen>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  kicker: { color: colors.accent, letterSpacing: 1.5, fontSize: 11, fontWeight: "700" },
  title: { color: colors.ink, fontSize: 28, fontWeight: "700", marginTop: 6, marginBottom: 10 },
  section: { color: colors.ink, fontSize: 18, fontWeight: "700", marginBottom: 4 },
  item: { paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: colors.line },
  itemTitle: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  body: { color: colors.muted, lineHeight: 21, marginTop: 7 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 6 },
  form: { gap: 8, paddingVertical: spacing.md },
  label: { color: colors.muted, fontSize: 12, fontWeight: "600", marginTop: 8 },
  input: { backgroundColor: colors.paper, color: colors.ink, padding: 12, borderRadius: 10, fontSize: 16 },
  primary: { backgroundColor: colors.accent, padding: 14, borderRadius: 22, alignItems: "center", marginTop: 8 },
  primaryText: { color: colors.paper, fontWeight: "700" },
  outlineButton: { alignSelf: "flex-start", paddingVertical: 8 },
  outlineText: { color: colors.accent, fontWeight: "700" },
  choices: { gap: 8, marginBottom: 4 },
  choicesRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  choice: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 12, backgroundColor: colors.paper },
  choiceActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  choiceDisabled: { opacity: 0.5 },
  choiceText: { color: colors.ink, fontWeight: "600" },
  choiceTextActive: { color: colors.accent },
  contact: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12, marginTop: 4 },
  contactName: { color: colors.ink, fontWeight: "700", fontSize: 16 },
});
