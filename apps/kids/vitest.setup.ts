import '@testing-library/jest-dom/vitest';

import { beforeEach } from 'vitest';

import i18n from './src/shared/i18n/i18n';

// i18n is a singleton: reset it with storage so tests don't leak language state.
beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('en');
});
