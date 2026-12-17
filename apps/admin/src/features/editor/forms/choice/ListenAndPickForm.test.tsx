import '../../../../shared/i18n/i18n';

import {
  type Activity,
  type ListenAndPickActivity,
  validateLessonPack,
} from '@dreamylearn/lesson-schema';
import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ListenAndPickForm } from './ListenAndPickForm';

const sample = SAMPLE_ACTIVITIES['listen-and-pick'] as ListenAndPickActivity;

function isValidWith(activity: Activity): boolean {
  return validateLessonPack(buildLessonPack({ activities: [activity] })).ok;
}

describe('ListenAndPickForm', () => {
  it('emits a schema-valid activity when the target caption changes', async () => {
    const onChange = vi.fn();
    render(<ListenAndPickForm activity={sample} readOnly={false} onChange={onChange} />);

    await userEvent.type(screen.getByLabelText('Target caption (English)'), '!');

    const patch = onChange.mock.calls.at(-1)?.[0];
    expect(patch.targetCaption?.en).toBe('cat!');
    expect(isValidWith({ ...sample, ...patch })).toBe(true);
  });

  it('shows existing audio files as read-only information', () => {
    render(<ListenAndPickForm activity={sample} readOnly={false} onChange={vi.fn()} />);

    expect(screen.getByText('Audio is generated or uploaded later.')).toBeInTheDocument();
    expect(screen.getByText('en · voice-emma-gb: cat.webm')).toBeInTheDocument();
    expect(screen.queryByLabelText(/audio/i)).not.toBeInTheDocument();
  });

  it('disables every input when read-only', () => {
    render(<ListenAndPickForm activity={sample} readOnly onChange={vi.fn()} />);

    expect(screen.getByLabelText('Target caption (English)')).toBeDisabled();
    expect(screen.getByLabelText('Choice 1 text')).toBeDisabled();
  });
});
