import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Screen } from "@/src/components/Screen";
import { BottomNav } from "@/src/components/BottomNav";
import { colors, spacing } from "@/src/theme";
import { EmergencyContact, vaultStore } from "@/src/storage/vault";

export default function SettingsScreen() {
  const [number, setNumber] = useState("911");
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [phone, setPhone] = useState("");
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const load = async () => {
    const [storedNumber, storedContacts] = await Promise.all([
      vaultStore.getEmergencyNumber(),
      vaultStore.getEmergencyContacts(),
    ]);
    setNumber(storedNumber);
    setContacts(storedContacts);
  };
  useEffect(() => {
    load();
  }, []);
  const saveEmergency = async () => {
    if (!number.trim()) {
      Alert.alert("Falta el numero", "Escribe el numero local de emergencias.");
      return;
    }
    await vaultStore.setEmergencyNumber(number.trim());
    Alert.alert(
      "Configuracion guardada",
      "El numero de emergencias se guardo localmente.",
    );
  };
  const saveContact = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert("Faltan datos", "Indica al menos nombre y telefono.");
      return;
    }
    await vaultStore.saveEmergencyContact({
      id: Date.now().toString(),
      name: name.trim(),
      relationship: relationship.trim() || "Contacto",
      phone: phone.trim(),
    });
    setName("");
    setRelationship("");
    setPhone("");
    await load();
    Alert.alert(
      "Contacto guardado",
      "El contacto se guardo solo en este dispositivo.",
    );
  };
  const clear = () =>
    Alert.alert("Borrar datos", "Eliminar los datos guardados localmente?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          await vaultStore.clearLocalData();
          await load();
          Alert.alert(
            "Datos eliminados",
            "El expediente, contactos e historial locales se eliminaron de este dispositivo.",
          );
        },
      },
    ]);
  return (
    <View style={styles.root}>
      <Screen>
        <Text style={styles.kicker}>CONFIGURACION</Text>
        <Text style={styles.title}>Privacidad y seguridad</Text>
        <View style={styles.item}>
          <Text style={styles.itemTitle}>Almacenamiento local</Text>
          <Text style={styles.body}>
            Tus datos permanecen en el dispositivo. La nube estara desactivada
            hasta que la autorices.
          </Text>
        </View>
        <View style={styles.form}>
          <Text style={styles.section}>Emergencias</Text>
          <Text style={styles.label}>Numero local de emergencias</Text>
          <TextInput
            value={number}
            onChangeText={setNumber}
            keyboardType="phone-pad"
            style={styles.input}
          />
          <Pressable style={styles.outlineButton} onPress={saveEmergency}>
            <Text style={styles.outlineText}>Guardar numero</Text>
          </Pressable>
          <Text style={styles.label}>Nombre del contacto</Text>
          <TextInput value={name} onChangeText={setName} style={styles.input} />
          <Text style={styles.label}>Relacion</Text>
          <TextInput
            value={relationship}
            onChangeText={setRelationship}
            placeholder="Ej. Familiar"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          <Text style={styles.label}>Telefono</Text>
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
            <View style={styles.contact} key={contact.id}>
              <Text style={styles.contactName}>{contact.name}</Text>
              <Text style={styles.body}>
                {contact.relationship} / {contact.phone}
              </Text>
            </View>
          ))}
        </View>
        <Pressable style={styles.item} onPress={clear}>
          <Text style={styles.itemTitle}>Borrar datos locales</Text>
          <Text style={styles.body}>
            Eliminar el expediente, adjuntos, contactos e historial de este
            dispositivo.
          </Text>
        </Pressable>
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
  title: {
    color: colors.ink,
    fontSize: 28,
    fontWeight: "700",
    marginTop: 6,
    marginBottom: 10,
  },
  section: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 4,
  },
  item: {
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  itemTitle: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  body: { color: colors.muted, lineHeight: 21, marginTop: 7 },
  form: { gap: 8, paddingVertical: spacing.md },
  label: { color: colors.muted, fontSize: 12, fontWeight: "600", marginTop: 8 },
  input: {
    backgroundColor: colors.paper,
    color: colors.ink,
    padding: 12,
    borderRadius: 10,
    fontSize: 16,
  },
  primary: {
    backgroundColor: colors.accent,
    padding: 14,
    borderRadius: 22,
    alignItems: "center",
    marginTop: 8,
  },
  primaryText: { color: colors.paper, fontWeight: "700" },
  outlineButton: { alignSelf: "flex-start", paddingVertical: 8 },
  outlineText: { color: colors.accent, fontWeight: "700" },
  contact: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 12,
    marginTop: 4,
  },
  contactName: { color: colors.ink, fontWeight: "700", fontSize: 16 },
});
