import '../../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { loadGuests, loadPeople, loadSecurityLog } from '../ai-access-api';
import { SecurityLog } from './SecurityLog';
import { GUEST, ok, PERSON } from './testing';

vi.mock('../ai-access-api');

it('names what happened, to whom and by whom, also when an account is gone', async () => {
  const at = '2026-12-25T08:00:00Z';
  vi.mocked(loadPeople).mockResolvedValue(
    ok([PERSON, { ...PERSON, id: 'admin', name: 'Boss', role: 'admin' }]),
  );
  vi.mocked(loadGuests).mockResolvedValue(ok([GUEST]));
  vi.mocked(loadSecurityLog).mockResolvedValue(
    ok([
      { at, kind: 'access_approved', staffId: 'person-1', byId: 'admin', detail: 'scenes' },
      { at, kind: 'guest_added', staffId: 'guest-1', byId: 'admin', detail: null },
      { at, kind: 'access_requested', staffId: 'gone', byId: null, detail: null },
    ]),
  );
  render(<SecurityLog />);

  const rows = (await screen.findAllByRole('listitem')).map((row) => row.textContent);
  expect(rows[0]).toContain('Approved · Minh Anh · by Boss');
  expect(rows[1]).toContain('Guest added · Hoa · by Boss');
  expect(rows[2]).toContain('Access requested · deleted account');
});
