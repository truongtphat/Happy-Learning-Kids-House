import '../../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSession } from '../session/session';
import { createLesson, type LessonDetail, listLevels, type StaffLevel } from './lessons-api';
import { NewLessonScreen } from './NewLessonScreen';

vi.mock('../session/session', () => ({ useSession: vi.fn() }));
vi.mock('./lessons-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./lessons-api')>()),
  listLevels: vi.fn(),
  createLesson: vi.fn(),
}));

function level(id: string, islandSlug: string, contentLanguage: string | null): StaffLevel {
  return {
    id,
    islandId: islandSlug,
    islandSlug,
    islandName: { en: islandSlug, vi: islandSlug },
    title: { en: id, vi: id },
    contentLanguage,
  };
}

const LEVELS = [
  level('Words', 'language', null),
  level('Letters', 'language', 'vi'),
  level('Counting', 'math', null),
];

function Address() {
  return <span data-testid="address">{useLocation().pathname}</span>;
}

function renderScreen() {
  render(
    <MemoryRouter initialEntries={['/lessons/new']}>
      <Routes>
        <Route path="/lessons/new" element={<NewLessonScreen />} />
        <Route path="*" element={null} />
      </Routes>
      <Address />
    </MemoryRouter>,
  );
}

const levelNames = () =>
  within(screen.getByLabelText('Level'))
    .getAllByRole('option')
    .map((option) => option.textContent)
    .filter(Boolean);

async function fillTitles() {
  await userEvent.type(await screen.findByLabelText('Title (English)'), 'My family');
  await userEvent.type(screen.getByLabelText('Title (Vietnamese)'), 'Gia đình em');
}

describe('NewLessonScreen', () => {
  beforeEach(() => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'author' });
    vi.mocked(listLevels).mockResolvedValue({ ok: true, data: LEVELS });
    vi.mocked(createLesson).mockReset();
  });

  it('starts without an answer and shows only the levels that fit it', async () => {
    renderScreen();

    const subject = await screen.findByRole('radio', { name: 'A subject, such as Math' });
    expect(subject).not.toBeChecked();
    expect(subject).toHaveAccessibleDescription("Everything is in the child's own language.");
    expect(screen.queryByLabelText('Level')).not.toBeInTheDocument();

    await userEvent.click(subject);
    expect(levelNames()).toEqual(['Counting']);
    await userEvent.click(screen.getByRole('radio', { name: 'A language' }));
    expect(screen.queryByLabelText('Level')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'English' }));
    expect(levelNames()).toEqual(['Words']);
    await userEvent.click(screen.getByRole('radio', { name: 'Vietnamese' }));
    expect(levelNames()).toEqual(['Letters']);
  });

  it('clears the level when the answer changes', async () => {
    renderScreen();
    await fillTitles();
    await userEvent.click(screen.getByRole('radio', { name: 'A subject, such as Math' }));
    await userEvent.selectOptions(screen.getByLabelText('Level'), 'Counting');
    expect(screen.getByRole('button', { name: 'Create the draft' })).toBeEnabled();

    await userEvent.click(screen.getByRole('radio', { name: 'A language' }));
    await userEvent.click(screen.getByRole('radio', { name: 'English' }));

    expect(screen.getByLabelText('Level')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Create the draft' })).toBeDisabled();
  });

  it('creates the draft with the keyboard only and opens it', async () => {
    vi.mocked(createLesson).mockResolvedValue({ ok: true, data: { id: 'new-1' } as LessonDetail });
    renderScreen();
    const user = userEvent.setup();
    (await screen.findByLabelText('Title (English)')).focus();
    await user.keyboard('My family');
    await user.tab();
    await user.keyboard('Gia đình em');
    await user.tab();
    await user.keyboard(' ');
    await user.tab();
    expect(screen.getByLabelText('Level')).toHaveFocus();
    await user.selectOptions(screen.getByLabelText('Level'), 'Counting');
    await user.tab();
    await user.keyboard('{Enter}');

    expect(createLesson).toHaveBeenCalledExactlyOnceWith('Counting', {
      en: 'My family',
      vi: 'Gia đình em',
    });
    expect(screen.getByTestId('address')).toHaveTextContent('/lessons/new-1/versions/1');
  });

  it('keeps the answers and says why when the server refuses', async () => {
    vi.mocked(createLesson).mockResolvedValue({
      ok: false,
      errorKey: 'lessons.errors.invalidTitle',
    });
    renderScreen();
    await fillTitles();
    await userEvent.click(screen.getByRole('radio', { name: 'A subject, such as Math' }));
    await userEvent.selectOptions(screen.getByLabelText('Level'), 'Counting');
    await userEvent.click(screen.getByRole('button', { name: 'Create the draft' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Write a title in both languages');
    expect(screen.getByLabelText('Title (English)')).toHaveValue('My family');
    expect(screen.getByRole('button', { name: 'Create the draft' })).toBeEnabled();
  });

  it('sends a reviewer back to the list', () => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'reviewer' });
    renderScreen();

    expect(screen.getByTestId('address')).toHaveTextContent(/^\/lessons$/);
  });
});
