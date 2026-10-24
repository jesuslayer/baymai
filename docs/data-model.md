# MedVault · Modelo de datos

Base SQLite `medvault.db` (esquema versionado con `PRAGMA user_version`, migraciones en `src/infrastructure/db/migrations.ts`). Cifrado SQLCipher en builds nativos con clave aleatoria guardada en SecureStore.

## Tablas (v1)

| Tabla | Campos principales | Notas |
|---|---|---|
| `settings` | `key`, `value` | `emergency_number`, `provider`, `active_model`, `demo_loaded`, `async_storage_migrated` |
| `documents` | `id`, `name`, `mime_type`, `uri`, `size`, `kind` (`image`/`pdf`/`other`), `created_at` | El archivo vive en `files/documents/<id>.<ext>` dentro de la carpeta privada de la app |
| `analysis_jobs` | `id`, `document_id`, `status`, `provider_used`, `result_json`, `error`, `duration_ms`, `created_at`, `updated_at` | Estados: `DRAFT`, `WAITING_CONSENT`, `PROCESSING_LOCAL`, `PROCESSING_CLOUD`, `NEEDS_REVIEW`, `COMPLETED`, `FAILED`, `SAVED`, `DISCARDED` |
| `medications` | `id`, `name`, `dose`, `frequency`, `duration`, `route`, `active`, `source`, `confirmed`, `document_id`, `created_at` | |
| `allergies` | `id`, `substance`, `reaction`, `severity`, `source`, `confirmed`, `document_id`, `created_at` | |
| `conditions` | `id`, `name`, `status`, `diagnosed_at`, `source`, `confirmed`, `document_id`, `created_at` | |
| `lab_results` | `id`, `test`, `value`, `unit`, `reference_range`, `taken_at`, `source`, `confirmed`, `document_id`, `created_at` | |
| `notes` | `id`, `content`, `created_at` | Notas libres dictadas en el chat ("nota: …") |
| `chat_messages` | `id`, `role`, `content`, `intent`, `card_json`, `created_at` | `card_json` guarda la tarjeta inline (emergencia, listas, análisis) |
| `emergency_contacts` | `id`, `name`, `relationship`, `phone`, `created_at` | Máximo 2; el más nuevo reemplaza al más viejo |
| `emergency_events` | `id`, `action` (`dialer`/`contact`), `number`, `created_at` | Auditoría local de cada intento de llamada |

Convenciones:
- `source` ∈ `user` | `ai` | `demo`. `confirmed = 1` significa que una persona lo revisó.
- `document_id` enlaza el registro con el adjunto del que salió (`ON DELETE SET NULL`).
- Todas las fechas en ISO 8601 (texto).

## Tipos de dominio

Definidos en `src/domain/types.ts`: `Medication`, `Allergy`, `MedicalCondition`, `LabResult`, `Note`, `MedicalDocument`, `AnalysisJob`, `AnalysisResult` (salida del modelo, spec §15.3), `ChatMessage`/`ChatCard`, `EmergencyContact`, `EmergencyEvent`, `Intent`, `ProviderId`.

## Archivos en disco

```
<documentos de la app>/
  files/documents/<id>.<ext>   adjuntos copiados
  models/<modelId>/            pesos GGUF + mmproj + marcador .complete
```
