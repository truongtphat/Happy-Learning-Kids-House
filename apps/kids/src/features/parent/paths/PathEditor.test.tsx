import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PathEditor } from './PathEditor';
import { type LearningPath, savePathInput } from './paths-api';

vi.mock('./paths-api', () => ({ savePathInput: vi.fn() }));

const PATH: LearningPath = {
  id: 'path-1',
  title: 'Weekend',
  lessonIds: ['lang-letters-01', 'lang-letters-02', 'math-count-01'],
  childIds: [],
  updatedAt: '2026-12-20T10:00:00Z',
};
const onSaved = vi.fn();
const onCancel = vi.fn();
const onUnsavedChange = vi.fn();

function renderEditor(path?: LearningPath) {
  const router = createMemoryRouter(
    [
      {
        path: '/parent',
        element: (
          <PathEditor
            catalog={buildCatalog()}
            path={path}
            onSaved={onSaved}
            onCancel={onCancel}
            onUnsavedChange={onUnsavedChange}
          />
        ),
      },
      { path: '/', element: <p>welcome page</p> },
    ],
    { initialEntries: ['/', '/parent'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

const button = (name: string) => screen.getByRole('button', { name });
const chosen = () =>
  within(screen.getByRole('list', { name: 'In this path' }))
    .getAllByRole('listitem')
    .map((item) => item.dataset.lesson);

/** Pasted at once: typing letter by letter is slow in this large form. */
async function enter(field: HTMLElement, text: string) {
  await userEvent.clear(field);
  await userEvent.click(field);
  await userEvent.paste(text);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(savePathInput).mockResolvedValue({ ok: true, data: PATH });
});

describe('PathEditor', () => {
  it('saves a new path in the order it was put together', async () => {
    renderEditor();
    await enter(screen.getByLabelText(/^Name/), ' Weekend ');
    await enter(screen.getByRole('searchbox'), 'dem');
    await userEvent.click(button('Add: Count to 5'));
    await enter(screen.getByRole('searchbox'), 'letters');
    await userEvent.click(button('Add: Letters A to E'));
    await userEvent.click(button('Move up: Letters A to E'));
    await userEvent.click(button('Save'));

    expect(savePathInput).toHaveBeenCalledWith(undefined, {
      title: 'Weekend',
      lessonIds: ['lang-letters-01', 'math-count-01'],
    });
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it('asks for a name before it saves', async () => {
    renderEditor(PATH);
    await userEvent.clear(screen.getByLabelText(/^Name/));
    await userEvent.click(button('Save'));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a name');
    expect(savePathInput).not.toHaveBeenCalled();
  });

  it('keeps the draft when saving fails', async () => {
    vi.mocked(savePathInput).mockResolvedValue({
      ok: false,
      status: 0,
      errorKey: 'paths.errors.save',
    });
    renderEditor(PATH);
    await userEvent.click(button('Remove: Letters A to E'));
    await userEvent.click(button('Save'));
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't save the path");
    expect(chosen()).toEqual(['lang-letters-02', 'math-count-01']);
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('keeps the focus on a moved lesson and says its new place', async () => {
    renderEditor(PATH);
    await userEvent.click(button('Move down: Letters A to E'));
    expect(button('Move down: Letters A to E')).toHaveFocus();
    expect(screen.getByText('Letters A to E is now number 2.')).toBeInTheDocument();

    await userEvent.keyboard('{Enter}');
    expect(chosen()).toEqual(['lang-letters-02', 'math-count-01', 'lang-letters-01']);
    expect(button('Move down: Letters A to E')).toBeDisabled();
    expect(button('Move up: Letters A to E')).toHaveFocus();
  });

  it('moves the focus to the neighbour of a removed lesson', async () => {
    renderEditor(PATH);
    await userEvent.click(button('Remove: Letters F to J'));
    expect(button('Remove: Count to 5')).toHaveFocus();
  });

  it('takes out lessons that are gone, and says so', async () => {
    renderEditor({ ...PATH, lessonIds: ['gone', 'math-count-01'] });
    expect(screen.getByText(/no longer available/)).toBeInTheDocument();
    await userEvent.click(button('Save'));
    expect(savePathInput).toHaveBeenCalledWith('path-1', {
      title: 'Weekend',
      lessonIds: ['math-count-01'],
    });
  });

  it('asks before Cancel throws changes away', async () => {
    renderEditor(PATH);
    await userEvent.click(button('Remove: Count to 5'));
    expect(onUnsavedChange).toHaveBeenLastCalledWith(true);
    await userEvent.click(button('Cancel'));
    const question = screen.getByRole('dialog', { name: 'Leave without saving?' });
    await userEvent.click(within(question).getByRole('button', { name: 'Cancel' }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(chosen()).toHaveLength(2);

    await userEvent.click(button('Cancel'));
    await userEvent.click(button('Leave'));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('asks nothing when nothing changed', async () => {
    renderEditor(PATH);
    await userEvent.click(button('Cancel'));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('also asks when the browser goes back', async () => {
    const router = renderEditor(PATH);
    await userEvent.click(button('Remove: Count to 5'));
    void router.navigate(-1);
    await userEvent.click(await screen.findByRole('button', { name: 'Leave' }));
    expect(await screen.findByText('welcome page')).toBeInTheDocument();
  });
});
