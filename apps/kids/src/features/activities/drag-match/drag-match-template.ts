import { dragMatchFormat } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';

export const dragMatchTemplate = registerTemplate(dragMatchFormat, {
  pose: 'carry',
  loadView: async () => (await import('./DragMatchView')).DragMatchView,
});
