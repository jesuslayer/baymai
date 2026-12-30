# Privacidad de BayMai

Vigente para la versión 0.3.0.

**En corto:** tus datos médicos se quedan en tu teléfono. BayMai no tiene servidores, cuentas, anuncios ni analítica, y quien la desarrolla no puede ver lo que guardas.

## Qué se guarda y dónde

- **Expediente, chat, notas y contactos:** en una base de datos cifrada (SQLCipher) dentro del teléfono. La clave se genera en tu equipo y se guarda en el almacén seguro de Android. Si no se puede cifrar, la app no guarda nada.
- **Fotos y PDF que adjuntas:** en la carpeta privada de la app. Otras apps no pueden leerlos, pero estos archivos **no llevan el cifrado propio de la base de datos**: los protege el cifrado y el bloqueo del teléfono. Usa PIN, patrón o huella.
- **Copias de seguridad:** desactivadas a propósito, para que nada médico acabe en la nube. Si pierdes el teléfono o desinstalas la app, los datos se pierden.

## Cuándo usa internet

Solo si aceptas descargar un modelo de IA. El archivo viene de Hugging Face, que verá tu dirección IP y qué archivo descargas, como cualquier web. No se envía nada de tu expediente. Después, la IA funciona sin conexión.

## Permisos

- **Internet:** para esa descarga.
- **Vibración, biometría y huella:** los declaran bibliotecas que usa la app. BayMai no te pide la huella ni accede a ella.

BayMai no pide ubicación, contactos, cámara, micrófono ni acceso general a tus archivos.

## Borrar tus datos

Puedes quitar cada registro o documento en Expediente, o todo en Ajustes → Borrar datos locales. Desinstalar la app también lo elimina.

## Si escribes un Issue en GitHub

Los Issues son públicos. No pongas datos médicos reales ni capturas con información personal.

---

# BayMai privacy (English)

**In short:** your medical data stays on your phone. BayMai has no servers, accounts, ads or analytics, and its developer cannot see what you store.

- **Records, chat, notes and contacts** are kept in an encrypted database (SQLCipher). The key is created on your device and kept in Android's secure storage. If encryption is unavailable, the app stores nothing.
- **Photos and PDFs you attach** are kept in the app's private folder. Other apps cannot read them, but these files **do not have the database's own encryption**: your phone's encryption and screen lock protect them.
- **Backups are disabled on purpose.** If you lose the phone or uninstall the app, the data is gone.
- **Internet** is used only if you agree to download an AI model from Hugging Face, which will see your IP address and the file requested. Nothing from your records is sent.
- **Delete** single items in Records, or everything in Settings.
- GitHub Issues are public: do not post real medical data.
