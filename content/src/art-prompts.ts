export type ArtPrompts = { style: string; subjects: Record<string, string> };

const SUBJECT_PLACEHOLDER = '{subject}';

export function buildPrompt(prompts: ArtPrompts, slug: string): string {
  const subject = prompts.subjects[slug];
  if (!subject) throw new Error(`No prompt subject for "${slug}"`);
  return prompts.style.replace(SUBJECT_PLACEHOLDER, subject);
}

export function selectSlugs(prompts: ArtPrompts, requested: string[]): string[] {
  const known = Object.keys(prompts.subjects);
  if (requested.length === 0) return known;
  const unknown = requested.filter((slug) => !known.includes(slug));
  if (unknown.length > 0) throw new Error(`Unknown slug(s): ${unknown.join(', ')}`);
  return requested;
}
