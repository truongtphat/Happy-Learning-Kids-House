import type { Outfit } from '@dreamylearn/lesson-schema';
import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadPicture } from './nunu-outfit/load-picture';
import { DRESSING_LIMIT_MS } from './nunu-outfit/use-dressed-pose';
import { NunuPicture } from './NunuPicture';

vi.mock('./nunu-outfit/load-picture', () => ({ loadPicture: vi.fn(async () => new Image()) }));

const FOREST_OUTFIT: Outfit = { head: 'leaf-crown', scarf: 'coral', backpack: 'green' };
const drawImage = vi.fn();

beforeEach(() => {
  drawImage.mockClear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
    fillRect: vi.fn(),
  } as never);
});

const headItem = () => document.querySelector('[data-head-item]');

describe('NunuPicture', () => {
  it('shows the pose with its label and a stable size', () => {
    render(<NunuPicture pose="clap" label="Nunu is clapping" />);
    const picture = screen.getByRole('img', { name: 'Nunu is clapping' });
    expect(picture).toHaveAttribute('src', '/art/nunu/clap-v1.webp');
    expect(picture).toHaveAttribute('width', '266');
    expect(picture).toHaveAttribute('height', '480');
  });

  it('is hidden from screen readers without a label', () => {
    render(<NunuPicture pose="stand" label="" />);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('is a plain picture without an outfit', () => {
    const { container } = render(<NunuPicture pose="clap" label="Nunu" />);
    expect(container.children).toHaveLength(1);
    expect(container.firstElementChild?.tagName).toBe('IMG');
    expect(loadPicture).not.toHaveBeenCalled();
  });

  it('wears the outfit under a single label', async () => {
    const { container } = render(<NunuPicture pose="clap" label="Nunu" outfit={FOREST_OUTFIT} />);
    await waitFor(() => expect(headItem()).toHaveAttribute('data-head-item', 'leaf-crown'));
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Nunu' })).toBe(container.firstElementChild);
    await waitFor(() => expect(drawImage).toHaveBeenCalled());
  });

  it('stays out of sight until the clothes are on', async () => {
    let arrive: (picture: HTMLImageElement) => void = () => undefined;
    const waiting = new Promise<HTMLImageElement>((resolve) => (arrive = resolve));
    vi.mocked(loadPicture).mockReturnValueOnce(waiting);
    const { container } = render(<NunuPicture pose="clap" label="Nunu" outfit={FOREST_OUTFIT} />);
    expect(container.firstElementChild).toHaveClass('opacity-0');
    await waitFor(() => expect(headItem()).not.toBeNull());
    expect(container.firstElementChild).toHaveClass('opacity-0');
    await act(async () => arrive(new Image()));
    expect(container.firstElementChild).not.toHaveClass('opacity-0');
    expect(drawImage).toHaveBeenCalled();
  });

  it('appears without the colors when they take too long, and keeps that look', async () => {
    vi.useFakeTimers();
    let arrive: (picture: HTMLImageElement) => void = () => undefined;
    const waiting = new Promise<HTMLImageElement>((resolve) => (arrive = resolve));
    vi.mocked(loadPicture).mockReturnValueOnce(waiting);
    const { container } = render(<NunuPicture pose="clap" label="Nunu" outfit={FOREST_OUTFIT} />);
    await act(async () => vi.advanceTimersByTimeAsync(DRESSING_LIMIT_MS));
    expect(container.firstElementChild).not.toHaveClass('opacity-0');
    await act(async () => arrive(new Image()));
    expect(drawImage).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('changes the clothes together with the pose', async () => {
    const { rerender, container } = render(
      <NunuPicture pose="think" label="Nunu" outfit={FOREST_OUTFIT} />,
    );
    await waitFor(() => expect(drawImage).toHaveBeenCalled());
    rerender(<NunuPicture pose="clap" label="Nunu" outfit={FOREST_OUTFIT} />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/art/nunu/think-v1.webp');
    await waitFor(() =>
      expect(container.querySelector('img')).toHaveAttribute('src', '/art/nunu/clap-v1.webp'),
    );
  });

  it('keeps the pose before for as long as the next clothes take', async () => {
    const { rerender, container } = render(
      <NunuPicture pose="think" label="Nunu" outfit={FOREST_OUTFIT} />,
    );
    await waitFor(() => expect(drawImage).toHaveBeenCalled());
    vi.useFakeTimers();
    vi.mocked(loadPicture).mockReturnValueOnce(new Promise(() => undefined));
    rerender(<NunuPicture pose="clap" label="Nunu" outfit={FOREST_OUTFIT} />);
    await act(async () => vi.advanceTimersByTimeAsync(DRESSING_LIMIT_MS * 2));
    expect(container.querySelector('img')).toHaveAttribute('src', '/art/nunu/think-v1.webp');
    vi.useRealTimers();
  });

  it('shows the pose when the clothes cannot be loaded', async () => {
    vi.mocked(loadPicture).mockResolvedValue(undefined);
    const { container } = render(<NunuPicture pose="clap" label="Nunu" outfit={FOREST_OUTFIT} />);
    await waitFor(() => expect(headItem()).not.toBeNull());
    expect(container.querySelector('img')).toHaveAttribute('src', '/art/nunu/clap-v1.webp');
    expect(drawImage).not.toHaveBeenCalled();
  });

  it('stays undressed in a pose without clothes', () => {
    render(<NunuPicture pose="sleep" label="Nunu" outfit={FOREST_OUTFIT} />);
    expect(screen.getByRole('img', { name: 'Nunu' }).tagName).toBe('IMG');
  });
});
