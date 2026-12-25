import '../../shared/i18n/i18n';

import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GoalPicker } from './GoalPicker';
import type { Goal } from './goals';
import { loadGoals } from './goals-api';

vi.mock('./goals-api');

const goal = (subject: string, code: string, en?: string): Goal => ({
  framework: subject === 'english' ? 'cambridge-yle' : 'vn-gdpt-2018',
  subject,
  level: 'grade-1',
  code,
  name: en ? { en, vi: `${en} (vi)` } : null,
});
const GOALS = [
  goal('english', 'ANIMALS', 'Animals'),
  goal('math', 'ADD-10', 'Addition within 10'),
  goal('math', 'NEW'),
  goal('vietnamese', 'TONES', 'Tone marks'),
];
const draft = (changes: object) => buildLessonPack({ curriculum: [], ...changes });
const options = () =>
  within(screen.getByLabelText('Add a learning goal'))
    .getAllByRole('option')
    .map((option) => option.textContent);

describe('GoalPicker', () => {
  beforeEach(() => {
    vi.mocked(loadGoals).mockResolvedValue({ ok: true, data: GOALS });
  });

  it('offers the goals of the subject by name and adds the chosen one', async () => {
    const onChange = vi.fn();
    render(<GoalPicker draft={draft({ island: 'math' })} onChange={onChange} readOnly={false} />);
    await screen.findByRole('option', { name: 'Addition within 10' });
    expect(options()).toEqual(['Choose a goal', 'Addition within 10', 'NEW']);

    await userEvent.selectOptions(screen.getByLabelText('Add a learning goal'), 'ADD-10');
    expect(onChange).toHaveBeenCalledWith([
      { framework: 'vn-gdpt-2018', subject: 'math', level: 'grade-1', code: 'ADD-10' },
    ]);
  });

  it.each([
    [{ island: 'language', contentLanguage: undefined }, 'Animals'],
    [{ island: 'language', contentLanguage: 'vi' }, 'Tone marks'],
  ])('offers what the lesson teaches (%o)', async (place, name) => {
    render(<GoalPicker draft={draft(place)} onChange={vi.fn()} readOnly={false} />);
    await screen.findByRole('option', { name });
    expect(options()).toEqual(['Choose a goal', name]);
  });

  it('names chosen goals, keeps unknown ones by their code, and removes one', async () => {
    const onChange = vi.fn();
    const curriculum = [
      { framework: 'vn-gdpt-2018', code: 'ADD-10' },
      { framework: 'vn-gdpt-2018', code: 'OLD' },
    ];
    render(
      <GoalPicker
        draft={draft({ island: 'math', curriculum })}
        onChange={onChange}
        readOnly={false}
      />,
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Remove: Addition within 10' }),
    );
    expect(onChange).toHaveBeenCalledWith([curriculum[1]]);
    expect(screen.getByText('OLD')).toBeInTheDocument();
    expect(options()).toEqual(['Choose a goal', 'NEW']);
  });
});
