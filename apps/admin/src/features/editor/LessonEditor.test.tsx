import '../../shared/i18n/i18n';

import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { type LessonDraft } from './draft-ops';
import { LessonEditor } from './LessonEditor';

vi.mock('./goals-api');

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

function LiveEditor({ initial }: { initial: LessonDraft }) {
  const [draft, setDraft] = useState(initial);
  return (
    <LessonEditor
      draft={draft}
      onChange={setDraft}
      onSave={vi.fn()}
      onSubmitForReview={vi.fn()}
      hasUnsavedChanges={false}
      busy={false}
      readOnly={false}
    />
  );
}

async function addQuestion(format: RegExp) {
  await userEvent.click(screen.getByRole('button', { name: 'Add question' }));
  const dialog = screen.getByRole('dialog', { name: 'Choose a format' });
  await userEvent.click(within(dialog).getByRole('button', { name: format }));
}

const THREE_ACTIVITIES = buildLessonPack({
  activities: [
    SAMPLE_ACTIVITIES['tap-choice'],
    SAMPLE_ACTIVITIES['count-objects'],
    SAMPLE_ACTIVITIES.sequence,
  ],
});

describe('LessonEditor', () => {
  it('adds an activity of the chosen type', async () => {
    const { onChange } = renderEditor();

    await addQuestion(/^Put in order/);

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

  it('shows one activity at a time', async () => {
    render(<LiveEditor initial={THREE_ACTIVITIES} />);
    expect(screen.getByLabelText('Objective (English)')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /How many apples\?/ }));

    expect(screen.getByLabelText('Prompt (English)')).toHaveValue('How many apples?');
    expect(screen.queryByLabelText('Objective (English)')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { current: 'step' })).toHaveTextContent('How many apples?');
  });

  it('opens the field of a check, also inside the folded part', async () => {
    const count = SAMPLE_ACTIVITIES['count-objects'];
    const feedback = { ...count.feedback, retry: { en: 'Try again' } };
    const activities = [SAMPLE_ACTIVITIES['tap-choice'], { ...count, feedback }];
    render(<LiveEditor initial={buildLessonPack({ activities })} />);
    expect(screen.getByRole('button', { name: 'Submit for review' })).toBeDisabled();

    const check = screen.getByRole('button', {
      name: 'Activity 2 · Feedback to try again: Vietnamese is missing',
    });
    await userEvent.click(check);

    const field = screen.getByLabelText('Feedback to try again (Vietnamese)');
    expect(field).toHaveFocus();
    expect(field.closest('details')).toHaveAttribute('open');

    await userEvent.type(field, 'Thử lại nhé');
    await waitFor(() => expect(check).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Submit for review' })).toBeEnabled();
  });

  it('selects a neighbor when the chosen activity is removed', async () => {
    render(<LiveEditor initial={THREE_ACTIVITIES} />);

    async function removeCurrent() {
      await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
      const dialog = screen.getByRole('dialog', { name: 'Remove this activity?' });
      await userEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
    }

    await userEvent.click(screen.getByRole('button', { name: /How many apples\?/ }));
    await removeCurrent();
    expect(screen.getByLabelText('Prompt (English)')).toHaveValue('Put the numbers in order');
    await removeCurrent();
    expect(screen.getByLabelText('Prompt (English)')).toHaveValue('Which one is B?');
    await removeCurrent();
    expect(screen.getByLabelText('Objective (English)')).toBeInTheDocument();
  });

  it('opens a new activity and keeps it open while it moves', async () => {
    render(<LiveEditor initial={THREE_ACTIVITIES} />);
    await addQuestion(/^Matching/);
    expect(screen.getByRole('heading', { name: 'Activity 4 · Matching' })).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Prompt (English)')).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Move up' }));
    expect(screen.getByRole('heading', { name: 'Activity 3 · Matching' })).toBeVisible();
  });

  it('gives the focus back when no format is chosen', async () => {
    render(<LiveEditor initial={THREE_ACTIVITIES} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add question' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Add question' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: /Activity 4/ })).not.toBeInTheDocument();
  });

  it('gives advice that does not stop sending to review', () => {
    const [first, ...others] = THREE_ACTIVITIES.activities;
    const activities = [SAMPLE_ACTIVITIES['short-answer'], first!, ...others];
    renderEditor({ draft: buildLessonPack({ activities }) });
    expect(screen.getByRole('region', { name: 'Advice' })).toHaveTextContent('Activity 1');
    expect(screen.getByRole('button', { name: 'Submit for review' })).toBeEnabled();
  });
});
