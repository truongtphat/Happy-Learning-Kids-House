import 'fake-indexeddb/auto';
import '../i18n/i18n';

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';

import { setLinkedChildId } from '../../features/access/access-store';
import { OpenDeviceScreen } from '../../features/access/OpenDeviceScreen';
import { buildDrawing } from '../../features/art-corner/testing';
import { countDrawings } from '../../features/progress/count-drawings';
import { progressDatabase as db } from '../../features/progress/db';
import { DrawingsWarning } from './DrawingsWarning';

const countOfMia = () => countDrawings({ childId: 'mia' });

beforeEach(async () => {
  await db.drawings.clear();
  await db.settings.clear();
  await db.drawings.bulkPut([
    buildDrawing({ id: 'd1' }),
    buildDrawing({ id: 'd2' }),
    buildDrawing({ id: 'd3', childId: 'leo' }),
  ]);
});

describe('DrawingsWarning', () => {
  it('names only the drawings that would be deleted', async () => {
    render(<DrawingsWarning count={countOfMia} />);
    expect(await screen.findByText(/^2 drawings on this device/)).toBeInTheDocument();
    expect(await countDrawings({})).toBe(3);
    expect(await countDrawings({ exceptChildId: 'mia' })).toBe(1);
  });

  it('comes before a device is opened for another child', async () => {
    await setLinkedChildId('leo');
    render(<OpenDeviceScreen />, { wrapper: MemoryRouter });
    expect(await screen.findByText(/for another child, 1 drawing on this/)).toBeInTheDocument();
  });
});
