import '../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { restore, useSession } from '../features/session/session';
import { RequireStaff } from './RequireStaff';

vi.mock('../features/session/session', () => ({ restore: vi.fn(), useSession: vi.fn() }));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/"
          element={
            <RequireStaff>
              <p>staff area</p>
            </RequireStaff>
          }
        />
        <Route path="/sign-in" element={<p>sign-in page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('RequireStaff', () => {
  beforeEach(() => {
    vi.mocked(restore).mockResolvedValue(undefined);
  });

  it('redirectsToSignInWhenSignedOut', () => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedOut' });
    renderAt('/');

    expect(screen.getByText('sign-in page')).toBeInTheDocument();
    expect(screen.queryByText('staff area')).not.toBeInTheDocument();
  });

  it('rendersChildrenWhenSignedIn', () => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'reviewer' });
    renderAt('/');

    expect(screen.getByText('staff area')).toBeInTheDocument();
  });

  it('waitsWhileTheSessionIsUnknown', () => {
    vi.mocked(useSession).mockReturnValue({ status: 'unknown' });
    renderAt('/');

    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(restore).toHaveBeenCalledTimes(1);
  });
});
