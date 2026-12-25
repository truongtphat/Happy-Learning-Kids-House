import '../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { logout, useSession } from '../features/session/session';
import { AppLayout } from './AppLayout';

vi.mock('../features/session/session', () => ({ logout: vi.fn(), useSession: vi.fn() }));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={<AppLayout />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AppLayout', () => {
  beforeEach(() => {
    vi.mocked(logout).mockReset().mockResolvedValue(undefined);
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'reviewer' });
  });

  it('lists every section and marks the current one', () => {
    renderAt('/lessons/lesson-1');
    const links = within(screen.getByRole('navigation')).getAllByRole('link');

    expect(links.map((link) => link.textContent)).toEqual([
      'Home',
      'Inbox',
      'Lessons',
      'Media library',
      'Voices',
      'AI access',
    ]);
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Lessons');
  });

  it('offers scenes and the Art corner to admins only', () => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'admin' });
    renderAt('/art-corner');
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Art corner');
    expect(screen.getByRole('link', { name: 'Scenes' })).toHaveAttribute('href', '/scenes');
  });

  it.each(['waiting', 'declined', 'paused'])(
    'a contributor (%s) sees only AI access, also at another address',
    (accessState) => {
      vi.mocked(useSession).mockReturnValue({
        status: 'signedIn',
        role: 'contributor',
        accessState,
      });
      renderAt('/lessons');

      const link = within(screen.getByRole('navigation')).getByRole('link');
      expect(link).toHaveTextContent('AI access');
      expect(link).toHaveAttribute('aria-current', 'page');
      expect(screen.queryByRole('link', { name: 'Sign-in safety' })).not.toBeInTheDocument();
    },
  );

  it('an approved contributor also has the inbox', () => {
    vi.mocked(useSession).mockReturnValue({
      status: 'signedIn',
      role: 'contributor',
      accessState: 'approved',
    });
    renderAt('/inbox/p1');

    const links = within(screen.getByRole('navigation')).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Inbox', 'AI access']);
    expect(links[0]).toHaveAttribute('aria-current', 'page');
  });

  it('shows the role and switches the language', async () => {
    renderAt('/');
    expect(screen.getByText('Reviewer')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Tiếng Việt' }));

    expect(await screen.findByRole('link', { name: 'Trang chính' })).toBeInTheDocument();
    expect(screen.getByText('Người duyệt')).toBeInTheDocument();
  });

  it('signs out', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
