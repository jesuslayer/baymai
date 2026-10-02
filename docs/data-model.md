# MedVault · Modelo de datos

Entidades previstas: `PatientProfile`, `MedicalDocument`, `Medication`, `Allergy`, `MedicalCondition`, `LabResult`, `MediaAttachment`, `AnalysisJob`, `EmergencyContact` y `EmergencyEvent`.

La persistencia definitiva usará SQLite para datos estructurados y almacenamiento local de archivos para adjuntos. Los campos extraídos por IA siempre tendrán estado de confirmación del usuario.
