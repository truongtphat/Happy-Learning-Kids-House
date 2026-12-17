import type {
  Activity,
  ActivityType,
  Choice,
  LocalizedText,
  SequenceItem,
} from '@dreamylearn/lesson-schema';

export const ACTIVITY_TYPES: ActivityType[] = [
  'listen-and-pick',
  'tap-choice',
  'drag-match',
  'count-objects',
  'sequence',
];

export const DEFAULT_ACTIVITY_TYPE: ActivityType = 'listen-and-pick';

// Placeholder text is EN only: the author replaces it, and validation reports the missing VI as a badge, not an error.
function placeholder(): LocalizedText {
  return { en: '…' };
}

function feedback() {
  return { correct: placeholder(), retry: placeholder() };
}

function choices(): Choice[] {
  return [
    { id: 'c1', label: placeholder(), correct: true },
    { id: 'c2', label: placeholder(), correct: false },
  ];
}

export function createActivity(type: ActivityType, id: string): Activity {
  switch (type) {
    case 'listen-and-pick':
      return {
        id,
        type,
        prompt: placeholder(),
        feedback: feedback(),
        targetAudio: {},
        targetCaption: placeholder(),
        choices: choices(),
      };
    case 'tap-choice':
      return { id, type, prompt: placeholder(), feedback: feedback(), choices: choices() };
    case 'drag-match':
      return {
        id,
        type,
        prompt: placeholder(),
        feedback: feedback(),
        pairs: [
          { id: 'p1', item: { label: placeholder() }, target: { label: placeholder() } },
          { id: 'p2', item: { label: placeholder() }, target: { label: placeholder() } },
        ],
      };
    case 'count-objects':
      return {
        id,
        type,
        prompt: placeholder(),
        feedback: feedback(),
        object: { label: placeholder() },
        count: 1,
        choices: [1, 2],
      };
    case 'sequence': {
      const items: SequenceItem[] = [
        { id: 'i1', label: placeholder() },
        { id: 'i2', label: placeholder() },
        { id: 'i3', label: placeholder() },
      ];
      return { id, type, prompt: placeholder(), feedback: feedback(), items };
    }
  }
}
