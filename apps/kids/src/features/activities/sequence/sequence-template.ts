import { sequenceFormat } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';

export const sequenceTemplate = registerTemplate(sequenceFormat, {
  pose: 'arrange',
  loadView: async () => (await import('./SequenceView')).SequenceView,
});
