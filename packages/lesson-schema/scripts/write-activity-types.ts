import { writeFileSync } from 'node:fs';

import { ACTIVITY_TYPES_FILE, activityTypesJson } from './activity-types-json';

writeFileSync(ACTIVITY_TYPES_FILE, activityTypesJson());
console.log('OK: wrote activity-types.json for the API');
