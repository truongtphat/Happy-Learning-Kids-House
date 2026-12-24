import { listenAndPickFormat } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';

export const listenAndPickTemplate = registerTemplate(listenAndPickFormat, {
  pose: 'listen',
  loadView: async () => (await import('./ListenAndPickView')).ListenAndPickView,
});
