import { Platform } from 'react-native';

export type RasterizedPage = { uri: string; width: number; height: number };

type ThumbnailModule = {
  generate: (filePath: string, page: number, options?: { quality?: number; maxWidth?: number; maxHeight?: number }) => Promise<RasterizedPage>;
  generateAllPages: (filePath: string, options?: { quality?: number; maxWidth?: number; maxHeight?: number }) => Promise<RasterizedPage[]>;
};

let cached: ThumbnailModule | null | undefined;

/** Loads react-native-pdf-thumbnail lazily; it is a native module, absent in Expo Go and on web. */
function loadModule(): ThumbnailModule | null {
  if (cached !== undefined) return cached;
  if (Platform.OS === 'web') return (cached = null);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-pdf-thumbnail');
    const impl = mod?.default ?? mod;
    cached = impl && typeof impl.generate === 'function' ? (impl as ThumbnailModule) : null;
  } catch {
    cached = null;
  }
  return cached;
}

export function isPdfRasterizationSupported(): boolean {
  return loadModule() !== null;
}

const MAX_PAGES = 3;

/** Renders the first pages of a PDF to JPEG files. Returns an empty list when unsupported. */
export async function rasterizePdf(uri: string): Promise<RasterizedPage[]> {
  const mod = loadModule();
  if (!mod) return [];
  const path = uri.replace(/^file:\/\//, '');
  const pages: RasterizedPage[] = [];
  for (let i = 0; i < MAX_PAGES; i++) {
    try {
      pages.push(await mod.generate(path, i, { quality: 85, maxWidth: 1400 }));
    } catch {
      break; // past the last page
    }
  }
  return pages;
}
