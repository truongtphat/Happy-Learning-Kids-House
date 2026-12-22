import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { clearChildLocalData } from '../progress/clear-account-data';
import { deleteChild, listChildren } from './children-api';
import { ChildrenScreen } from './ChildrenScreen';

vi.mock('./children-api', () => ({ listChildren: vi.fn(), deleteChild: vi.fn() }));
vi.mock('./access/ChildAccess', () => ({ ChildAccess: () => null }));
vi.mock('../progress/active-child', () => ({ getActiveChildId: vi.fn(async () => 'child-1') }));
vi.mock('../progress/clear-account-data', () => ({ clearChildLocalData: vi.fn() }));

const CHILD = { id: 'child-1', nickname: 'Mia', avatarId: 'fox', hasPin: false };

beforeEach(() => {
  vi.mocked(clearChildLocalData).mockClear();
  vi.mocked(listChildren)
    .mockReset()
    .mockResolvedValue({ ok: true, data: [CHILD] } as never);
});

async function deleteMia() {
  render(<ChildrenScreen onPlay={vi.fn()} />);
  await userEvent.click(await screen.findByRole('button', { name: /^delete$/i }));
  await userEvent.click(screen.getByRole('button', { name: /yes, delete/i }));
  await vi.waitFor(() => expect(listChildren).toHaveBeenCalledTimes(2));
}

describe('ChildrenScreen delete', () => {
  it('alsoRemovesTheChildFromThisDevice', async () => {
    vi.mocked(deleteChild).mockResolvedValue({ ok: true, data: undefined } as never);
    await deleteMia();
    expect(clearChildLocalData).toHaveBeenCalledWith('child-1');
  });

  it('keepsTheDeviceCopyWhenTheServerDidNotDelete', async () => {
    vi.mocked(deleteChild).mockResolvedValue({ ok: false, status: 0, errorKey: 'x' } as never);
    await deleteMia();
    expect(clearChildLocalData).not.toHaveBeenCalled();
  });
});
