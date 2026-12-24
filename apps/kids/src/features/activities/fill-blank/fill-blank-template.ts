import { fillBlankFormat } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';

export const fillBlankTemplate = registerTemplate(fillBlankFormat, {
  pose: 'arrange',
  loadView: async () => (await import('./FillBlankView')).FillBlankView,
});
