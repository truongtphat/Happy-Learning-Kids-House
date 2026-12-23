// Client-side pre-checks only; the server sniffs the file bytes and enforces the same limits.
export type MediaKind = 'image' | 'audio';

export type UploadProblem = 'missing_file' | 'unsupported_media' | 'file_too_large';

export interface UploadCandidate {
  size: number;
  type: string;
}

const MB = 1024 * 1024;

export const MEDIA_SIZE_LIMIT_BYTES: Record<MediaKind, number> = {
  image: 2 * MB,
  audio: 3 * MB,
};

const ACCEPTED_TYPES: Record<MediaKind, readonly string[]> = {
  image: ['image/png', 'image/jpeg', 'image/webp'],
  audio: ['audio/ogg', 'audio/mpeg', 'audio/mp4'],
};

export const MEDIA_ACCEPT = [...ACCEPTED_TYPES.image, ...ACCEPTED_TYPES.audio].join(',');

export function kindOfFile(file: Pick<UploadCandidate, 'type'>): MediaKind | undefined {
  if (ACCEPTED_TYPES.image.includes(file.type)) return 'image';
  if (ACCEPTED_TYPES.audio.includes(file.type)) return 'audio';
  return undefined;
}

export function checkUploadFile(file: UploadCandidate, kind: MediaKind): UploadProblem | undefined {
  if (file.size === 0) return 'missing_file';
  if (!ACCEPTED_TYPES[kind].includes(file.type)) return 'unsupported_media';
  if (file.size > MEDIA_SIZE_LIMIT_BYTES[kind]) return 'file_too_large';
  return undefined;
}

// Localised with Intl so the unit follows the UI language.
export function formatFileSize(bytes: number, language: string): string {
  const useMegabytes = bytes >= MB;
  return new Intl.NumberFormat(language, {
    style: 'unit',
    unit: useMegabytes ? 'megabyte' : 'kilobyte',
    maximumFractionDigits: useMegabytes ? 1 : 0,
  }).format(useMegabytes ? bytes / MB : Math.round(bytes / 1024));
}
