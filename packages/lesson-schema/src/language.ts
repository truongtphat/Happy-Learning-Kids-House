import { LANGUAGES } from '@dreamylearn/language';
import { z } from 'zod';

export const languageSchema = z.enum(LANGUAGES);
