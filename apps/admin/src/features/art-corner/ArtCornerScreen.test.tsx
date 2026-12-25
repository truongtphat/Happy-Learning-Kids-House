import '../../shared/i18n/i18n';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { uploadMedia } from '../media/media-api';
import { openColoringPreview } from '../preview/open-preview';
import { useSession } from '../session/session';
import {
  addPicture,
  changePicture,
  getArtCorner,
  orderPictures,
  publishArtCorner,
  removePicture,
  saveKit,
} from './art-corner-api';
import { ArtCornerScreen } from './ArtCornerScreen';
import { encodeLines, readScan } from './line-picture';
import { buildArtCorner, FISH, ROCKET } from './testing';

vi.mock('../session/session', () => ({ useSession: vi.fn() }));
vi.mock('./art-corner-api');
vi.mock('../media/media-api', () => ({ uploadMedia: vi.fn(), getMediaFile: vi.fn() }));
vi.mock('../media/MediaPicture', () => ({ MediaPicture: () => null }));
vi.mock('../preview/open-preview', () => ({ openColoringPreview: vi.fn() }));
vi.mock('./line-picture', async (original) => ({
  ...(await original<typeof import('./line-picture')>()),
  readScan: vi.fn(),
  toLines: vi.fn(),
  encodeLines: vi.fn(),
}));

const OK = { ok: true, data: undefined } as never;
const row = (name: string) => within(screen.getByRole('listitem', { name }));
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

async function open(corner = buildArtCorner()) {
  vi.mocked(getArtCorner).mockResolvedValue({ ok: true, data: corner });
  const router = createMemoryRouter([{ path: '/', element: <ArtCornerScreen /> }]);
  render(<RouterProvider router={router} />);
  await screen.findByRole('button', { name: 'Publish' });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('VITE_KIDS_ORIGIN', 'https://kids.example.test');
  vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'admin' } as never);
  for (const call of [changePicture, orderPictures, removePicture, saveKit, publishArtCorner]) {
    vi.mocked(call).mockResolvedValue(OK);
  }
});

afterEach(() => vi.unstubAllEnvs());

describe('ArtCornerScreen', () => {
  it('is only for admins', () => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'author' } as never);
    const router = createMemoryRouter([{ path: '/', element: <ArtCornerScreen /> }]);
    render(<RouterProvider router={router} />);
    expect(screen.getByText('Only admins manage the Art corner.')).toBeInTheDocument();
    expect(getArtCorner).not.toHaveBeenCalled();
  });

  it('saves a name when its field is left, and shows a picture to children', async () => {
    await open();
    await userEvent.type(row('Rocket').getByLabelText('Name in Vietnamese'), 'Tên lửa');
    expect(changePicture).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(changePicture).toHaveBeenCalledWith('rocket', { name: { en: 'Rocket', vi: 'Tên lửa' } });

    await userEvent.click(row('Rocket').getByRole('button', { name: 'Show to children' }));
    expect(changePicture).toHaveBeenLastCalledWith('rocket', { shown: true });
  });

  it('says it when a picture cannot be shown without its names', async () => {
    vi.mocked(changePicture).mockResolvedValue({
      ok: false,
      errorKey: 'artCorner.errors.missingName',
    });
    await open();
    await userEvent.click(row('Rocket').getByRole('button', { name: 'Show to children' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Give it a name in both languages');
  });

  it('moves a picture, and asks before removing one', async () => {
    await open();
    expect(screen.getByRole('button', { name: 'Move up: Fish' })).toBeDisabled();
    await press('Move down: Fish');
    expect(orderPictures).toHaveBeenCalledWith(['rocket', 'fish']);

    await userEvent.click(row('Fish').getByRole('button', { name: 'Remove' }));
    expect(removePicture).not.toHaveBeenCalled();
    const question = within(screen.getByRole('dialog', { name: 'Remove for good?' }));
    expect(question.getByText('Started drawings stay as they are.')).toBeInTheDocument();
    await userEvent.click(question.getByRole('button', { name: 'Remove' }));
    expect(removePicture).toHaveBeenCalledWith('fish');
  });

  it('adds a cleaned scan, hidden, with the file name as its name', async () => {
    const picture = { data: new Uint8ClampedArray(4), width: 1, height: 1 } as ImageData;
    vi.mocked(readScan).mockResolvedValueOnce(picture).mockResolvedValueOnce(undefined);
    vi.mocked(encodeLines)
      .mockResolvedValueOnce(undefined)
      .mockResolvedValue(new Blob(['lines'], { type: 'image/webp' }));
    vi.mocked(uploadMedia).mockResolvedValue({ ok: true, data: { id: 'media-1' } } as never);
    vi.mocked(addPicture).mockResolvedValue(OK);
    await open();

    await userEvent.upload(screen.getByLabelText('Choose pictures'), [
      new File(['x'], 'little_owl.png', { type: 'image/png' }),
      new File(['x'], 'broken.png', { type: 'image/png' }),
    ]);
    expect(await screen.findByText(/Not added: broken.png/)).toBeInTheDocument();
    expect(row('little owl').getByLabelText('Line strength')).toHaveValue('215');

    await press('Add, hidden for now');
    expect(await screen.findByText(/Too much detail/)).toBeInTheDocument();
    expect(uploadMedia).not.toHaveBeenCalled();

    await press('Add, hidden for now');
    await waitFor(() =>
      expect(addPicture).toHaveBeenCalledWith('media-1', { en: 'little owl', vi: '' }),
    );
    await waitFor(() => expect(screen.queryByLabelText('Line strength')).toBeNull());
  });

  it('opens the desk with the picture and the shown crayons before it is published', async () => {
    await open();
    await userEvent.click(row('Rocket').getByRole('button', { name: 'Try' }));
    const [origin, load] = vi.mocked(openColoringPreview).mock.lastCall!;
    expect(origin).toBe('https://kids.example.test');
    const { getMediaFile } = await import('../media/media-api');
    vi.mocked(getMediaFile).mockResolvedValue({ ok: true, data: new Blob(['lines']) });
    expect(await load()).toMatchObject({
      name: ROCKET.name,
      sizes: [12, 48],
      boxes: [{ id: 'bright' }],
    });
  });

  it('publishes after showing what changes for children', async () => {
    await open(buildArtCorner({ pictures: [{ ...FISH, theme: 'other' }] }));
    expect(screen.getByText('Not published yet: 1 change')).toBeInTheDocument();
    expect(screen.getByText('Changed: Fish')).toBeInTheDocument();
    vi.mocked(getArtCorner).mockResolvedValue({ ok: true, data: buildArtCorner() });
    await press('Publish');
    expect(publishArtCorner).toHaveBeenCalledOnce();
    expect(await screen.findByText('Published')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled();
  });

  it('saves the crayons together, and publishes nothing before that', async () => {
    await open(buildArtCorner({ pictures: [] }));
    await press('Crayons');
    expect(screen.getByRole('button', { name: 'Hide' })).toBeDisabled();
    const code = screen.getByLabelText('Code of color 2');
    await userEvent.clear(code);
    await userEvent.type(code, '3F8F4F');
    expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled();
    expect(screen.getByText('Save the crayons first.')).toBeInTheDocument();

    await press('Save crayons');
    expect(vi.mocked(saveKit).mock.lastCall![0].boxes[0]!.colors).toEqual(['#d8433b', '#3f8f4f']);
    await waitFor(() => expect(screen.queryByText('Save the crayons first.')).toBeNull());
  });

  it('goes back to the original crayons after a question', async () => {
    await open();
    await press('Crayons');
    await press('Back to the original crayons');
    await press('Continue');
    expect(screen.getAllByLabelText('Name in English').length).toBeGreaterThan(1);
    await press('Save crayons');
    expect(vi.mocked(saveKit).mock.lastCall![0].boxes.every(({ shown }) => shown)).toBe(true);
  });
});
