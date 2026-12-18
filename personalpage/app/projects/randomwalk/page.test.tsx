import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import RandomWalkPage from './page';

const fakeContext = () => ({
  beginPath: vi.fn(),
  arc: vi.fn(),
  rect: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  closePath: vi.fn(),
  fill: vi.fn(),
  stroke: vi.fn(),
  clearRect: vi.fn(),
  fillRect: vi.fn(),
  drawImage: vi.fn(),
  fillStyle: '',
  strokeStyle: '',
  lineWidth: 0,
});

let ctx: ReturnType<typeof fakeContext>;
let tempCtx: ReturnType<typeof fakeContext>;

const canvas = () => document.querySelector('canvas')!;
const slider = (heading: string) =>
  screen.getByRole('heading', { name: heading }).parentElement!.querySelector('input')!;
const step = () => act(() => vi.advanceTimersByTime(100)); // default speed is 100ms

describe('Abstractify (random walk) page', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    ctx = fakeContext();
    tempCtx = fakeContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
      return (this.isConnected ? ctx : tempCtx) as unknown as CanvasRenderingContext2D;
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders the canvas, a link home, and the controls', () => {
    render(<RandomWalkPage />);
    expect(canvas()).toHaveAttribute('width', '1000');
    expect(screen.getByRole('link', { name: 'Abstractify' })).toHaveAttribute('href', '/');
    for (const name of ['Start', 'Stop', 'Clear', 'Download']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('draws nothing until started, then one shape per tick', () => {
    render(<RandomWalkPage />);
    step();
    expect(ctx.fill).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    step();
    step();

    expect(ctx.arc).toHaveBeenCalledTimes(2); // circle is the default shape
    expect(ctx.fill).toHaveBeenCalledTimes(2);
    expect(ctx.fillStyle).toMatch(/^rgb\(\d+,\d+,\d+\)$/);
  });

  it('stops drawing when stopped', () => {
    render(<RandomWalkPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    step();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    step();
    step();
    expect(ctx.fill).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Square', 'rect'],
    ['Rectangle', 'rect'],
    ['Triangle', 'lineTo'],
  ] as const)('draws a %s when that shape is picked', (label, method) => {
    render(<RandomWalkPage />);
    const button = screen.getByRole('button', { name: label });

    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Circle' })).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    step();
    expect(ctx[method]).toHaveBeenCalled();
    expect(ctx.arc).not.toHaveBeenCalled();
  });

  it('draws rectangles half as tall as squares', () => {
    render(<RandomWalkPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Rectangle' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    step();
    const [, , w, h] = ctx.rect.mock.calls[0];
    expect(h).toBe(w / 2);
  });

  it('outlines shapes in hollow mode using the chosen line width', () => {
    render(<RandomWalkPage />);
    fireEvent.click(screen.getByLabelText('Hollow'));
    fireEvent.change(slider('Line Width'), { target: { value: '7' } });
    expect(screen.getByText('7px')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    step();

    expect(ctx.stroke).toHaveBeenCalled();
    expect(ctx.fill).not.toHaveBeenCalled();
    expect(ctx.lineWidth).toBe(7);
    expect(ctx.strokeStyle).toMatch(/^rgb\(/);
  });

  it('groups the radio buttons so each group has one choice', () => {
    render(<RandomWalkPage />);
    expect(screen.getByLabelText('Solid')).toHaveAttribute('name', 'fullness');
    expect(screen.getByLabelText('Right')).toHaveAttribute('name', 'angle');
    fireEvent.click(screen.getByLabelText('Right'));
    expect(screen.getByLabelText('Right')).toBeChecked();
    expect(screen.getByLabelText('Random')).not.toBeChecked();
    fireEvent.click(screen.getByLabelText('Solid'));
    expect(screen.getByLabelText('Solid')).toBeChecked();
  });

  it('moves along right angles only in right-angle mode', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.3); // angle 90°, distance 30
    render(<RandomWalkPage />);
    fireEvent.click(screen.getByLabelText('Right'));
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    step();

    const [x, y] = ctx.arc.mock.calls[0];
    expect(x).toBeCloseTo(500);
    expect(y).toBeCloseTo(430);
  });

  it('applies the size and distance sliders', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0); // angle 0: move right
    render(<RandomWalkPage />);
    fireEvent.change(slider('Shape Size'), { target: { value: '80' } });
    fireEvent.change(slider('Movement Distance'), { target: { value: '50' } });
    expect(screen.getByText('80px')).toBeInTheDocument();
    expect(screen.getByText('50px')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    step();

    expect(ctx.arc.mock.calls[0]).toEqual([550, 400, 40, 0, 2 * Math.PI]);
  });

  it('maps the speed slider to a tick interval (right is faster)', () => {
    render(<RandomWalkPage />);
    fireEvent.change(slider('Speed'), { target: { value: '100' } });
    expect(screen.getByText('10ms')).toBeInTheDocument();
    fireEvent.change(slider('Speed'), { target: { value: '0' } });
    expect(screen.getByText('500ms')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => vi.advanceTimersByTime(499));
    expect(ctx.arc).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(ctx.arc).toHaveBeenCalledTimes(1);
  });

  it('changes the background color', () => {
    render(<RandomWalkPage />);
    const picker = screen.getByRole('heading', { name: 'Background Color' }).parentElement!.querySelector('input')!;
    fireEvent.input(picker, { target: { value: '#123456' } });
    expect(canvas().parentElement).toHaveStyle({ backgroundColor: '#123456' });
  });

  it('clears the canvas and restarts the walk from the center', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<RandomWalkPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    step();
    step();
    expect(ctx.arc.mock.calls[1][0]).toBe(560);

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    act(() => vi.advanceTimersByTime(0));
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 1000, 800);

    step();
    expect(ctx.arc.mock.calls[2][0]).toBe(530);
  });

  it('downloads a PNG with the background color baked in', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAA');
    render(<RandomWalkPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Download' }));

    expect(tempCtx.fillStyle).toBe('#ffffff');
    expect(tempCtx.fillRect).toHaveBeenCalledWith(0, 0, 1000, 800);
    expect(tempCtx.drawImage).toHaveBeenCalledWith(canvas(), 0, 0);
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('random-walk.png');
    expect(link.href).toBe('data:image/png;base64,AAA');
  });

  it('skips drawing and downloading when the canvas has no 2D context', () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<RandomWalkPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    step();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(click).not.toHaveBeenCalled();
  });
});
