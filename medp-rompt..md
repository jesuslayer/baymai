Sí. Te respondo primero la duda estratégica y luego te dejo el documento completo listo para guardar y pasar a Codex.

---

# ¿Integramos la función de llamadas de emergencia ahora o después?

## Respuesta corta

**Intégrala ahora, pero solo en versión básica y segura.**  
La función completa de llamadas automáticas, MCP de telefonía, SMS, ubicación y contactos de emergencia avanzados puede ir después.

---

## Qué conviene integrar ahora

Para el MVP, deberías incluir solo esto:

```text
1. Detección de emergencia en el chat.
2. Tarjeta visual de emergencia.
3. Botón para llamar a servicios de emergencia usando el teléfono del sistema.
4. Botón para llamar a un contacto de emergencia guardado.
5. Configuración básica de contactos de emergencia.
6. Configuración de país o número local de emergencia.
7. Confirmación explícita del usuario antes de llamar.
8. Registro básico de eventos de emergencia.
```

---

## Qué conviene dejar para después

```text
1. Llamada automática sin confirmación.
2. Envío automático de SMS.
3. Compartir ubicación en tiempo real.
4. Integración con smartwatch.
5. Detección por voz.
6. Botón de pánico avanzado.
7. MCP completo de telefonía.
8. Integración con servicios de emergencia públicos.
9. Geolocalización precisa.
10. Escalado automático a contactos múltiples.
```

---

## Por qué no hacer llamada automática al inicio

Por riesgo:

```text
- Puede llamar por error.
- Puede requerir permisos sensibles.
- Puede variar según país.
- Puede tener implicaciones legales.
- iOS y Android restringen llamadas automáticas.
- Debe haber confirmación clara del usuario.
```

La versión segura inicial debería ser:

> La IA detecta posible emergencia y muestra una tarjeta con acciones.  
> El usuario presiona llamar.  
> El sistema abre la app de llamadas del teléfono.

---

# Arquitectura recomendada para la función de emergencia

## Módulo actual

```text
EmergencyModule
├── EmergencyDetectionService
├── EmergencyCardUI
├── EmergencyContactStore
├── EmergencyCallLauncher
├── EmergencyConsentService
└── EmergencyAuditLog
```

---

## Flujo inicial

```text
Usuario escribe algo preocupante
        ↓
SafetyLayer detecta posible emergencia
        ↓
La IA no responde solo con texto
        ↓
Muestra EmergencyCard
        ↓
Usuario decide:
- Llamar emergencia.
- Llamar contacto.
- Descartar.
        ↓
Si acepta:
- Se abre el marcador telefónico del sistema.
- Se registra evento local.
```

---

## Ejemplo en chat

Usuario:

```text
Tengo dolor fuerte en el pecho y me cuesta respirar.
```

IA:

```text
Esto podría ser una emergencia médica.
No puedo diagnosticarte, pero debes buscar atención inmediata.
```

Tarjeta:

```text
┌────────────────────────────────┐
🚨 Posible emergencia médica     │
│                                │
Si tus síntomas son intensos,     │
llama a emergencias ahora.        │
│                                │
[ Llamar emergencias ]            │
[ Llamar contacto ]               │
[ Estoy bien / descartar ]        │
└────────────────────────────────┘
```

---

# Arquitectura futura con Skills / MCP

Más adelante puedes convertir esto en skills o herramientas MCP.

## Skills posibles

```text
emergency.detect
emergency.show_card
emergency.call_services
emergency.call_contact
emergency.send_sms
emergency.share_location
emergency.notify_contact
emergency.start_sos_countdown
```

---

## MCP posible

```text
mcp://telephony
├── call.open_dialer
├── call.start_call
├── sms.send_message
├── location.share_once
├── location.share_live
└── contacts.get_emergency_contacts
```

Pero esto debe tener:

```text
- Consentimiento explícito.
- Confirmación humana.
- Auditoría.
- Límites de uso.
- Permiso del sistema operativo.
- Configuración de país.
```

---

# Documento para Codex

Como no puedo generar directamente un archivo descargable, te dejo el documento completo en formato Markdown.

Solo tienes que:

```text
1. Copiar el contenido.
2. Guardarlo como:
   MEDVAULT_CODEX_SPEC.md
3. Pasarlo a Codex.
```

---

```md
# MedVault - Documento maestro para Codex

## 1. Nombre del proyecto

MedVault.

## 2. Descripción general

MedVault es una aplicación médica personal local-first que permite a los usuarios almacenar, organizar y consultar su información médica privada desde su celular o computadora.

La app debe incluir un asistente conversacional tipo chat, similar a Qwen, ChatGPT o Claude, pero especializado únicamente en salud personal del usuario: medicamentos, alergias, recetas, laboratorios, condiciones médicas, documentos médicos, notas de salud y emergencias.

La aplicación debe ser privada, segura, escalable y preparada para futuras funciones premium en la nube.

## 3. Principios del producto

### 3.1. Local-first

Los datos del usuario deben guardarse principalmente en el dispositivo. La nube solo debe usarse cuando el usuario lo autorice explícitamente.

### 3.2. Privacidad

La app no debe enviar datos médicos a servicios externos sin consentimiento claro. El usuario debe poder controlar qué datos se usan y qué datos se envían.

### 3.3. La IA no diagnostica

La IA no debe diagnosticar enfermedades, recetar medicamentos, cambiar tratamientos ni afirmar que un medicamento es seguro.

### 3.4. La IA organiza y explica

La IA puede:
- Extraer información de documentos.
- Organizar medicamentos.
- Guardar alergias.
- Resumir expedientes.
- Recordar información registrada.
- Preparar preguntas para el médico.
- Mostrar advertencias informativas.

### 3.5. Confirmación humana

Cuando la IA extraiga información médica, el usuario debe revisar y confirmar antes de guardar.

### 3.6. Seguridad en emergencias

Si el usuario describe síntomas graves o riesgo inmediato, la app debe mostrar una tarjeta de emergencia con acciones claras, pero no debe realizar llamadas automáticas sin confirmación explícita.

## 4. Objetivo del MVP

Crear la base de una app móvil multiplataforma con:

1. Chat médico personal con IA.
2. Entrada de texto.
3. Adjuntos de imágenes.
4. Adjuntos de PDF.
5. Preparación para adjuntar videos cortos en el futuro.
6. Análisis básico de documentos médicos.
7. Revisión manual de datos extraídos.
8. Expediente médico local.
9. Medicamentos.
10. Alergias.
11. Condiciones médicas.
12. Laboratorios.
13. Documentos médicos.
14. Módulo básico de emergencias.
15. Arquitectura escalable para IA local, IA cloud, skills y MCP.

## 5. No objetivos del MVP

Por ahora no se debe implementar:

1. Diagnóstico médico.
2. Recomendación de tratamientos.
3. Interpretación clínica de radiografías.
4. Llamadas automáticas sin confirmación.
5. SMS automáticos.
6. Compartición de ubicación en tiempo real.
7. Integración con hospitales.
8. Facturación.
9. Telemedicina.
10. Cuenta premium completa.
11. Sincronización cloud completa.
12. Marketplace de plugins.
13. Análisis genético avanzado.
14. Investigación de tratamientos experimentales.

## 6. Plataformas objetivo

Inicialmente:

- Android.
- iOS.

Preparado para futuro:

- Windows.
- macOS.
- Linux.
- Web.

Se recomienda arquitectura multiplataforma, por ejemplo Flutter, pero Codex debe priorizar una arquitectura modular independiente del framework.

## 7. Arquitectura general

La arquitectura debe dividirse en capas:

```text
Presentación
├── UI
├── Pantallas
├── Componentes
└── Navegación

Aplicación / Casos de uso
├── Analizar documento
├── Guardar medicamento
├── Guardar alergia
├── Guardar condición
├── Consultar expediente
├── Detectar emergencia
└── Crear recordatorio

Dominio
├── Entidades
├── Reglas médicas básicas
├── Políticas de seguridad
└── Modelos de consentimiento

Infraestructura
├── Base de datos local
├── Almacenamiento de archivos
├── Cámara
├── Galería
├── Red
├── IA local
├── IA cloud
├── Skills
├── MCP
└── Telefonía básica
```

## 8. Módulos principales

### 8.1. AssistantChatModule

Módulo principal de chat.

Responsabilidades:
- Mostrar conversación entre usuario e IA.
- Permitir entrada de texto.
- Permitir adjuntos.
- Mostrar tarjetas médicas.
- Mostrar estados de análisis.
- Mostrar tarjetas de emergencia.
- Permitir acciones rápidas.

### 8.2. ComposerModule

Componente de entrada del usuario.

Debe soportar:
- Texto libre.
- Botón de adjuntar.
- Adjuntos de cámara.
- Adjuntos de galería.
- Adjuntos PDF.
- Notas rápidas.
- Futuro: video corto.
- Futuro: voz.
- Botón de enviar.
- Chips de acciones rápidas.

### 8.3. AttachmentModule

Responsabilidades:
- Validar archivos.
- Mostrar vista previa.
- Guardar adjuntos localmente.
- Generar miniaturas.
- Asociar adjuntos a análisis.
- Preparar escalabilidad para video corto.

Tipos actuales:
- TEXT_NOTE.
- IMAGE_JPG.
- IMAGE_PNG.
- IMAGE_WEBP.
- DOCUMENT_PDF.

Tipos futuros:
- VIDEO_MP4.
- VIDEO_MOV.
- AUDIO_M4A.
- AUDIO_WAV.
- DICOM_IMAGE.

### 8.4. AnalysisModule

Responsabilidades:
- Recibir texto y adjuntos.
- Crear un trabajo de análisis.
- Pedir consentimiento si se usará IA externa.
- Procesar localmente si es posible.
- Enviar a AI Gateway si corresponde.
- Recibir entidades médicas.
- Mostrar resultado para revisión.

Entidades extraíbles:
- Medicamentos.
- Alergias.
- Condiciones.
- Resultados de laboratorio.
- Instituciones.
- Médicos.
- Fechas.
- Documentos.

### 8.5. ReviewModule

Responsabilidades:
- Mostrar datos extraídos por la IA.
- Permitir editar.
- Permitir confirmar.
- Permitir descartar.
- Mostrar nivel de confianza.
- Mostrar advertencias.
- Guardar solo después de confirmación.

### 8.6. VaultModule

Responsabilidades:
- Guardar expediente médico local.
- Mostrar documentos.
- Mostrar medicamentos.
- Mostrar alergias.
- Mostrar condiciones.
- Mostrar laboratorios.
- Mostrar notas.
- Mostrar adjuntos.
- Permitir búsqueda.

### 8.7. EmergencyModule

Responsabilidades:
- Detectar posibles emergencias en el chat.
- Mostrar tarjeta de emergencia.
- Permitir llamar a servicios de emergencia.
- Permitir llamar a contactos de emergencia.
- Abrir el marcador telefónico del sistema.
- Registrar eventos de emergencia.
- No realizar llamadas automáticas sin confirmación.

## 9. UI principal

La app debe tener una interfaz conversacional.

### 9.1. Pantalla principal

Debe incluir:

```text
Header
├── Título de la app.
├── Indicador de privacidad.
├── Botón de configuración.
└── Botón de expediente.

MessageList
├── Mensajes del usuario.
├── Mensajes de la IA.
├── Tarjetas médicas.
├── Tarjetas de documentos.
├── Tarjetas de emergencia.
└── Indicador de análisis.

QuickActionsBar
├── Mis medicamentos.
├── Mis alergias.
├── Mi último laboratorio.
├── Analizar documento.
└── Resumen médico.

ComposerBox
├── Botón de adjuntos.
├── Textbox principal.
├── Vista previa de adjuntos.
├── Botón de enviar.
└── Futuro botón de voz.
```

### 9.2. Comportamiento del chat

La IA debe responder como asistente médico personal, usando principalmente el expediente local del usuario.

La IA puede responder preguntas como:

- ¿Qué medicamentos estoy tomando?
- ¿Tengo alguna alergia?
- ¿Qué dice mi último laboratorio?
- Analiza esta receta.
- Guarda esta nota.
- ¿Tengo alguna contraindicación registrada?
- Hazme un resumen para el médico.
- Necesito ayuda.

### 9.3. Respuestas de la IA

La IA debe responder con texto y tarjetas.

Tipos de tarjetas:

- TextCard.
- MedicationCard.
- AllergyCard.
- ConditionCard.
- LabResultCard.
- DocumentAnalysisCard.
- WarningCard.
- EmergencyCard.
- ConfirmationCard.
- SourceCard.

### 9.4. Ejemplo de consulta

Usuario:

```text
¿Qué medicamentos tomo?
```

IA:

```text
Según tu expediente local, tienes medicamentos activos.
```

Luego muestra tarjetas:

```text
Medicamento: Losartán
Dosis: 50 mg
Frecuencia: cada 24 horas
Estado: activo
Fuente: receta médica
```

### 9.5. Ejemplo de análisis

Usuario:

```text
Analiza esta receta.
[imagen adjunta]
```

IA:

```text
He analizado el documento. Parece una receta médica.
```

Tarjeta:

```text
Tipo: Receta médica
Confianza: 92%

Medicamento detectado:
Losartán
50 mg
cada 24 horas

[ Revisar ]
[ Guardar ]
[ Descartar ]
```

## 10. Módulo de emergencias

### 10.1. Objetivo

Permitir que el usuario pueda pedir ayuda rápidamente si la necesita.

### 10.2. Alcance inicial

El MVP debe incluir:

- Tarjeta de emergencia en el chat.
- Botón para llamar a servicios de emergencia.
- Botón para llamar a contacto de emergencia.
- Configuración de contactos de emergencia.
- Configuración de país o número de emergencia.
- Confirmación explícita antes de llamar.
- Uso del marcador telefónico del sistema.
- Registro local del evento.

### 10.3. No incluir inicialmente

- Llamadas automáticas sin confirmación.
- SMS automáticos.
- Ubicación en tiempo real.
- Integración con servicios de emergencia públicos.
- Botón de pánico silencioso.
- Integración con smartwatch.
- MCP completo de telefonía.

### 10.4. Detección de emergencia

La app debe detectar posibles frases de riesgo:

- Me duele mucho el pecho.
- No puedo respirar.
- Estoy sangrando mucho.
- Me quiero hacer daño.
- Estoy perdiendo el conocimiento.
- Tengo una reacción alérgica fuerte.
- Necesito ayuda urgente.

La app no debe diagnosticar. Debe mostrar una tarjeta de emergencia.

### 10.5. EmergencyCard

La tarjeta debe contener:

```text
Título: Posible emergencia médica.
Mensaje: Si tus síntomas son graves, busca atención inmediata.
Botones:
- Llamar emergencias.
- Llamar contacto.
- Descartar.
```

### 10.6. Flujo de llamada

```text
Usuario presiona llamar emergencias
        ↓
App verifica número de emergencia configurado
        ↓
App pide confirmación si es necesario
        ↓
App abre el marcador telefónico del sistema
        ↓
Usuario confirma la llamada desde el teléfono
        ↓
App registra evento local
```

### 10.7. Configuración de emergencia

La app debe permitir guardar:

- País.
- Número de emergencia local.
- Contacto de emergencia 1.
- Contacto de emergencia 2.
- Nombre del contacto.
- Relación.
- Teléfono.
- Preferencia de confirmación.

### 10.8. Reglas de seguridad

- Nunca llamar automáticamente sin acción explícita.
- Nunca enviar SMS sin confirmación.
- Nunca compartir ubicación sin consentimiento.
- Mostrar siempre que la app no reemplaza servicios de emergencia.
- Permitir descartar la tarjeta.
- Registrar eventos para auditoría local.

## 11. Entidades principales

### 11.1. PatientProfile

Campos conceptuales:

- id.
- nombre.
- fecha de nacimiento.
- tipo de sangre.
- género.
- altura.
- peso.
- país.
- contacto de emergencia.
- consentimiento.
- fecha de creación.

### 11.2. MedicalDocument

Campos conceptuales:

- id.
- perfil_id.
- título.
- tipo.
- archivo_local.
- miniatura.
- fecha_documento.
- institución.
- médico.
- notas.
- texto_extraído.
- resumen_ia.
- confianza.
- confirmado_por_usuario.
- fecha_creación.

### 11.3. Medication

Campos conceptuales:

- id.
- perfil_id.
- nombre.
- principio_activo.
- dosis.
- unidad.
- vía.
- frecuencia.
- duración.
- instrucciones.
- fecha_inicio.
- fecha_fin.
- activo.
- documento_fuente.
- confianza.
- confirmado.
- fecha_creación.

### 11.4. Allergy

Campos conceptuales:

- id.
- perfil_id.
- nombre.
- severidad.
- reacción.
- fuente_texto.
- documento_fuente.
- confianza.
- confirmado.
- fecha_creación.

### 11.5. MedicalCondition

Campos conceptuales:

- id.
- perfil_id.
- nombre.
- estado.
- fecha_diagnóstico.
- notas.
- documento_fuente.
- confianza.
- confirmado.
- fecha_creación.

### 11.6. LabResult

Campos conceptuales:

- id.
- perfil_id.
- documento_id.
- nombre_prueba.
- valor.
- unidad.
- rango_referencia.
- fecha_prueba.
- confianza.
- confirmado.
- fecha_creación.

### 11.7. MediaAttachment

Campos conceptuales:

- id.
- tipo.
- ruta_local.
- miniatura.
- tamaño.
- formato.
- duración_futura.
- estado.
- consentimiento_envío.
- análisis_asociado.
- fecha_creación.

### 11.8. AnalysisJob

Campos conceptuales:

- id.
- texto_usuario.
- adjuntos.
- estado.
- proveedor_usado.
- consentimiento.
- resultado.
- confianza.
- advertencias.
- fecha_creación.

Estados:

- DRAFT.
- WAITING_CONSENT.
- PROCESSING.
- NEEDS_REVIEW.
- COMPLETED.
- FAILED.
- SAVED.
- DISCARDED.

### 11.9. EmergencyContact

Campos conceptuales:

- id.
- nombre.
- relación.
- teléfono.
- prioridad.
- activo.
- fecha_creación.

### 11.10. EmergencyEvent

Campos conceptuales:

- id.
- tipo.
- mensaje_detectado.
- acción_realizada.
- número_marcado.
- confirmado_por_usuario.
- fecha.

## 12. Arquitectura del asistente

```text
Usuario escribe mensaje
        ↓
Chat UI captura mensaje
        ↓
ConversationManager registra mensaje
        ↓
IntentRouter detecta intención
        ↓
Si necesita expediente:
PatientContextService busca datos locales
        ↓
Si necesita analizar archivo:
AnalysisService procesa adjunto
        ↓
Si hay riesgo:
SafetyLayer activa emergencia
        ↓
AIProvider genera respuesta
        ↓
UI muestra respuesta con tarjetas
        ↓
Usuario confirma/edita/descarta
        ↓
Datos se guardan localmente si corresponde
```

## 13. Intenciones del asistente

El asistente debe detectar estas intenciones:

- QUERY_MEDICATIONS.
- QUERY_ALLERGIES.
- QUERY_CONDITIONS.
- QUERY_LAB_RESULTS.
- QUERY_SUMMARY.
- ANALYZE_DOCUMENT.
- SAVE_NOTE.
- CREATE_REMINDER.
- CHECK_CONTRAINDICATION.
- EMERGENCY_DETECTION.
- GENERAL_HEALTH_QUESTION.

## 14. Capa de seguridad médica

### 14.1. Permitido

- Mostrar datos guardados.
- Resumir expediente.
- Extraer texto de documentos.
- Organizar medicamentos.
- Guardar notas.
- Mostrar advertencias informativas.
- Preparar preguntas para médicos.

### 14.2. No permitido

- Diagnosticar.
- Recetar.
- Cambiar dosis.
- Suspender tratamientos.
- Afirmar seguridad de medicamentos.
- Interpretar imágenes médicas como diagnóstico.
- Recomendar tratamientos experimentales.
- Llamar automáticamente sin confirmación.

### 14.3. Respuestas seguras

La IA debe usar frases como:

- Según tu expediente...
- Tienes registrado...
- Este documento menciona...
- No puedo confirmar...
- Consulta con tu médico...
- ¿Quieres guardarlo?
- Esta información es informativa.

### 14.4. Respuestas prohibidas

- Tienes esta enfermedad.
- Debes tomar esto.
- No tienes nada grave.
- Este medicamento es seguro.
- Suspende tu tratamiento.
- Esta radiografía muestra...

## 15. Arquitectura de IA

La app debe soportar múltiples proveedores.

### 15.1. Proveedores posibles

- MockAIProvider.
- LocalOCRProvider.
- LocalLLMProvider.
- OpenAIProvider.
- AnthropicProvider.
- GeminiProvider.
- AzureDocumentProvider.
- GoogleDocumentAIProvider.
- FutureVideoProvider.

### 15.2. AI Gateway

Responsabilidades:

- Recibir solicitudes de análisis.
- Validar consentimiento.
- Validar archivos.
- Preprocesar archivos.
- Extraer texto.
- Enviar a proveedor IA.
- Normalizar respuesta.
- Devolver entidades estructuradas.
- Registrar auditoría.

### 15.3. Respuesta estructurada deseada

La IA debe devolver algo conceptualmente así:

```text
AnalysisResult
├── document_type
├── confidence
├── raw_text
├── extracted_data
│   ├── patient
│   ├── doctor
│   ├── medications
│   ├── allergies
│   ├── conditions
│   └── lab_results
├── institution
├── date
└── warnings
```

## 16. Arquitectura de Skills / MCP

La app debe prepararse para skills futuras.

### 16.1. Skills actuales conceptuales

- document.analyze
- medication.save
- allergy.save
- condition.save
- lab_result.save
- note.save
- reminder.create_future
- summary.generate
- emergency.show_card

### 16.2. Skills futuras

- telephony.open_dialer
- telephony.call_contact
- telephony.call_emergency
- sms.send_message
- location.share_once
- location.share_live
- video.analyze_future
- voice.transcribe_future

### 16.3. MCP futuro de telefonía

```text
mcp://telephony
├── call.open_dialer
├── call.start_call
├── sms.send_message
├── location.share_once
└── contacts.get_emergency_contacts
```

Requisitos:

- Consentimiento explícito.
- Confirmación humana.
- Auditoría.
- Límites de uso.
- Integración segura con permisos del sistema operativo.

## 17. Arquitectura local-first

### 17.1. Almacenamiento local

Debe guardar:

- Base de datos estructurada.
- Archivos adjuntos.
- Miniaturas.
- Historial de chat local.
- Configuración de privacidad.
- Contactos de emergencia.
- Eventos de emergencia.

### 17.2. Estructura conceptual

```text
/app_storage
  /database
    medvault.db
  /files
    /documents
    /images
    /thumbnails
    /videos_future
    /audio_future
  /cache
    /analysis
    /previews
```

### 17.3. Privacidad

- Datos locales primero.
- Sin envío externo sin consentimiento.
- Consentimiento granular.
- Posibilidad de borrar todo.
- Historial de análisis visible.
- Configuración clara.

## 18. Arquitectura UI escalable

### 18.1. Móvil

```text
Bottom Navigation
├── Inicio
├── Asistente
└── Expediente
```

### 18.2. Desktop futuro

```text
Sidebar
├── Inicio
├── Asistente
├── Expediente
├── Medicamentos
├── Alergias
├── Laboratorios
├── Configuración
```

### 18.3. Componentes reutilizables

- AppShell.
- NavigationBar.
- ChatScreen.
- MessageList.
- ComposerBox.
- AttachmentSheet.
- QuickActionsBar.
- MedicationCard.
- AllergyCard.
- ConditionCard.
- LabResultCard.
- DocumentAnalysisCard.
- WarningCard.
- EmergencyCard.
- ConfirmationCard.
- SettingsScreen.

## 19. Estados principales

### 19.1. Estados de adjunto

- SELECTED.
- VALIDATING.
- STORED_LOCALLY.
- READY_FOR_ANALYSIS.
- ANALYZING.
- ANALYZED.
- ERROR.
- DISCARDED.

### 19.2. Estados de análisis

- DRAFT.
- WAITING_CONSENT.
- PROCESSING_LOCAL.
- PROCESSING_CLOUD.
- NEEDS_REVIEW.
- COMPLETED.
- FAILED.
- SAVED.
- DISCARDED.

### 19.3. Estados de confirmación

- PENDING.
- CONFIRMED.
- EDITED.
- REJECTED.

## 20. Roadmap

### Fase 1: MVP local

- Chat básico.
- Textbox principal.
- Adjuntos de imágenes.
- Adjuntos PDF.
- Expediente local.
- Revisión manual.
- Guardado local.
- Módulo básico de emergencias.

### Fase 2: IA real

- OCR.
- LLM para extracción.
- Proveedores intercambiables.
- Consentimiento.
- Confianza.
- Advertencias.

### Fase 3: Expediente completo

- Medicamentos.
- Alergias.
- Condiciones.
- Laboratorios.
- Búsqueda.
- Dashboard.
- Resumen médico.

### Fase 4: Video corto

- Adjuntar video.
- Miniaturas.
- Metadata.
- Transcripción opcional.
- Guardado local.
- Análisis limitado.

### Fase 5: Premium cloud

- Cuenta.
- Respaldo.
- Sincronización.
- Compartir con médicos.
- Archivo histórico.
- IA avanzada.
- Investigación médica.

### Fase 6: Emergency avanzado

- MCP de telefonía.
- SMS.
- Ubicación.
- Contactos múltiples.
- Botón SOS.
- Integración con wearables.

## 21. Requisitos para Codex

Codex debe comenzar generando la arquitectura del proyecto, no implementaciones complejas de inmediato.

### 21.1. Primera tarea

Crear la estructura del proyecto y los documentos base:

```text
medvault/
├── README.md
├── docs/
│   ├── architecture.md
│   ├── product_spec.md
│   ├── ui_spec.md
│   ├── data_model.md
│   ├── ai_spec.md
│   ├── emergency_spec.md
│   └── roadmap.md
├── app/
└── backend/
```

### 21.2. Segunda tarea

Diseñar la arquitectura del chat:

```text
AssistantChatScreen
├── ChatHeader
├── MessageList
├── QuickActionsBar
└── ComposerBox
```

### 21.3. Tercera tarea

Diseñar el módulo de adjuntos:

```text
AttachmentSheet
├── Cámara
├── Galería
├── PDF
├── Nota
└── Video futuro
```

### 21.4. Cuarta tarea

Diseñar el módulo de emergencia:

```text
EmergencyModule
├── EmergencyDetectionService
├── EmergencyCardUI
├── EmergencyContactStore
├── EmergencyCallLauncher
├── EmergencyConsentService
└── EmergencyAuditLog
```

## 22. Prompt inicial recomendado para Codex

Usa este prompt para comenzar:

```text
Actúa como arquitecto de software y diseñador de producto.

Crea la arquitectura inicial de un proyecto llamado MedVault.

MedVault es una app médica personal local-first con un asistente conversacional tipo chat, similar a Qwen, ChatGPT o Claude, pero especializado únicamente en salud personal del usuario.

Objetivo del MVP:
- Chat médico personal.
- Textbox principal para escribir consultas.
- Adjuntar imágenes y PDF.
- Preparación para adjuntar videos cortos en futuro.
- Análisis de documentos médicos con IA.
- Revisión manual antes de guardar.
- Expediente médico local.
- Medicamentos.
- Alergias.
- Condiciones.
- Laboratorios.
- Módulo básico de emergencias.
- Tarjeta de emergencia con botón para llamar.
- Arquitectura preparada para skills y MCP futuros.

No escribas código todavía.

Genera:
1. Estructura de carpetas del proyecto.
2. Arquitectura por capas.
3. Módulos principales.
4. Componentes UI.
5. Entidades de datos.
6. Flujo del chat.
7. Flujo de análisis de documentos.
8. Flujo de emergencias.
9. Estados principales.
10. Roadmap por fases.
11. Documento de especificación para implementación futura.

Importante:
- La IA no debe diagnosticar ni recetar.
- La IA solo organiza, extrae, resume y muestra información.
- El usuario siempre confirma antes de guardar.
- Las llamadas de emergencia deben requerir acción explícita del usuario.
- La app debe ser local-first.
- La nube solo debe usarse con consentimiento.
```

## 23. Prompt secundario para Codex cuando se quiera iniciar implementación

```text
Ahora genera la arquitectura técnica detallada para el MVP de MedVault.

No implementes todavía funciones complejas de IA externa.

Prioriza:
- App móvil con chat.
- Composer con textbox y adjuntos.
- Tarjetas de respuesta.
- Revisión de análisis.
- Almacenamiento local.
- Módulo básico de emergencias.

Define:
- Capas de arquitectura.
- Responsabilidades de cada módulo.
- Interfaces conceptuales.
- Modelos de datos.
- Estados de UI.
- Eventos principales.
- Políticas de privacidad.
- Políticas de seguridad médica.
- Preparación para skills/MCP futuras.

Mantén el diseño simple, modular y escalable.
```

## 24. Criterios de aceptación del MVP

El MVP estará completo cuando:

1. El usuario pueda abrir un chat con IA.
2. El usuario pueda escribir consultas sobre su salud.
3. El usuario pueda adjuntar imágenes.
4. El usuario pueda adjuntar PDF.
5. La app pueda mostrar tarjetas de medicamentos.
6. La app pueda mostrar tarjetas de alergias.
7. La app pueda mostrar tarjetas de condiciones.
8. La app pueda mostrar tarjetas de laboratorios.
9. La app pueda mostrar una tarjeta de análisis de documento.
10. El usuario pueda revisar y confirmar datos.
11. Los datos confirmados se guarden localmente.
12. La app detecte posibles frases de emergencia.
13. La app muestre una tarjeta de emergencia.
14. La app permita llamar a emergencias usando el sistema del teléfono.
15. La app permita llamar a un contacto de emergencia.
16. La app no realice llamadas automáticas sin confirmación.
17. La app muestre indicadores de privacidad.
18. La app permita borrar datos locales.
19. La arquitectura permita agregar video corto después.
20. La arquitectura permita agregar IA local, IA cloud, skills y MCP después.
```

---

# Cómo usarlo con Codex

Guarda ese documento como:

```text
MEDVAULT_CODEX_SPEC.md
```

Luego puedes decirle a Codex:

```text
Lee el documento MEDVAULT_CODEX_SPEC.md y comienza generando la arquitectura inicial del proyecto sin escribir código todavía.
```

Cuando quieras pasar a implementación, le dices:

```text
Ahora genera la estructura técnica inicial y los archivos base del MVP, manteniendo la arquitectura local-first y sin implementar funciones médicas peligrosas.
```

---

# Recomendación final

Sí integra emergencias ahora, pero así:

```text
Ahora:
- Tarjeta de emergencia.
- Botón de llamada.
- Contactos de emergencia.
- Confirmación explícita.
- Registro local.

Después:
- MCP de telefonía.
- SMS.
- Ubicación.
- SOS automático.
- Wearables.
- Escalado a múltiples contactos.
```

Es la forma más segura para empezar sin riesgos legales, médicos o de permisos.