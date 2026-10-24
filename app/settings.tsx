import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { BottomNav } from "@/src/components/BottomNav";
import { colors, spacing } from "@/src/theme";
import type { EmergencyContact } from "@/src/domain/types";
import { emergencyRepo, settingsRepo } from "@/src/infrastructure/db/repositories";
import { clearAllTables, getDatabaseInfo } from "@/src/infrastructure/db/database";
import { loadDemoData } from "@/src/infrastructure/db/demoData";
import { deleteAllStoredFiles } from "@/src/infrastructure/files/documentStore";
import { sanitizePhone } from "@/src/utils/phone";

export default function SettingsScreen() {
  const [number, setNumber] = useState("911");
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [phone, setPhone] = useState("");
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [encrypted, setEncrypted] = useState(false);

  const load = useCallback(async () => {
    const [storedNumber, storedContacts, demo] = await Promise.all([
      emergencyRepo.getNumber(),
      emergencyRepo.contacts(),
      settingsRepo.get("demo_loaded"),
    ]);
    setNumber(storedNumber);
    setContacts(storedContacts);
    setDemoLoaded(demo === "true");
    setEncrypted(getDatabaseInfo().encrypted);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load().catch((err) => console.warn("[MedVault] settings load failed", err));
    }, [load]),
  );

  const saveEmergency = async () => {
    const clean = sanitizePhone(number);
    if (!clean) {
      Alert.alert("Falta el número", "Escribe el número local de emergencias.");
      return;
    }
    await emergencyRepo.setNumber(clean);
    setNumber(clean);
    Alert.alert("Configuración guardada", "El número de emergencias se guardó localmente.");
  };

  const saveContact = async () => {
    const cleanPhone = sanitizePhone(phone);
    if (!name.trim() || !cleanPhone) {
      Alert.alert("Faltan datos", "Indica al menos nombre y un teléfono válido.");
      return;
    }
    await emergencyRepo.saveContact({
      name: name.trim(),
      relationship: relationship.trim() || "Contacto",
      phone: cleanPhone,
    });
    setName("");
    setRelationship("");
    setPhone("");
    await load();
    Alert.alert("Contacto guardado", "El contacto se guardó solo en este dispositivo.");
  };

  const removeContact = (contact: EmergencyContact) =>
    Alert.alert("Quitar contacto", `¿Quitar a ${contact.name} de tus contactos de emergencia?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Quitar",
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
    Alert.alert("Datos de ejemplo cargados", "Puedes verlos en Expediente y borrarlos desde aquí.");
  };

  const clear = () =>
    Alert.alert("Borrar datos", "¿Eliminar todos los datos guardados localmente?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          await clearAllTables();
          deleteAllStoredFiles();
          await load();
          Alert.alert(
            "Datos eliminados",
            "El expediente, el historial del asistente, los contactos y los registros de emergencia se eliminaron de este dispositivo.",
          );
        },
      },
    ]);

  return (
    <View style={styles.root}>
      <Screen>
        <Text style={styles.kicker}>CONFIGURACIÓN</Text>
        <Text style={styles.title}>Privacidad y seguridad</Text>
        <View style={styles.item}>
          <Text style={styles.itemTitle}>Almacenamiento local</Text>
          <Text style={styles.body}>
            Tus datos permanecen en el dispositivo en una base de datos SQLite
            {encrypted ? " cifrada" : ""}. La nube estará desactivada hasta que la autorices.
          </Text>
          {!encrypted && (
            <Text style={styles.hint}>
              En esta versión de prueba la base no está cifrada. El cifrado se activa en la
              aplicación instalada.
            </Text>
          )}
        </View>
        <View style={styles.form}>
          <Text style={styles.section}>Emergencias</Text>
          <Text style={styles.label}>Número local de emergencias</Text>
          <TextInput
            value={number}
            onChangeText={setNumber}
            keyboardType="phone-pad"
            style={styles.input}
          />
          <Pressable style={styles.outlineButton} onPress={saveEmergency}>
            <Text style={styles.outlineText}>Guardar número</Text>
          </Pressable>
          <Text style={styles.label}>Nombre del contacto</Text>
          <TextInput value={name} onChangeText={setName} style={styles.input} />
          <Text style={styles.label}>Relación</Text>
          <TextInput
            value={relationship}
            onChangeText={setRelationship}
            placeholder="Ej. Familiar"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          <Text style={styles.label}>Teléfono</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            style={styles.input}
          />
          <Pressable style={styles.primary} onPress={saveContact}>
            <Text style={styles.primaryText}>Guardar contacto</Text>
          </Pressable>
          {contacts.map((contact) => (
            <Pressable style={styles.contact} key={contact.id} onLongPress={() => removeContact(contact)}>
              <Text style={styles.contactName}>{contact.name}</Text>
              <Text style={styles.body}>
                {contact.relationship} / {contact.phone}
              </Text>
              <Text style={styles.hint}>Mantén presionado para quitar</Text>
            </Pressable>
          ))}
        </View>
        {!demoLoaded && (
          <Pressable style={styles.item} onPress={demo}>
            <Text style={styles.itemTitle}>Cargar datos de ejemplo</Text>
            <Text style={styles.body}>
              Añade medicamentos, alergias y laboratorios ficticios para explorar la app.
            </Text>
          </Pressable>
        )}
        <Pressable style={styles.item} onPress={clear}>
          <Text style={styles.itemTitle}>Borrar datos locales</Text>
          <Text style={styles.body}>
            Eliminar el expediente, adjuntos, contactos e historial de este dispositivo.
          </Text>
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
  contact: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12, marginTop: 4 },
  contactName: { color: colors.ink, fontWeight: "700", fontSize: 16 },
});
