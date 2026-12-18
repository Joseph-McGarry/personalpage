import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render } from '@testing-library/react';
import RibbonWander from './RibbonWander';

const frames: FrameRequestCallback[] = [];
const runFrame = (time: number) => frames.shift()!(time);

const mockReducedMotion = (reduce: boolean) =>
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: reduce })));

describe('<RibbonWander />', () => {
  let bg: HTMLDivElement;

  beforeEach(() => {
    frames.length = 0;
    vi.stubGlobal('requestAnimationFrame', vi.fn((cb: FrameRequestCallback) => frames.push(cb)));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    bg = document.createElement('div');
    bg.className = 'page-bg';
    document.body.appendChild(bg);
  });

  afterEach(() => {
    bg.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders nothing visible', () => {
    mockReducedMotion(false);
    const { container } = render(<RibbonWander />);
    expect(container).toBeEmptyDOMElement();
  });

  it('moves the ribbon positions every frame within their bounds', () => {
    mockReducedMotion(false);
    render(<RibbonWander />);

    for (let t = 16; t < 16 * 2000; t += 16) runFrame(t);

    for (const v of ['--r1x', '--r1y', '--r2x', '--r2y', '--r3x', '--r3y']) {
      const value = parseFloat(bg.style.getPropertyValue(v));
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
    const r1x = parseFloat(bg.style.getPropertyValue('--r1x'));
    expect(r1x).toBeLessThanOrEqual(70);
  });

  it('bounces off the edges', () => {
    mockReducedMotion(false);
    // always accelerate hard in the positive direction so the walkers hit the max bounds
    vi.spyOn(Math, 'random').mockReturnValue(1);
    render(<RibbonWander />);

    for (let t = 50; t < 50 * 400; t += 50) runFrame(t);

    expect(parseFloat(bg.style.getPropertyValue('--r2x'))).toBeLessThanOrEqual(100);
    expect(parseFloat(bg.style.getPropertyValue('--r1y'))).toBeLessThanOrEqual(60);
  });

  it('stops animating on unmount', () => {
    mockReducedMotion(false);
    const { unmount } = render(<RibbonWander />);
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it('respects prefers-reduced-motion', () => {
    mockReducedMotion(true);
    render(<RibbonWander />);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('does nothing when the page background is missing', () => {
    mockReducedMotion(false);
    bg.remove();
    render(<RibbonWander />);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('still animates where matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined);
    render(<RibbonWander />);
    expect(requestAnimationFrame).toHaveBeenCalled();
  });
});
