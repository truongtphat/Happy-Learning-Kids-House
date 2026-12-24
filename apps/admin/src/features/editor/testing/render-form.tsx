import type { Activity, ActivityOf, ActivityType } from '@dreamylearn/lesson-schema';
import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render } from '@testing-library/react';
import type { ComponentType } from 'react';

import { type ActivityFormProps, activityForms } from '../activity-forms';
import { collectChecks } from '../lesson-checks';

/** Shows the form of a format as the editor does: every change comes back into it. */
export function renderForm<T extends ActivityType>(type: T, { readOnly = false } = {}) {
  const Form: ComponentType<ActivityFormProps> = activityForms[type];
  let current: Activity = SAMPLE_ACTIVITIES[type];

  const form = () => <Form activity={current} readOnly={readOnly} onChange={change} />;
  function change(patch: Partial<Activity>) {
    current = { ...current, ...patch } as Activity;
    rerender(form());
  }
  const { rerender } = render(form());

  return {
    current: () => current as ActivityOf<T>,
    /** The sentences the author would see, as translation keys. */
    checks: () =>
      collectChecks(buildLessonPack({ activities: [current] })).map(({ text }) =>
        'key' in text ? text.key : text.schemaText,
      ),
  };
}
