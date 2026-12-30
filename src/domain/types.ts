// Domain entities for BayMai. Code in English, UI strings in Spanish.
// Every record carries where it came from and whether a human confirmed it.

export type Source = 'user' | 'ai' | 'demo';

export type BaseRecord = {
  id: string;
  source: Source;
  confirmed: boolean;
  documentId: string | null;
  createdAt: string;
};

export type Medication = BaseRecord & {
  name: string;
  dose: string | null;
  frequency: string | null;
  duration: string | null;
  route: string | null;
  active: boolean;
};

export type Allergy = BaseRecord & {
  substance: string;
  reaction: string | null;
  severity: string | null;
};

export type MedicalCondition = BaseRecord & {
  name: string;
  status: string | null;
  diagnosedAt: string | null;
};

export type LabResult = BaseRecord & {
  test: string;
  value: string | null;
  unit: string | null;
  referenceRange: string | null;
  takenAt: string | null;
};

export type Note = {
  id: string;
  content: string;
  createdAt: string;
};

export type DocumentKind = 'image' | 'pdf' | 'other';

export type MedicalDocument = {
  id: string;
  name: string;
  mimeType: string;
  uri: string;
  size: number | null;
  kind: DocumentKind;
  createdAt: string;
};

export type AnalysisStatus =
  | 'DRAFT'
  | 'WAITING_CONSENT'
  | 'PROCESSING_LOCAL'
  | 'PROCESSING_CLOUD'
  | 'NEEDS_REVIEW'
  | 'COMPLETED'
  | 'FAILED'
  | 'SAVED'
  | 'DISCARDED';

export type AnalysisJob = {
  id: string;
  documentId: string;
  status: AnalysisStatus;
  providerUsed: string | null;
  result: AnalysisResult | null;
  error: string | null;
  durationMs: number | null;
  createdAt: string;
  updatedAt: string;
};

export type DocumentType =
  | 'PRESCRIPTION'
  | 'LAB_RESULT'
  | 'MEDICAL_REPORT'
  | 'DISCHARGE_SUMMARY'
  | 'VACCINATION'
  | 'OTHER'
  | 'UNREADABLE';

export type ExtractedMedication = {
  name: string;
  dose: string | null;
  frequency: string | null;
  duration: string | null;
  route: string | null;
  confidence: number;
};
export type ExtractedAllergy = { substance: string; reaction: string | null; confidence: number };
export type ExtractedCondition = { name: string; status: string | null; confidence: number };
export type ExtractedLabResult = {
  test: string;
  value: string | null;
  unit: string | null;
  reference_range: string | null;
  confidence: number;
};

/** Structured output of a document analysis (spec §15.3). Nothing here is saved until reviewed. */
export type AnalysisResult = {
  document_type: DocumentType;
  confidence: number;
  raw_text: string;
  patient: string | null;
  doctor: string | null;
  institution: string | null;
  date: string | null;
  medications: ExtractedMedication[];
  allergies: ExtractedAllergy[];
  conditions: ExtractedCondition[];
  lab_results: ExtractedLabResult[];
  warnings: string[];
};

export type Intent =
  | 'QUERY_MEDICATIONS'
  | 'QUERY_ALLERGIES'
  | 'QUERY_CONDITIONS'
  | 'QUERY_LAB_RESULTS'
  | 'QUERY_SUMMARY'
  | 'ANALYZE_DOCUMENT'
  | 'SAVE_NOTE'
  | 'CHECK_CONTRAINDICATION'
  | 'EMERGENCY_DETECTION'
  | 'GENERAL_HEALTH_QUESTION';

export type ChatRole = 'user' | 'assistant' | 'system';

/** Inline cards the assistant can attach to a message. */
export type ChatCard =
  | { type: 'emergency'; reason: string }
  | { type: 'medications'; items: Medication[] }
  | { type: 'allergies'; items: Allergy[] }
  | { type: 'conditions'; items: MedicalCondition[] }
  | { type: 'lab_results'; items: LabResult[] }
  | { type: 'analysis'; jobId: string; documentName: string; status: AnalysisStatus }
  | { type: 'note_saved'; noteId: string }
  | { type: 'warnings'; items: WarningItem[] };

/** A documented interaction, allergy cross-reaction or precaution shown as a card. */
export type WarningItem = {
  id: string;
  kind: 'interaction' | 'allergy' | 'precaution';
  severity: 'alta' | 'media' | 'baja';
  drugs: string[];
  risk: string;
  advice: string;
  source: string;
};

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  intent: Intent | null;
  card: ChatCard | null;
  createdAt: string;
};

export type EmergencyContact = { id: string; name: string; relationship: string; phone: string; createdAt: string };
export type EmergencyEvent = { id: string; action: 'dialer' | 'contact'; number: string | null; createdAt: string };

export type ProviderId = 'mock' | 'local';

export type SettingsKey =
  | 'emergency_number'
  | 'provider'
  | 'active_model'
  | 'demo_loaded'
  | 'async_storage_migrated'
  | 'db_encrypted'
  | 'notice_accepted'
  | 'language';
