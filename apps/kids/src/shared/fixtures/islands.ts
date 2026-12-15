export type IslandId = 'language' | 'math' | 'science' | 'logic' | 'stories';
export type FixtureLevel = { id: string; titleKey: string; lessonId: string; stars: number };
export type FixtureIsland = {
  id: IslandId;
  nameKey: string;
  playable: boolean;
  levels: FixtureLevel[];
};

export const FIXTURE_ISLANDS: FixtureIsland[] = [
  {
    id: 'language',
    nameKey: 'islands.language',
    playable: true,
    levels: [
      { id: 'lang-1', titleKey: 'levels.letters', lessonId: 'lang-alpha-01', stars: 2 },
      { id: 'lang-2', titleKey: 'levels.sounds', lessonId: 'lang-alpha-01', stars: 0 },
      { id: 'lang-3', titleKey: 'levels.words', lessonId: 'lang-alpha-01', stars: 0 },
    ],
  },
  {
    id: 'math',
    nameKey: 'islands.math',
    playable: true,
    levels: [
      { id: 'math-1', titleKey: 'levels.counting', lessonId: 'lang-alpha-01', stars: 0 },
      { id: 'math-2', titleKey: 'levels.adding', lessonId: 'lang-alpha-01', stars: 0 },
    ],
  },
  { id: 'science', nameKey: 'islands.science', playable: false, levels: [] },
  { id: 'logic', nameKey: 'islands.logic', playable: false, levels: [] },
  { id: 'stories', nameKey: 'islands.stories', playable: false, levels: [] },
];

export function findIsland(id: string | undefined): FixtureIsland | undefined {
  return FIXTURE_ISLANDS.find((island) => island.id === id);
}

/** Prototype lesson: "Which one is the letter A?" */
export const FIXTURE_LESSON = {
  promptKey: 'lesson.prompt',
  choices: ['A', 'B', 'C', 'D'],
  correctChoice: 'A',
} as const;
