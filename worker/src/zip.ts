import { unzipSync } from 'fflate';

export interface ExtractedEntry {
  path: string;
  data: Uint8Array;
  kind: 'image' | 'video' | 'document' | 'diagram' | 'meta' | 'markdown';
}

const MAX_UNCOMPRESSED_BYTES = 35 * 1024 * 1024;
const ALLOWED_EXT: Record<string, ExtractedEntry['kind']> = {
  '.jpg': 'image',
  '.jpeg': 'image',
  '.png': 'image',
  '.webp': 'image',
  '.svg': 'diagram',
  '.mp4': 'video',
  '.webm': 'video',
  '.pdf': 'document',
  '.md': 'markdown',
  '.txt': 'markdown',
  '.json': 'meta',
};

export function extractSafeZip(buffer: ArrayBuffer): ExtractedEntry[] {
  const files = unzipSync(new Uint8Array(buffer));
  const out: ExtractedEntry[] = [];
  let total = 0;

  for (const [rawPath, data] of Object.entries(files)) {
    const normalized = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!normalized || normalized.endsWith('/')) continue;
    if (normalized.includes('..') || normalized.startsWith('__MACOSX/')) {
      throw new Error(`Unsafe archive path rejected: ${rawPath}`);
    }
    total += data.byteLength;
    if (total > MAX_UNCOMPRESSED_BYTES) {
      throw new Error('ZIP uncompressed size exceeds 35MB limit');
    }
    const lower = normalized.toLowerCase();
    const dot = lower.lastIndexOf('.');
    const ext = dot >= 0 ? lower.slice(dot) : '';
    const kind = ALLOWED_EXT[ext];
    if (!kind) continue;

    if (ext === '.svg') {
      const text = new TextDecoder().decode(data);
      if (/<script|onload=|onerror=|javascript:/i.test(text)) {
        throw new Error(`Unsafe SVG detected in ${normalized}`);
      }
    }
    out.push({ path: normalized, data, kind });
  }
  return out;
}
