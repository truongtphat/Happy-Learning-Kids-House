import { DEFAULT_LANGUAGE, type Language } from '@dreamylearn/language';
import { createContext } from 'react';

/** Children see only this language of the lesson, so its text field comes first in every form. */
export const LessonLanguageContext = createContext<Language>(DEFAULT_LANGUAGE);
