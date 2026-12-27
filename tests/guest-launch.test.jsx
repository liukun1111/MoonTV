/* eslint-env jest */
import { fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';

import GuestLaunch from '@/components/GuestLaunch';

const matchMedia = window.matchMedia;

beforeEach(() => {
  jest.useFakeTimers();
  window.matchMedia = () => ({ matches: false });
});

afterEach(() => {
  window.matchMedia = matchMedia;
  jest.useRealTimers();
});

function setup() {
  const ref = createRef();
  const { container, unmount } = render(<GuestLaunch ref={ref} />);
  const dialog = container.querySelector('dialog');
  dialog.showModal = jest.fn(() => dialog.setAttribute('open', ''));
  dialog.close = jest.fn(() => dialog.removeAttribute('open'));
  const clip = dialog.querySelector('audio');
  clip.play = jest.fn().mockResolvedValue(undefined);
  clip.pause = jest.fn();
  return { launch: ref.current, dialog, clip, unmount };
}

test('音频被阻止时仍能看完整段过场，白幕保留至导航', async () => {
  const { launch, dialog, clip } = setup();
  clip.play.mockRejectedValue(new Error('autoplay denied'));
  const result = launch.play();
  expect(clip.play).toHaveBeenCalledTimes(1);
  jest.advanceTimersByTime(6299);
  expect(dialog).not.toHaveAttribute('data-done');
  jest.advanceTimersByTime(1);
  await expect(result).resolves.toBe(true);
  expect(dialog).toHaveAttribute('data-done');
  expect(dialog).toHaveAttribute('open');
});

test('点按跳过立即停止声音，登录失败后可再次进入', async () => {
  const { launch, dialog, clip } = setup();
  const first = launch.play();
  fireEvent.click(dialog.querySelector('button'));
  expect(clip.pause).toHaveBeenCalledTimes(1);
  await expect(first).resolves.toBe(false);
  launch.dismiss();
  expect(dialog).not.toHaveAttribute('open');
  const second = launch.play();
  expect(dialog).not.toHaveAttribute('data-done');
  launch.dismiss();
  await expect(second).resolves.toBe(false);
  expect(dialog).not.toHaveAttribute('open');
  expect(jest.getTimerCount()).toBe(0);
});

test('减少动态效果时不打开白屏或播放音频', async () => {
  const { launch, dialog, clip } = setup();
  window.matchMedia = () => ({ matches: true });
  await expect(launch.play()).resolves.toBe(false);
  expect(clip.play).not.toHaveBeenCalled();
  expect(dialog.showModal).not.toHaveBeenCalled();
});

test('离开登录页时停止播放并清理计时器', async () => {
  const { launch, unmount, clip } = setup();
  const result = launch.play();
  unmount();
  await expect(result).resolves.toBe(false);
  expect(clip.pause).toHaveBeenCalledTimes(1);
  expect(jest.getTimerCount()).toBe(0);
});
