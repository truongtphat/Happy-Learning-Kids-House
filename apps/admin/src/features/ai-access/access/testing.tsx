import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';

import type { Guest, Me, Person } from '../ai-access-api';

export const ok = <T,>(data: T) => ({ ok: true as const, data });
export const failed = (errorKey: string) => ({ ok: false as const, errorKey });

export function renderAt(address: string, screen: ReactElement) {
  return render(<MemoryRouter initialEntries={[address]}>{screen}</MemoryRouter>);
}

export const ME: Me = {
  id: 'me',
  name: 'Lan',
  email: 'lan@example.com',
  role: 'contributor',
  accessState: 'approved',
  areas: ['scenes'],
  note: null,
  checkWord: null,
};

export const PERSON: Person = {
  id: 'person-1',
  name: 'Minh Anh',
  email: 'minh@example.com',
  role: 'contributor',
  accessState: 'waiting',
  areas: ['scenes', 'ideas'],
  reason: 'A forest scene',
  note: null,
  requestedAt: '2026-12-20T08:00:00Z',
  decidedAt: null,
};

export const GUEST: Guest = {
  id: 'guest-1',
  name: 'Hoa',
  areas: ['coloring'],
  createdAt: '2026-12-20T08:00:00Z',
  expiresAt: '2999-01-01T08:00:00Z',
  lastUsedAt: null,
  endedAt: null,
};
