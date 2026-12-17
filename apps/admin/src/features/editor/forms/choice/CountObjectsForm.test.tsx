import '../../../../shared/i18n/i18n';

import {
  type Activity,
  type CountObjectsActivity,
  validateLessonPack,
} from '@dreamylearn/lesson-schema';
import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CountObjectsForm } from './CountObjectsForm';

const sample = SAMPLE_ACTIVITIES['count-objects'] as CountObjectsActivity;

function isValidWith(activity: Activity): boolean {
  return validateLessonPack(buildLessonPack({ activities: [activity] })).ok;
}

describe('CountObjectsForm', () => {
  it('keeps the count among the choices when the count changes', () => {
    const onChange = vi.fn();
    render(<CountObjectsForm activity={sample} readOnly={false} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText(/^Number of objects/), { target: { value: '5' } });

    const patch = onChange.mock.calls.at(-1)?.[0];
    expect(patch.count).toBe(5);
    expect(patch.choices).toContain(5);
    expect(isValidWith({ ...sample, ...patch })).toBe(true);
  });

  it('clamps an out-of-range choice number to 20', () => {
    const onChange = vi.fn();
    render(<CountObjectsForm activity={sample} readOnly={false} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText(/^Number choice 1/), { target: { value: '25' } });

    expect(onChange.mock.calls.at(-1)?.[0].choices[0]).toBe(20);
  });

  it('shows an inline error when the count is missing from the choices', () => {
    const missing = { ...sample, count: 9 };
    render(<CountObjectsForm activity={missing} readOnly={false} onChange={vi.fn()} />);

    expect(screen.getByRole('alert')).toHaveTextContent('The choices must include 9.');
  });

  it('disables every input when read-only', () => {
    render(<CountObjectsForm activity={sample} readOnly onChange={vi.fn()} />);

    expect(screen.getByLabelText(/^Number of objects/)).toBeDisabled();
    expect(screen.getByLabelText(/^Number choice 1/)).toBeDisabled();
  });
});
