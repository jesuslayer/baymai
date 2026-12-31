# BayMai · Progreso

Última actualización: 2026-10-24 (sesiones 1-4 del plan de finalización).

## Estado real del MVP

| Área | Estado | Dónde se probó |
|---|---|---|
| Persistencia SQLite (expo-sqlite, migraciones versionadas) | ✅ Hecho | Web (Chrome) con datos persistentes tras recargar |
| Cifrado SQLCipher con clave en SecureStore | ⚙️ Código listo; se activa en el build nativo (`useSQLCipher`) | Pendiente build Android |
| Chat con historial persistente y tarjetas inline | ✅ Hecho | Web |
| Router de intenciones (10 intenciones de la spec) | ✅ Hecho, 13 casos de prueba | jest |
| Capa de seguridad: detección de emergencia + filtro de respuestas | ✅ Hecho, 20 casos de prueba | jest + web |
| Tarjeta de emergencia con confirmación antes de llamar | ✅ Hecho | Web (marcador no disponible en web, esperado) |
| Proveedor de reglas (MockAIProvider) | ✅ Hecho | Web |
| Proveedor local Gemma (llama.rn) | ⏳ En curso (Fase 3) | — |
| Adjuntar documento: copia a carpeta privada + registro | ✅ Hecho | Pendiente probar (el selector de archivos no se puede automatizar en web) |
| Análisis con consentimiento → revisión editable → guardado | ✅ Hecho con proveedor de reglas | Pendiente probar en emulador |
| PDF → imagen (react-native-pdf-thumbnail) | ⚙️ Instalado, solo funciona en build nativo | Pendiente |
| Expediente con secciones y documentos con estado | ✅ Hecho | Web |
| Datos de ejemplo bajo demanda y borrado total | ✅ Hecho | Web |

## Bitácora

### 2026-10-23 · Sesión 1
- Diagnóstico honesto: el código era un esqueleto (~700 líneas) con chat y revisión falsos.
- Decisiones: IA local con Gemma vía llama.rn; nube opcional después; sin entrenar modelos. Solo hay iPhone y no hay Mac → desarrollo en emulador Android + Expo Go + web.
- Git reparado (`safe.directory`), identidad local anónima, rama `feature/mvp-ia-local`.
- Subida a Expo SDK 58 / React Native 0.88 (Expo Go de tienda solo abre SDK 58). `web.output: static`.
- Variables de usuario `JAVA_HOME` (JDK de Android Studio) y `ANDROID_HOME`.

### 2026-10-23 · Sesión 2
- `src/domain/types.ts`, esquema SQL v1, repositorios, migración única desde AsyncStorage, datos demo bajo demanda.
- Bugs corregidos: llaves duplicadas en expediente, spinner infinito tras borrar, teléfono sin sanear, `canOpenURL` con `tel:` en Android 11+.
- Hallazgo: `withExclusiveTransactionAsync` no existe en web → se usa `withTransactionAsync`.

### 2026-10-24 · Sesión 3
- Asistente: `IntentRouter`, `SafetyLayer`, `PatientContextService`, `ConversationManager`, `AIProvider` + `MockAIProvider`, `providerFactory`.
- Chat reescrito con historial, streaming parcial, tarjetas y `EmergencyCard`.
- Falso positivo corregido: frases negadas ("no puedo confirmar si es segura") ya no se bloquean.
- jest-expo configurado; 37 pruebas en verde.

### 2026-10-24 · Sesión 4
- Flujo de documentos: `documentStore` (copia a `files/documents/`), `AnalysisService` (DRAFT → WAITING_CONSENT → PROCESSING_LOCAL → NEEDS_REVIEW/FAILED → SAVED/DISCARDED), `analysisSchema` (JSON Schema + normalizador tolerante), `PdfRasterizer` (carga perezosa del módulo nativo).
- Pantalla de revisión con consentimiento, listas editables por entidad, confianza por campo y guardado con `confirmed = true` y `document_id`.

### 2026-10-24 · Sesión 5
- Fase 3 implementada: `ModelManager` (catálogo Gemma 3 1B / Gemma 4 E2B + mmproj, descarga con consentimiento, pausa/reanudar/cancelar/borrar), `LocalLLMProvider` sobre llama.rn 0.13.0-rc.8 (chat en streaming, extracción con JSON Schema y proyector de visión), selector de proveedor y tarjetas de modelo en Ajustes. `app.json` con SQLCipher, llama.rn, build-properties y dev-client.
- Nuevo módulo de **advertencias offline** (`drugKnowledge.ts` + `InteractionChecker.ts`): ~60 fármacos, ~60 interacciones, reacciones cruzadas con alergias y precauciones OTC, con severidad y fuente; integrado en el chat (tarjeta "Advertencias documentadas") y al guardar medicamentos. 9 pruebas nuevas (46 en total).
- Build Android nativo en Windows, obstáculos resueltos uno a uno:
  1. `npm install llama.rn` falla por el `tar` de Git Bash y por el paquete iOS → instalación con `--ignore-scripts` + script de artefactos solo Android desde PowerShell.
  2. Gradle exige **JDK 17** (Android Studio trae 21) → Temurin 17 en `~/.jdks` + `org.gradle.java.installations.paths`.
  3. CMake de llama.rn exige **Python 3** real en PATH.
  4. `ninja` 1.10 de CMake 3.22 no soporta rutas largas → CMake 3.31.6 vía `cmake.dir` en `local.properties`.
- Emulador `Medium_Phone_API_36.1` con RAM subida a 6 GB (backup `config.ini.bak-baymai`).

### 2026-10-24 · Sesión 6 (build y pruebas en emulador)
- Build Android debug **exitoso** (`app-debug.apk`, 129 MB, x86_64) tras tres obstáculos más: demonio de Gradle zombi, falta de memoria (Chrome + emulador + Gradle) → emulador apagado durante la compilación y `org.gradle.workers.max=4`, y `expo-splash-screen` requerido por el dev client.
- Metro se colgaba indexando los artefactos nativos → `blockList` en `metro.config.js`.
- **Probado en el emulador (Android 16, x86_64, 6 GB)**:
  - Base de datos **SQLite cifrada** (SQLCipher activo, lo indica Ajustes).
  - Datos de ejemplo, expediente, chat con reglas y tarjeta de **advertencias documentadas** (Ibuprofeno + Losartán con fuente).
  - Adjuntar receta (selector de archivos del sistema) → copia privada → consentimiento → revisión editable con confianza por campo → descartar.
  - **Descarga de Gemma 3 1B** (806 MB) con diálogo de consentimiento, barra de progreso, pausa/cancelar, recuperación tras un corte de red y marcador `.complete`.
  - **Gemma 3 1B respondiendo en el dispositivo**: carga 1 s; 660 tokens de prompt a 8,8 tok/s y generación a 7,3 tok/s en CPU x86 (102 s en total). En un teléfono ARM con dotprod/i8mm se espera varias veces más rápido.
- Correcciones salidas de la prueba: alternancia estricta usuario/asistente que exige la plantilla de Gemma (`normalizeHistory`), respaldo automático al proveedor de reglas si el modelo local falla, saltos de línea y Markdown en las respuestas, exención para frases que repiten lo registrado.
- 49 pruebas unitarias en verde.

### 2026-10-24 · Sesión 7 (visión, inglés, preparación de publicación)
- **Gemma 4 E2B compacto (Q3_K_S, 3,0 GB) leyendo una foto de receta en el emulador**: confianza 95 %, paciente y médico, 2 medicamentos y el texto completo; 121 s en CPU x86 (5,5 s carga del proyector, 47 s imagen de 221 tokens, 73 s JSON). Tras guardar, el chat avisó "Amoxicilina + alergia a penicilina" (riesgo alto) e "Ibuprofeno + Losartán" (precaución). Nuevo catálogo con la variante compacta para teléfonos de 4 GB.
- Correcciones salidas de la prueba: el normalizador descarta nombres "null"/"ninguna"; el prompt exige listas vacías cuando no hay datos y separa dosis/frecuencia/duración; borrar el modelo activo limpia la selección.
- **Bilingüe español/inglés**: módulo `src/i18n` con diccionarios tipados, idioma del teléfono + selector en Ajustes, todas las pantallas, el asistente, la capa de seguridad, el router, la base de advertencias (textos en inglés en `drugKnowledge.en.ts` y 56 entradas con nombres en inglés) y los prompts. Verificado en el emulador: cambio instantáneo de idioma; Gemma respondía en español por el historial → prompt reforzado. 53 pruebas.
- Publicación preparada: historial git anónimo (filter-branch), LICENSE MIT, NOTICE, README con aviso y guía de prueba, plantillas de Issues, icono provisional, keystore propia fuera del repo (`C:\Users\<usuario>\.baymai\`) con plugin de firma, primer `app-release.apk`/`.aab` ARM64 firmados. El escaneo detectó la IP local (`react_native_dev_server_ip`) y rutas de la caché de Gradle en las librerías nativas → recompilar con `-PreactNativeDevServerIp=127.0.0.1` y `GRADLE_USER_HOME` sin el nombre de usuario.

### 2026-10-24 · Release limpio v0.2.0
- `dist/baymai-v0.2.0-arm64.apk` (129 MB) y `dist/baymai-v0.2.0.aab` (108 MB), firmados con el certificado `CN=BayMai` (firma v2), `versionCode 2`, solo `arm64-v8a`, compilados con `GRADLE_USER_HOME=D:\gradle-home` y `-PreactNativeDevServerIp=127.0.0.1`. Escaneo de privacidad: sin usuario, sin correo, sin IP local; solo el nombre de la carpeta del proyecto en rutas de compilación y el diccionario Brotli de una librería. SHA-256 en `dist/RELEASE-NOTES-v0.2.0.md`.
- Pendiente de decisión del usuario: dónde crear el repositorio privado (cuenta personal u organización) para subir el código y la Release.

### 2026-10-24 · Renombrado a BayMai y release definitivo
- Nombre verificado libre (tiendas, marcas, GitHub). Renombrado en 23 archivos: nombre visible, `app.baymai`, textos, docs, base de datos `baymai.db`, propiedades de firma `BAYMAI_UPLOAD_*`; las claves antiguas de AsyncStorage se conservan como origen de migración.
- Keystore nueva `CN=BayMai` (fuera del repo). `dist/baymai-v0.2.0-arm64.apk` (129 MB) y `dist/baymai-v0.2.0.aab`: firma verificada, paquete `app.baymai`, sin datos personales ni IP local. SHA-256 en `dist/RELEASE-NOTES-v0.2.0.md`.
- Repositorio privado `baymai` creado en la cuenta GitHub del usuario y `master` subido; pendiente transferirlo a la organización `baymai-app` cuando el usuario la cree.
- Licencia cambiada de MIT a **PolyForm Noncommercial 1.0.0** (2026-10-24, decisión del usuario: nadie puede vender ni monetizar la app). Nadie había recibido el código bajo MIT, así que el cambio no deja derechos previos.

### 2026-12-31 · v0.3.0 lista para publicar
- `dist/baymai-v0.3.0-arm64.apk`: mismo certificado `CN=BayMai` que v0.2.0, `versionCode 3`, copia de seguridad de Android desactivada. SHA-256 `5724b8e56342f5c6cf55eb285c29a797647aebef3dca56f18b917734153ea43a`.
- Probado en el emulador con una copia de prueba (`-Pexpo.useLegacyPackaging=true`, solo para el emulador x86): anotar y quitar datos, persistencia, advertencias, alergia en inglés, tarjeta de emergencia, borrar todo, descargar/pausar/reanudar Gemma 3 1B y chatear con ella.
- Sin probar: teléfono real, actualización desde v0.2.0 y lectura de fotos con Gemma 4 en esta versión.
- 97 pruebas automáticas y `tsc` correctos.

## Pendiente

- Probar Gemma 4 E2B con visión (3,7 GB) en el emulador o, mejor, en un teléfono ARM real.
- Generar APK de release para ARM64 (`gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a`, ~20 min y mucha RAM) o `eas build -p android` en la nube. Lleva firma de depuración; para Play Store hace falta keystore propio.
- iPhone: EAS Build + Apple Developer Program.
- Afinar la base de advertencias con un farmacéutico/médico antes de publicarla.

## Siguiente

1. Fase 3: `llama.rn` + `ModelManager` (descarga con consentimiento) + `LocalLLMProvider` (Gemma 3 1B texto; Gemma 4 E2B + mmproj visión). Selector de proveedor en Ajustes.
2. Fase 5: `npx expo prebuild --platform android` y `npx expo run:android` en el AVD `Medium_Phone` (subir RAM a 6-8 GB).
3. Probar Expo Go en el iPhone (SDK 58) para UI, SQLite, adjuntos y emergencias.
4. Fase 6: actualizar `architecture.md`, `data-model.md`, nuevo `ai-spec.md`, README.

## Decisiones y restricciones

- iPhone físico con build nativo requiere Apple Developer Program (99 USD/año) + EAS Build. Diferido.
- Nada sale del dispositivo sin consentimiento explícito; la única descarga es el modelo, una vez.
- Nunca se guarda un dato extraído por IA sin revisión humana.
