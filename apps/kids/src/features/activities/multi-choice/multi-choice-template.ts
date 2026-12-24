import { multiChoiceFormat } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';

export const multiChoiceTemplate = registerTemplate(multiChoiceFormat, {
  pose: 'look',
  loadView: async () => (await import('./MultiChoiceView')).MultiChoiceView,
});
