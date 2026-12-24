import { shortAnswerFormat } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';

export const shortAnswerTemplate = registerTemplate(shortAnswerFormat, {
  pose: 'think',
  loadView: async () => (await import('./ShortAnswerView')).ShortAnswerView,
});
