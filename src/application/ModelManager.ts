import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import type { DownloadTask } from 'expo-file-system';
import { settingsRepo } from '@/src/infrastructure/db/repositories';
import { t } from '@/src/i18n';

export type ModelFile = { name: string; url: string; sizeBytes: number; role: 'weights' | 'mmproj' };

export type ModelSpec = {
  id: string;
  label: string;
  description: string;
  files: ModelFile[];
  minRamGb: number;
  vision: boolean;
  /** Prompt format hints for the provider. */
  family: 'gemma3' | 'gemma4';
};

/** Pinned to a commit, so the file cannot change under the user after it was tested. */
const REVISIONS = {
  'ggml-org/gemma-3-1b-it-GGUF': 'f9c28bcd85737ffc5aef028638d3341d49869c27',
  'unsloth/gemma-4-E2B-it-GGUF': '0314792d7f1f7e229411f620751375812bb9faf2',
  'ggml-org/gemma-4-E2B-it-GGUF': '2a8538c2e2d4687953a86c422c7c623cfd022880',
} as const;
const HF = (repo: keyof typeof REVISIONS, file: string) =>
  `https://huggingface.co/${repo}/resolve/${REVISIONS[repo]}/${file}`;

/** Models the app knows how to download. Sizes are exact and checked after downloading. */
export const MODEL_CATALOG: ModelSpec[] = [
  {
    id: 'gemma-3-1b-q4',
    label: 'Gemma 3 1B (ligero, solo texto)',
    description: 'Unos 0,8 GB. Responde sobre tu expediente. No lee fotos. Funciona en teléfonos con 3 GB de RAM.',
    files: [
      { name: 'gemma-3-1b-it-Q4_K_M.gguf', url: HF('ggml-org/gemma-3-1b-it-GGUF', 'gemma-3-1b-it-Q4_K_M.gguf'), sizeBytes: 806_058_240, role: 'weights' },
    ],
    minRamGb: 3,
    vision: false,
    family: 'gemma3',
  },
  {
    id: 'gemma-4-e2b-q3',
    label: 'Gemma 4 E2B compacto (lee fotos)',
    description: 'Unos 3,0 GB en total. Lee recetas y resultados en fotos con algo menos de precisión. Para teléfonos con 4 GB de RAM.',
    files: [
      { name: 'gemma-4-E2B-it-Q3_K_S.gguf', url: HF('unsloth/gemma-4-E2B-it-GGUF', 'gemma-4-E2B-it-Q3_K_S.gguf'), sizeBytes: 2_445_652_064, role: 'weights' },
      { name: 'mmproj-gemma-4-E2B-it-Q8_0.gguf', url: HF('ggml-org/gemma-4-E2B-it-GGUF', 'mmproj-gemma-4-E2B-it-Q8_0.gguf'), sizeBytes: 557_368_096, role: 'mmproj' },
    ],
    minRamGb: 4,
    vision: true,
    family: 'gemma4',
  },
  {
    id: 'gemma-4-e2b-q4',
    label: 'Gemma 4 E2B (completo, lee fotos)',
    description: 'Unos 3,7 GB en total. Lee recetas y resultados en fotos. Necesita un teléfono con 6 GB de RAM o más.',
    files: [
      { name: 'gemma-4-E2B-it-Q4_K_M.gguf', url: HF('unsloth/gemma-4-E2B-it-GGUF', 'gemma-4-E2B-it-Q4_K_M.gguf'), sizeBytes: 3_106_738_272, role: 'weights' },
      { name: 'mmproj-gemma-4-E2B-it-Q8_0.gguf', url: HF('ggml-org/gemma-4-E2B-it-GGUF', 'mmproj-gemma-4-E2B-it-Q8_0.gguf'), sizeBytes: 557_368_096, role: 'mmproj' },
    ],
    minRamGb: 6,
    vision: true,
    family: 'gemma4',
  },
];

export type ModelStatus = 'absent' | 'downloading' | 'paused' | 'ready' | 'error' | 'unsupported';

export type ModelState = {
  id: string;
  status: ModelStatus;
  /** 0..1 across all files of the model. */
  progress: number;
  bytesWritten: number;
  totalBytes: number;
  error: string | null;
};

type Listener = (state: ModelState) => void;

const listeners = new Map<string, Set<Listener>>();
const states = new Map<string, ModelState>();
const tasks = new Map<string, DownloadTask>();
/** Wakes a paused download so the same task continues where it stopped. */
const resumers = new Map<string, () => void>();
const cancelled = new Set<string>();

function emit(state: ModelState) {
  states.set(state.id, state);
  listeners.get(state.id)?.forEach(l => l(state));
}

export function subscribeModel(id: string, listener: Listener): () => void {
  if (!listeners.has(id)) listeners.set(id, new Set());
  listeners.get(id)!.add(listener);
  return () => listeners.get(id)?.delete(listener);
}

export function getSpec(id: string): ModelSpec | undefined {
  return MODEL_CATALOG.find(m => m.id === id);
}

export function modelDir(id: string): Directory {
  return new Directory(Paths.document, 'models', id);
}

export function modelFilePath(id: string, file: ModelFile): string {
  return new File(modelDir(id), file.name).uri;
}

const COMPLETE_MARKER = '.complete';

export function isModelReady(id: string): boolean {
  if (Platform.OS === 'web') return false;
  const spec = getSpec(id);
  if (!spec) return false;
  try {
    const dir = modelDir(id);
    if (!dir.exists) return false;
    if (!new File(dir, COMPLETE_MARKER).exists) return false;
    return spec.files.every(f => {
      const file = new File(dir, f.name);
      return file.exists && (file.size ?? 0) > 0;
    });
  } catch {
    return false;
  }
}

function totalSize(spec: ModelSpec): number {
  return spec.files.reduce((n, f) => n + f.sizeBytes, 0);
}

export function getModelState(id: string): ModelState {
  const existing = states.get(id);
  if (existing) return existing;
  const spec = getSpec(id);
  const total = spec ? totalSize(spec) : 0;
  const initial: ModelState = {
    id,
    status: Platform.OS === 'web' ? 'unsupported' : isModelReady(id) ? 'ready' : 'absent',
    progress: isModelReady(id) ? 1 : 0,
    bytesWritten: 0,
    totalBytes: total,
    error: null,
  };
  states.set(id, initial);
  return initial;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(1).replace('.', ',')} GB`;
  if (bytes >= 1_000_000) return `${Math.round(bytes / 1_000_000)} MB`;
  return `${Math.round(bytes / 1000)} KB`;
}

export function availableDiskBytes(): number | null {
  try {
    return Paths.availableDiskSpace;
  } catch {
    return null;
  }
}

/**
 * Downloads every file of the model, one after another, into the app's private folder.
 * Call only after the user accepted the consent dialog. Safe to call again to resume.
 */
export async function downloadModel(id: string): Promise<void> {
  const spec = getSpec(id);
  if (!spec) throw new Error(t('models.errors.unknownModel'));
  if (Platform.OS === 'web') throw new Error(t('models.errors.webDownload'));
  if (tasks.has(id)) return; // already running or paused
  const dir = modelDir(id);
  if (!dir.exists) dir.create({ intermediates: true });
  cancelled.delete(id);

  const total = totalSize(spec);
  let doneBytes = 0;
  emit({ ...getModelState(id), status: 'downloading', error: null, totalBytes: total, bytesWritten: 0, progress: 0 });

  try {
    for (const f of spec.files) {
      const target = new File(dir, f.name);
      if (target.exists && target.size === f.sizeBytes) {
        doneBytes += target.size ?? f.sizeBytes;
        emit({ ...getModelState(id), bytesWritten: doneBytes, progress: Math.min(1, doneBytes / total) });
        continue;
      }
      if (target.exists) target.delete();
      const task = File.createDownloadTask(f.url, target, {
        onProgress: ({ bytesWritten }) => {
          const written = doneBytes + bytesWritten;
          emit({ ...getModelState(id), status: 'downloading', bytesWritten: written, progress: Math.min(1, written / total) });
        },
      });
      tasks.set(id, task);
      let result = await task.downloadAsync();
      while (!result) {
        // Paused: wait for the user instead of starting the whole file again.
        await new Promise<void>(resolve => resumers.set(id, resolve));
        resumers.delete(id);
        if (cancelled.has(id)) return;
        emit({ ...getModelState(id), status: 'downloading' });
        result = await task.resumeAsync();
      }
      tasks.delete(id);
      if (cancelled.has(id)) return;
      if (result.size !== f.sizeBytes) {
        result.delete();
        throw new Error(t('models.errors.incomplete', { name: f.name }));
      }
      doneBytes += result.size ?? f.sizeBytes;
    }
    const marker = new File(dir, COMPLETE_MARKER);
    marker.create({ overwrite: true });
    emit({ ...getModelState(id), status: 'ready', progress: 1, bytesWritten: total });
  } catch (err: any) {
    if (cancelled.has(id)) return; // cancelDownload already cleaned up
    tasks.delete(id);
    emit({ ...getModelState(id), status: 'error', error: String(err?.message ?? err) });
  }
}

export async function pauseDownload(id: string): Promise<void> {
  const task = tasks.get(id);
  if (!task) return;
  await task.pauseAsync();
  emit({ ...getModelState(id), status: 'paused' });
}

export async function resumeDownload(id: string): Promise<void> {
  const resume = resumers.get(id);
  if (resume) resume();
  else await downloadModel(id);
}

export async function cancelDownload(id: string): Promise<void> {
  cancelled.add(id);
  const task = tasks.get(id);
  if (task) {
    try {
      task.cancel();
    } catch {
      // Already finished.
    }
    tasks.delete(id);
  }
  resumers.get(id)?.();
  deleteModel(id);
}

export function deleteModel(id: string): void {
  try {
    const dir = modelDir(id);
    if (dir.exists) dir.delete();
  } catch {
    // Best effort.
  }
  const spec = getSpec(id);
  emit({ id, status: 'absent', progress: 0, bytesWritten: 0, totalBytes: spec ? totalSize(spec) : 0, error: null });
  // A deleted model can no longer be the active one.
  void getActiveModelId().then(active => {
    if (active === id) return setActiveModelId(null);
  });
}

export async function getActiveModelId(): Promise<string | null> {
  return settingsRepo.get('active_model');
}

export async function setActiveModelId(id: string | null): Promise<void> {
  if (id) await settingsRepo.set('active_model', id);
  else await settingsRepo.remove('active_model');
}

/** The model the provider should load: the chosen one if ready, else any ready model, else null. */
export async function resolveModelToLoad(): Promise<ModelSpec | null> {
  const chosen = await getActiveModelId();
  if (chosen && isModelReady(chosen)) return getSpec(chosen) ?? null;
  const ready = MODEL_CATALOG.find(m => isModelReady(m.id));
  return ready ?? null;
}
