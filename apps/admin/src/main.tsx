import '@fontsource/baloo-2/600.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import './index.css';
import './shared/i18n/i18n';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
