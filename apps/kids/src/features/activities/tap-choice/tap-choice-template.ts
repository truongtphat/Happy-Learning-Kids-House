import { tapChoiceFormat } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';

export const tapChoiceTemplate = registerTemplate(tapChoiceFormat, {
  pose: 'look',
  loadView: async () => (await import('./TapChoiceView')).TapChoiceView,
});
