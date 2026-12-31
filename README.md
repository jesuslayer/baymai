# BayMai

Expediente médico personal, local-first, con un asistente que explica tus datos sin diagnosticar. Pensado para personas sin conocimientos médicos: qué tienes registrado, qué no conviene mezclar y qué efectos vigilar, siempre con fuentes y remitiendo al médico o farmacéutico. React Native 0.88 + Expo SDK 58 + TypeScript + SQLite cifrada. La IA corre en el teléfono (Gemma vía llama.cpp); la única conexión a internet es la descarga del modelo, bajo consentimiento.

> **Aviso importante.** BayMai es informativa. **No diagnostica, no receta, no cambia dosis ni suspende tratamientos, y no sustituye a un médico ni a un farmacéutico.** Las advertencias de medicamentos salen de una lista limitada basada en fichas técnicas (FDA/EMA/AEMPS) y la OMS; que no aparezca una advertencia no significa que una combinación sea segura. Ante una emergencia, llama a los servicios de emergencia de tu país. Esta es una versión de prueba: puede tener errores.

## Screenshots

<table><tr>
<td align="center"><img src="docs/images/1-welcome.png" width="180" alt="Clear limits from the start"><br><sub>Clear limits from the start</sub></td>
<td align="center"><img src="docs/images/2-add-medicine.png" width="180" alt="Add medicines by hand"><br><sub>Add medicines by hand</sub></td>
<td align="center"><img src="docs/images/3-warnings.png" width="180" alt="Documented warnings"><br><sub>Documented warnings</sub></td>
<td align="center"><img src="docs/images/4-allergy-check.png" width="180" alt="Allergy check in the chat"><br><sub>Allergy check in the chat</sub></td>
<td align="center"><img src="docs/images/5-emergency.png" width="180" alt="Emergency card, never calls on its own"><br><sub>Emergency card, never calls on its own</sub></td>
</tr></table>

<sub>Android emulator, app in English, made-up data. No AI model installed.</sub>

Documentación: `docs/` (`product-spec`, `architecture`, `data-model`, `ai-spec`, `emergency-spec`, `progress`). Licencia **PolyForm Noncommercial 1.0.0** (`LICENSE`): uso, pruebas y modificaciones libres **sin fines comerciales**; no está permitido venderla ni monetizarla. Atribuciones en `NOTICE.md`.

## Probar la app (Android)

1. Descarga `baymai-v0.3.0-arm64.apk` de la página de [Releases](../../releases). Si sabes hacerlo, comprueba el SHA-256 que aparece en sus notas.
2. En el teléfono, permite instalar desde esa fuente cuando Android lo pida (es normal fuera de Google Play).
3. Requisitos: Android 7+ con procesador de 64 bits. Para el modelo local: 3 GB de RAM (Gemma 3 1B, 0,8 GB de descarga) o 6 GB (Gemma 4 E2B, 3,7 GB, lee fotos de recetas). Sin modelo, el asistente usa solo reglas y tu expediente.
4. En Ajustes puedes cargar datos de ejemplo para explorar sin escribir datos reales. Te recomendamos probar primero así.
5. En Expediente puedes anotar a mano medicamentos, alergias y condiciones. No hace falta descargar ningún modelo de IA.

Qué pasa con tus datos: [PRIVACY.md](PRIVACY.md).

Qué funciona y qué falta en esta versión:

| Funciona | Falta o sin probar |
|---|---|
| Expediente cifrado, anotar y borrar a mano, chat, advertencias de medicamentos, tarjeta de emergencia, adjuntar foto o PDF con revisión antes de guardar, Gemma 3 1B en el teléfono | Gemma 4 E2B leyendo fotos (sin probar en teléfonos reales), iPhone, actualizaciones automáticas, revisión de la base de advertencias por un profesional |

## Dar feedback

Abre un [Issue](../../issues/new/choose) con la plantilla "Feedback de prueba" o "Error". No pegues datos médicos reales: usa ejemplos inventados o los datos de ejemplo de la app.

## Idiomas

La app está en **español e inglés**. Usa el idioma del teléfono y se puede cambiar en Ajustes → Idioma. La detección de emergencias, las intenciones del asistente, la base de advertencias y los prompts de Gemma funcionan en ambos idiomas.

---

## English summary

BayMai is a local-first personal medical record for people without medical training: what you take, what not to mix and what side effects to watch for, always with sources and a referral to your doctor or pharmacist. Everything runs on the phone (encrypted SQLite, Gemma via llama.cpp); the only internet access is the one-time model download, with your consent.

**Important notice.** BayMai is informational. It does not diagnose, prescribe, change doses or stop treatments, and it does not replace a doctor or pharmacist. The medicine warnings come from a limited list based on product labels (FDA/EMA/AEMPS) and WHO guidance; the absence of a warning does not mean a combination is safe. In an emergency, call your local emergency number. This is a test version and may contain errors.

**License.** PolyForm Noncommercial 1.0.0 (`LICENSE`): you may use, test and modify BayMai for noncommercial purposes; selling it or using it commercially is not permitted.

**Try it (Android):** download `baymai-v0.3.0-arm64.apk` from the [Releases](../../releases) page, allow installs from that source when Android asks, and open the app. Requirements: 64-bit Android 7+; 3 GB of RAM for Gemma 3 1B (0.8 GB download) or 4-6 GB for Gemma 4 E2B (reads photos of prescriptions). Load sample data in Settings before entering anything real. Feedback goes through Issues; please do not paste real medical data. Privacy: [PRIVACY.md](PRIVACY.md).

## Requisitos

- Node 22.13+ o 24.3+ y npm.
- Para el build nativo Android en Windows (lo que hizo falta de verdad):
  - Android Studio con SDK 36/37, NDK 27.1.12297006 y **CMake 3.31.6** (el 3.22 trae un `ninja` sin soporte de rutas largas y falla con "Filename longer than 260 characters"). Pon `cmake.dir=C:/…/Android/Sdk/cmake/3.31.6` en `android/local.properties`.
  - Un **JDK 17** además del JDK 21 de Android Studio: el plugin de Gradle de React Native lo exige. Descomprime Temurin 17 en `%USERPROFILE%\.jdks` y añade `org.gradle.java.installations.paths=C:/Users/<tu usuario>/.jdks/jdk-17…` en `%USERPROFILE%\.gradle\gradle.properties`.
  - **Python 3** real en el PATH (no el alias de la Microsoft Store): lo necesita el CMake de llama.rn.
  - Variables de usuario `JAVA_HOME` (…\Android Studio\jbr) y `ANDROID_HOME` (…\Android\Sdk). Rutas largas de Windows habilitadas.

## Instalar

```bash
npm install
```

En Windows, el `postinstall` de `llama.rn` descarga binarios para Android e iOS; el paquete de iOS puede fallar o abortar. Si pasa, instala los binarios de Android a mano:

```powershell
# desde PowerShell (usa el tar de Windows)
cd node_modules\llama.rn
node -e "const fs=require('fs');const m=JSON.parse(fs.readFileSync('install/native-artifacts.json','utf8'));fs.writeFileSync('install/native-artifacts.full.json',JSON.stringify(m));fs.writeFileSync('install/native-artifacts.json',JSON.stringify({artifacts:m.artifacts.filter(a=>a.name==='android-jni-libs')}))"
node install/download-native-artifacts.js
node -e "const fs=require('fs');fs.copyFileSync('install/native-artifacts.full.json','install/native-artifacts.json');fs.unlinkSync('install/native-artifacts.full.json')"
```

## Ejecutar

| Objetivo | Comando | Qué funciona |
|---|---|---|
| Web (rápido para UI) | `npx expo start --web` | Todo menos adjuntos nativos, cifrado y modelo local |
| Expo Go en iPhone/Android | `npx expo start` y escanear el QR | Lo anterior + adjuntos y emergencias; sin modelo local ni cifrado |
| Build nativo Android (emulador o teléfono) | `npx expo prebuild --platform android` y `npx expo run:android` | Todo: Gemma local, SQLCipher, PDF |
| iOS nativo | `eas build -p ios` (requiere Apple Developer Program) | Todo |

Las carpetas `android/` e `ios/` se generan con `expo prebuild` y no se versionan.

## Probar

```bash
npm run typecheck   # TypeScript
npm test            # jest: router de intenciones, capa de seguridad, normalizador de análisis
```

## Modelos de IA

Se descargan desde Ajustes → Inteligencia artificial, solo tras aceptar el aviso de tamaño y origen:

- Gemma 3 1B (0,8 GB): chat sobre el expediente, sin visión. Para teléfonos con poca RAM y para el emulador.
- Gemma 4 E2B (3,1 GB + 0,56 GB de proyector): lee fotos de recetas y resultados. Recomendado 6 GB de RAM.

Sin modelo descargado, el asistente usa el proveedor de reglas, que solo repite lo guardado en el expediente.

## Principios de seguridad

- No diagnostica, no receta, no cambia dosis ni suspende tratamientos; la capa de seguridad filtra esas frases aunque el modelo las produzca.
- Frases de emergencia muestran una tarjeta; la app nunca llama sola.
- Nada extraído por IA se guarda sin que la persona lo revise.
- "Borrar datos locales" elimina base de datos, adjuntos y registros.
