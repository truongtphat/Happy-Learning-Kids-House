export type Pictures = Readonly<Record<string, Blob>>;

/** Files by name; everything that is not a file is left out, so an address is never opened. */
export function readPictures(value: unknown): Pictures {
  if (typeof value !== 'object' || value === null) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, Blob] => entry[1] instanceof Blob),
  );
}
