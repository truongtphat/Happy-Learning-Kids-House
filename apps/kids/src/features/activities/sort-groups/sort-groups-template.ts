import { sortGroupsFormat } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';

export const sortGroupsTemplate = registerTemplate(sortGroupsFormat, {
  pose: 'arrange',
  loadView: async () => (await import('./SortGroupsView')).SortGroupsView,
});
