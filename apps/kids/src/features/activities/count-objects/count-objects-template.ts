import { countObjectsFormat } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';

export const countObjectsTemplate = registerTemplate(countObjectsFormat, {
  pose: 'count',
  loadView: async () => (await import('./CountObjectsView')).CountObjectsView,
});
