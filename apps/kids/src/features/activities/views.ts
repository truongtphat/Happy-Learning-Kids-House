import type { ActivityView } from '../lesson-player/template';
import { getTemplate } from './registry';

/** The app was updated meanwhile and the files of the running one are gone. */
export class ViewNotLoadedError extends Error {}

export type Questions = readonly { type: string }[];

const loadedViews = new Map<string, { View: ActivityView }>();

export function getLoadedView(type: string): { View: ActivityView } | undefined {
  return loadedViews.get(type);
}

function missingTypes(questions: Questions): string[] {
  const types = new Set(questions.map((question) => question.type));
  return [...types].filter((type) => getTemplate(type) && !loadedViews.has(type));
}

export function hasViews(questions: Questions): boolean {
  return missingTypes(questions).length === 0;
}

export async function loadViews(questions: Questions): Promise<void> {
  try {
    await Promise.all(
      missingTypes(questions).map(async (type) => {
        loadedViews.set(type, { View: await getTemplate(type)!.loadView() });
      }),
    );
  } catch (cause) {
    throw new ViewNotLoadedError('a question view could not be loaded', { cause });
  }
}
