import '../../shared/i18n/i18n';

import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { LessonDraft } from './draft-ops';
import { LessonEditor } from './LessonEditor';

vi.mock('./goals-api');

function renderDetails(draft: LessonDraft) {
  render(
    <LessonEditor
      draft={draft}
      onChange={vi.fn()}
      onSave={vi.fn()}
      onSubmitForReview={vi.fn()}
      hasUnsavedChanges={false}
      busy={false}
      readOnly={false}
    />,
  );
}

const fieldNames = () =>
  screen.getAllByLabelText(/^Objective/).map((input) => input.getAttribute('data-field'));

describe('MetadataForm', () => {
  it('names the language a lesson teaches, without a way to change it, and asks for it first', () => {
    renderDetails(buildLessonPack({ island: 'language', contentLanguage: 'vi' }));

    expect(screen.getByText('Vietnamese')).toHaveTextContent('Vietnamese');
    expect(screen.queryByLabelText(/Teaches/)).not.toBeInTheDocument();
    expect(fieldNames()).toEqual(['objective.vi', 'objective.en']);
  });

  it('teaches English on Language Island when the level names no language', () => {
    renderDetails(buildLessonPack({ island: 'language', contentLanguage: undefined }));

    expect(screen.getByText('English')).toBeInTheDocument();
    expect(fieldNames()).toEqual(['objective.en', 'objective.vi']);
  });

  it('names no language for a subject', () => {
    renderDetails(buildLessonPack({ island: 'math', contentLanguage: undefined }));

    expect(screen.queryByText(/Teaches/)).not.toBeInTheDocument();
  });
});
