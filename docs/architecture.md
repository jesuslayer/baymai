# MedVault · Arquitectura

## Estado (2026-10-24)

MVP local-first en React Native 0.88 + Expo SDK 58 + TypeScript, con persistencia SQLite, asistente con capa de seguridad, flujo de documentos con revisión humana y proveedor de IA local (Gemma vía llama.rn) en builds nativos.

## Capas y carpetas

```
app/                      Pantallas Expo Router (index = Asistente, vault = Expediente, settings = Ajustes, review = Revisión de análisis)
src/
  domain/                 Tipos (types.ts), reglas de seguridad (safetyRules.ts), esquema de extracción (analysisSchema.ts)
  application/            Casos de uso: ConversationManager, IntentRouter, SafetyLayer, PatientContextService, AnalysisService, ModelManager
  infrastructure/
    db/                   database.ts (apertura, SQLCipher opcional, migraciones), migrations.ts, repositories.ts, demoData.ts, asyncStorageMigration.ts
    ai/                   AIProvider.ts (interfaz), MockAIProvider.ts, LocalLLMProvider.ts, providerFactory.ts, registerLocal.ts, prompts.ts
    files/                documentStore.ts (adjuntos en carpeta privada), PdfRasterizer.ts
  components/             Screen, BottomNav, ChatMessageBubble, EmergencyCard, ModelDownloadCard
  hooks/                  useAssistant
  utils/                  phone.ts
docs/                     Esta documentación (copiada también al vault de Obsidian)
```

## Flujo de un mensaje

```
Usuario escribe
  → chatRepo.insert (user)
  → SafetyLayer.detectEmergency        → si hay riesgo: tarjeta de emergencia, fin (el modelo no se llama)
  → IntentRouter.classifyIntent        → SAVE_NOTE se resuelve sin modelo
  → PatientContextService.build        → solo registros confirmados
  → providerFactory.getActiveProvider  → Mock (reglas) o Local (Gemma)
  → provider.chat (streaming)
  → SafetyLayer.sanitizeReply          → quita diagnósticos/recetas, añade aviso
  → chatRepo.insert (assistant + tarjeta)
```

## Flujo de un documento

```
Adjuntar → documentStore copia a files/documents/<id>.<ext> → documents + analysis_jobs(DRAFT)
  → pantalla review: consentimiento → runAnalysis (PROCESSING_LOCAL)
  → provider.analyzeDocument (imagen directa; PDF → JPEG por página en build nativo)
  → analysisSchema.normalize → NEEDS_REVIEW | FAILED
  → el usuario edita/apaga ítems → saveReview → registros con source='ai', confirmed=1, document_id → SAVED
```

## Decisiones

- Local-first: la única conexión de red es la descarga del modelo, bajo consentimiento explícito.
- El proveedor de reglas siempre está disponible; el local se registra solo si existe el módulo nativo.
- Nada extraído por IA se guarda sin revisión humana.
- Cifrado SQLCipher con clave en SecureStore en builds nativos; en Expo Go y web la base no está cifrada y la UI lo indica.
- Sin llamadas automáticas: la tarjeta de emergencia solo abre el marcador tras confirmar.

## Entornos

| Entorno | Qué permite |
|---|---|
| Web (`npx expo start --web`) | UI, SQLite (wasm), chat con reglas, expediente, ajustes |
| Expo Go (SDK 58) en iPhone | Lo anterior + adjuntos + emergencias reales |
| Build nativo Android (emulador o teléfono) | Todo, incluido Gemma local, SQLCipher y PDF |
| iPhone físico con build nativo | Requiere Apple Developer Program + EAS Build (pendiente) |
