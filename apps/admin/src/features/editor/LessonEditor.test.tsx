import '../../shared/i18n/i18n';

import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { type LessonDraft } from './draft-ops';
import { LessonEditor } from './LessonEditor';

function renderEditor(overrides: { draft?: LessonDraft; readOnly?: boolean } = {}) {
  const onChange = vi.fn();
  render(
    <LessonEditor
      draft={overrides.draft ?? buildLessonPack()}
      onChange={onChange}
      onSave={vi.fn()}
      onSubmitForReview={vi.fn()}
      hasUnsavedChanges={false}
      busy={false}
      readOnly={overrides.readOnly ?? false}
    />,
  );
  return { onChange };
}

describe('LessonEditor', () => {
  it('adds an activity of the chosen type', async () => {
    const { onChange } = renderEditor();

    await userEvent.selectOptions(screen.getByLabelText('Activity type'), 'sequence');
    await userEvent.click(screen.getByRole('button', { name: 'Add activity' }));

    const next = onChange.mock.calls[0]?.[0];
    expect(next.activities).toHaveLength(2);
    expect(next.activities?.[1]?.type).toBe('sequence');
  });

  it('reports objective edits through onChange', async () => {
    const { onChange } = renderEditor();

    await userEvent.type(screen.getByLabelText('Objective (English)'), '!');

    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls.at(-1)?.[0].objective?.en).toBe('Recognise the sound of a cat!');
  });

  it('disables submit while the draft has errors and says why', () => {
    renderEditor({ draft: {} });

    const submit = screen.getByRole('button', { name: 'Submit for review' });
    expect(submit).toBeDisabled();
    expect(submit).toHaveAttribute('title', 'Fix the problems listed under Checks first.');
  });

  it('is read-only for someone who may not edit the draft', () => {
    renderEditor({ readOnly: true });

    expect(screen.getByLabelText('Objective (English)')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Save draft' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit for review' })).not.toBeInTheDocument();
  });
});
