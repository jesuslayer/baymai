# MedVault

Expediente médico personal, local-first, con un asistente que explica tus datos sin diagnosticar. React Native 0.88 + Expo SDK 58 + TypeScript + SQLite. La IA corre en el teléfono (Gemma vía llama.cpp); la única conexión a internet es la descarga del modelo, bajo consentimiento.

Documentación: `docs/` (`product-spec`, `architecture`, `data-model`, `ai-spec`, `emergency-spec`, `progress`).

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
