import { allTexts } from '@dreamylearn/language';
import {
  type Catalog,
  islandPaths,
  type LessonRef,
  type Level,
  liveIslandIds,
} from '@dreamylearn/lesson-schema';

export type LessonGroup = {
  level: Level;
  /** Key of the subject's name in the locale files. */
  subjectKey: string;
  lessons: LessonRef[];
};

/** Every lesson an adult can choose, by subject and level. */
export function lessonGroups(catalog: Catalog): LessonGroup[] {
  const live = new Set(liveIslandIds(catalog));
  return catalog.islands
    .filter((island) => live.has(island.id))
    .flatMap(islandPaths)
    .flatMap((path) =>
      path.levels.map((level) => ({
        level,
        subjectKey:
          path.id === 'language'
            ? `island.path.${path.contentLanguage ?? 'en'}`
            : `islands.${path.id}`,
        lessons: level.lessons,
      })),
    );
}

export function subjectKeys(groups: LessonGroup[]): string[] {
  return [...new Set(groups.map(({ subjectKey }) => subjectKey))];
}

/** Matches the title in every language, also without marks: "dem" finds "Đếm". */
export function findLessons(
  groups: LessonGroup[],
  query: string,
  subjectKey?: string,
): LessonGroup[] {
  const wanted = plain(query.trim());
  return groups
    .filter((group) => !subjectKey || group.subjectKey === subjectKey)
    .map((group) => ({
      ...group,
      lessons: group.lessons.filter(({ title }) =>
        allTexts(title).some((text) => plain(text).includes(wanted)),
      ),
    }))
    .filter(({ lessons }) => lessons.length > 0);
}

function plain(text: string): string {
  // "đ" is a letter of its own, so taking off the marks does not change it.
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
}
