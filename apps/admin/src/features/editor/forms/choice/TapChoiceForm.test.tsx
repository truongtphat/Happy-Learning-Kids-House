import '../../../../shared/i18n/i18n';

import {
  type Activity,
  type TapChoiceActivity,
  validateLessonPack,
} from '@dreamylearn/lesson-schema';
import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TapChoiceForm } from './TapChoiceForm';

const sample = SAMPLE_ACTIVITIES['tap-choice'] as TapChoiceActivity;

function isValidWith(activity: Activity): boolean {
  return validateLessonPack(buildLessonPack({ activities: [activity] })).ok;
}

describe('TapChoiceForm', () => {
  it('emits a schema-valid activity when a choice label changes', async () => {
    const onChange = vi.fn();
    render(<TapChoiceForm activity={sample} readOnly={false} onChange={onChange} />);

    await userEvent.type(screen.getByLabelText('Choice 1 text'), 'x');

    const patch = onChange.mock.calls.at(-1)?.[0];
    expect(isValidWith({ ...sample, ...patch })).toBe(true);
  });

  it('disables every input when read-only', () => {
    render(<TapChoiceForm activity={sample} readOnly onChange={vi.fn()} />);

    expect(screen.getByLabelText('Choice 1 text')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Add choice' })).not.toBeInTheDocument();
  });
});
