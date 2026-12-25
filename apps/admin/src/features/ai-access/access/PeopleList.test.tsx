import '../../../shared/i18n/i18n';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { confirmPassword } from '../../session/second-step';
import {
  approvePerson,
  createPasswordLink,
  declinePerson,
  loadPeople,
  type Person,
  setAreas,
  setPaused,
} from '../ai-access-api';
import { PeopleList } from './PeopleList';
import { failed, ok, PERSON } from './testing';

vi.mock('../ai-access-api');
vi.mock('../../session/second-step');

const press = async (name: string) => userEvent.click(await screen.findByRole('button', { name }));

function show(...people: Person[]) {
  vi.mocked(loadPeople).mockResolvedValue(ok(people));
  render(<PeopleList />);
}

describe('PeopleList', () => {
  beforeEach(() => vi.resetAllMocks());

  it('approves only with a check word and an area, and none is chosen at the start', async () => {
    vi.mocked(approvePerson)
      .mockResolvedValueOnce(failed('aiAccess.errors.checkWord'))
      .mockResolvedValueOnce(ok({ ...PERSON, accessState: 'approved' }));
    show(PERSON);
    await press('Approve: Minh Anh');
    const dialog = within(screen.getByRole('dialog'));
    const approve = dialog.getByRole('button', { name: 'Approve' });
    expect(dialog.getByText(/The email is not checked/)).toBeInTheDocument();
    dialog.getAllByRole('checkbox').forEach((area) => expect(area).not.toBeChecked());

    await userEvent.type(dialog.getByLabelText(/Enter the check word/), 'river');
    expect(approve).toBeDisabled();
    await userEvent.click(dialog.getByLabelText('Scenes'));
    await userEvent.click(approve);
    expect(await dialog.findByRole('alert')).toHaveTextContent('This is not the check word.');
    await userEvent.click(approve);

    expect(approvePerson).toHaveBeenLastCalledWith('person-1', 'river', ['scenes']);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(loadPeople).toHaveBeenCalledTimes(2);
  });

  it('declines with a reason', async () => {
    vi.mocked(declinePerson).mockResolvedValue(ok(PERSON));
    show(PERSON);
    await press('Decline: Minh Anh');
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole('button', { name: 'Decline' })).toBeDisabled();
    await userEvent.type(dialog.getByLabelText('Reason'), 'Please call me first.');
    await userEvent.click(dialog.getByRole('button', { name: 'Decline' }));

    expect(declinePerson).toHaveBeenCalledWith('person-1', 'Please call me first.');
  });

  it('pauses at once, and resumes', async () => {
    vi.mocked(setPaused).mockResolvedValue(ok(PERSON));
    show(
      { ...PERSON, accessState: 'approved' },
      { ...PERSON, id: 'person-2', name: 'Lan', accessState: 'paused' },
    );
    await press('Pause access: Minh Anh');
    expect(setPaused).toHaveBeenCalledWith('person-1', true);
    await press('Resume: Lan');
    expect(setPaused).toHaveBeenLastCalledWith('person-2', false);
  });

  it('asks for the password again when the server wants it, then shows the link once', async () => {
    vi.mocked(createPasswordLink)
      .mockResolvedValueOnce(failed('errors.password_needed'))
      .mockResolvedValueOnce(ok({ code: 'code-1', expiresAt: '2026-12-26T08:00:00Z' }));
    vi.mocked(confirmPassword).mockResolvedValue({ ok: true });
    show({ ...PERSON, accessState: 'approved' });
    await press('New password link: Minh Anh');
    await userEvent.type(await screen.findByLabelText('Password'), 'my-password');
    await press('Continue');

    expect(await screen.findByText(/\/new-password#code-1$/)).toBeInTheDocument();
    await press('Done');
    expect(screen.queryByText(/code-1/)).not.toBeInTheDocument();
  });

  it('changes areas of an author, who gets no password link; an admin has no buttons', async () => {
    vi.mocked(setAreas).mockResolvedValue(ok(PERSON));
    show(
      { ...PERSON, id: 'author', name: 'Author', role: 'author', accessState: null, areas: [] },
      { ...PERSON, id: 'admin', name: 'Boss', role: 'admin', accessState: null },
    );
    await press('Change areas: Author');
    const dialog = within(screen.getByRole('dialog'));
    await userEvent.click(dialog.getByLabelText('Lessons'));
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }));

    expect(setAreas).toHaveBeenCalledWith('author', ['lessons']);
    expect(screen.queryByRole('button', { name: /New password link/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Boss/ })).not.toBeInTheDocument();
    expect(screen.getByText('Nobody is waiting.')).toBeInTheDocument();
    expect(screen.queryByText(/Approved/)).not.toBeInTheDocument();
  });
});
