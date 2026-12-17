/** Stable file-name slug for a picture label: "Yo-yo" -> "yoyo", "ice cream" -> "ice-cream". */
export function artSlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}
