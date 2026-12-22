export type ArtPrompts = {
  style: string;
  reference?: string;
  subjects: Record<string, string>;
};

export type PromptLogEntry = {
  date: string;
  slug: string;
  tool: string;
  prompt: string;
  reference: string | null;
  file: string;
};

const SUBJECT_PLACEHOLDER = '{subject}';

export function buildPrompt(prompts: ArtPrompts, slug: string): string {
  const subject = prompts.subjects[slug];
  if (!subject) throw new Error(`No prompt subject for "${slug}"`);
  return prompts.style.replace(SUBJECT_PLACEHOLDER, subject);
}

const STYLE_REFERENCE_NOTE =
  'Use the attached picture only as a style reference for the watercolor technique, outline and colors. Do not include its subject.';

export function buildImageRequest(prompt: string, hasReference: boolean): string {
  const request = `Generate an image: ${prompt}`;
  return hasReference ? `${request} ${STYLE_REFERENCE_NOTE}` : request;
}

export function selectSlugs(prompts: ArtPrompts, requested: string[]): string[] {
  const known = Object.keys(prompts.subjects);
  if (requested.length === 0) return known;
  const unknown = requested.filter((slug) => !known.includes(slug));
  if (unknown.length > 0) throw new Error(`Unknown slug(s): ${unknown.join(', ')}`);
  return requested;
}

export function formatLogLine(entry: PromptLogEntry): string {
  return `${JSON.stringify(entry)}\n`;
}
