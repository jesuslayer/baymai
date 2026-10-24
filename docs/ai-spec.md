# MedVault · Especificación de IA

## Principio

La IA de MedVault **no sabe medicina**: lee el expediente del usuario y lo explica con límites estrictos. No se entrena ni se ajusta ningún modelo. Se usa un modelo pequeño preentrenado, un prompt de sistema con las reglas de la spec (§14) y una capa de seguridad en código que actúa antes y después del modelo.

## Proveedores

| Proveedor | Dónde corre | Cuándo se usa |
|---|---|---|
| `MockAIProvider` (Reglas) | Siempre (Expo Go, web, pruebas) | Por defecto y como respaldo si no hay modelo descargado |
| `LocalLLMProvider` (Gemma vía llama.rn) | Build nativo Android/iOS | Cuando el usuario lo elige en Ajustes y hay un modelo listo |
| Nube (futuro) | — | Deshabilitado; siempre pedirá consentimiento por envío |

La interfaz común es `src/infrastructure/ai/AIProvider.ts` (`chat`, `analyzeDocument`, `capabilities`, `isReady`, `release`). `providerFactory.ts` elige el proveedor; el local se registra solo si el módulo nativo existe (`registerLocal.ts`).

## Modelos (catálogo en `src/application/ModelManager.ts`)

| Modelo | Archivos | Tamaño | RAM mínima | Visión |
|---|---|---|---|---|
| Gemma 3 1B Q4_K_M | `ggml-org/gemma-3-1b-it-GGUF` | 0,8 GB | 3 GB | No |
| Gemma 4 E2B Q4_K_M + mmproj Q8_0 | `unsloth/gemma-4-E2B-it-GGUF`, `ggml-org/gemma-4-E2B-it-GGUF` | 3,1 GB + 0,56 GB | 6 GB | Sí |

- Descarga desde Hugging Face **solo tras aceptar un diálogo** que indica tamaño y origen. Es la única conexión de red de la app.
- Destino: `Paths.document/models/<id>/`. Un archivo `.complete` marca la descarga verificada. Se puede pausar, reanudar, cancelar y borrar.
- El modelo activo se guarda en `settings.active_model`; el proveedor preferido en `settings.provider`.

## Parámetros de inferencia

- Contexto: `n_ctx 2048`, `n_batch 256`, `ctx_shift false` (requisito de multimodal), GPU solo en iOS.
- Chat: `temperature 0.7`, `top_k 64`, `top_p 0.95`, `n_predict 256`, plantilla Jinja con `enable_thinking: false`, historial de 6 turnos.
- Extracción: `temperature 0.2`, `top_p 0.9`, `n_predict 1024`, `response_format: json_schema` con `ANALYSIS_SCHEMA` (`src/domain/analysisSchema.ts`). El proyector de visión se carga al analizar y se libera al terminar.

## Capa de seguridad (`src/application/SafetyLayer.ts`)

1. **Antes del modelo**: `detectEmergency` busca frases de riesgo (dolor en el pecho, dificultad para respirar, sangrado, inconsciencia, ideación suicida, anafilaxia, sobredosis…). Si coincide, el modelo no se llama: se muestra la tarjeta de emergencia con confirmación explícita antes de abrir el marcador.
2. **Después del modelo**: `sanitizeReply` elimina frases que diagnostican, recetan, cambian dosis, suspenden tratamientos o afirman seguridad, y las sustituye por una frase segura. Las frases negadas ("no puedo confirmar si es segura") están exentas. Añade el aviso "Esta información es informativa y no sustituye a tu médico."
3. El modelo puede marcar `[EMERGENCIA]` al inicio de su respuesta; la app lo interpreta como tarjeta de emergencia y quita el marcador.

## Análisis de documentos

- Estados: `DRAFT → WAITING_CONSENT → PROCESSING_LOCAL → NEEDS_REVIEW | FAILED → SAVED | DISCARDED`.
- Nada extraído se guarda sin revisión: cada ítem se puede apagar o editar; la confianza < 50 % se resalta.
- Los registros guardados llevan `source = 'ai'`, `confirmed = 1` y `document_id` del adjunto.
- PDF: en build nativo se renderizan hasta 3 páginas a JPEG (`react-native-pdf-thumbnail`) y se tratan como imágenes.

## Riesgos conocidos

- Precisión parcial con recetas manuscritas: mitigado por la revisión humana obligatoria.
- Memoria en teléfonos de 4 GB con Gemma 4 E2B: usar Gemma 3 1B o la variante Q3_K_S.
- llama.rn 0.13 es pre-release; versión fijada. Si falla, el proveedor de reglas sigue funcionando.
