import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import html2canvas from 'html2canvas';
import Tessellator from './page';

vi.mock('html2canvas', () => ({ default: vi.fn() }));

const CELL = 50;
const GREEN = 'rgb(51, 255, 51)'; // default #33FF33
const RED = 'rgb(255, 0, 0)';

const fakeContext = () => ({
  save: vi.fn(),
  restore: vi.fn(),
  translate: vi.fn(),
  rotate: vi.fn(),
  drawImage: vi.fn(),
  fillRect: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  closePath: vi.fn(),
  fill: vi.fn(),
  fillStyle: '',
  imageSmoothingEnabled: true,
});

let main: ReturnType<typeof fakeContext>;
let offscreen: ReturnType<typeof fakeContext>;

const cell = (row: number, col: number) =>
  document.querySelector<HTMLElement>(`[data-row="${row}"][data-col="${col}"]`)!;
const grid = () => document.getElementById('main-table')!;
const tessCanvas = () => document.querySelector<HTMLCanvasElement>('#tessellation-container canvas')!;
const pointAt = (row: number, col: number) => ({ clientX: col * CELL + 25, clientY: row * CELL + 25 });

// jsdom has no layout: route elementFromPoint to whichever cell we say is under the pointer.
const pointerOver = (row: number, col: number) => {
  const target = cell(row, col);
  vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
    left: col * CELL, top: row * CELL, width: CELL, height: CELL,
  } as DOMRect);
  document.elementFromPoint = vi.fn(() => target);
};

const press = (row: number, col: number) => {
  pointerOver(row, col);
  fireEvent.mouseDown(grid(), pointAt(row, col));
};
const release = () => fireEvent.mouseUp(grid());
const flush = () => act(() => vi.runAllTimers());
const click = (row: number, col: number) => {
  press(row, col);
  flush();
  release();
};
const colorOf = (row: number, col: number) => cell(row, col).style.backgroundColor;

const clickCanvas = (row: number, col: number) => {
  vi.spyOn(tessCanvas(), 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0 } as DOMRect);
  fireEvent.click(tessCanvas(), pointAt(row, col));
};
// rotation (radians) drawn for each cell on the last full redraw, row-major
const lastRotations = (cells: number) => main.rotate.mock.calls.slice(-cells).map(([r]) => Math.round((r * 180) / Math.PI));

describe('<Tessellator /> painting and tessellation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    main = fakeContext();
    offscreen = fakeContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
      return (this.isConnected ? main : offscreen) as unknown as CanvasRenderingContext2D;
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders a 5x5 grid with a link home', () => {
    render(<Tessellator />);
    expect(document.querySelectorAll('[data-row]')).toHaveLength(25);
    expect(screen.getByRole('link', { name: 'Tessellator' })).toHaveAttribute('href', '/');
  });

  it('gives the action buttons a shared class, not a duplicated id', () => {
    render(<Tessellator />);
    expect(document.querySelectorAll('#tess-button')).toHaveLength(0);
    expect(document.querySelectorAll('.tess-button')).toHaveLength(3);
  });

  it('toggles a square on and off with clicks', () => {
    render(<Tessellator />);
    click(1, 1);
    expect(colorOf(1, 1)).toBe(GREEN);
    click(1, 1);
    expect(colorOf(1, 1)).toBe('white');
  });

  it('paints with the chosen color', () => {
    render(<Tessellator />);
    fireEvent.input(screen.getByLabelText('Select Color:'), { target: { value: '#ff0000' } });
    click(0, 0);
    expect(colorOf(0, 0)).toBe(RED);
  });

  it('paints every new cell the pointer drags across, once each', () => {
    render(<Tessellator />);
    press(0, 0);
    pointerOver(0, 1);
    fireEvent.mouseMove(grid(), pointAt(0, 1));
    fireEvent.mouseMove(grid(), pointAt(0, 1)); // same cell again: no flip back
    pointerOver(0, 2);
    fireEvent.mouseMove(grid(), pointAt(0, 2));
    flush(); // the pending click toggle must not fire after a drag
    release();

    expect([colorOf(0, 0), colorOf(0, 1), colorOf(0, 2)]).toEqual(['white', GREEN, GREEN]);
  });

  it('ignores movement when the button is not held', () => {
    render(<Tessellator />);
    pointerOver(2, 2);
    fireEvent.mouseMove(grid(), pointAt(2, 2));
    expect(colorOf(2, 2)).toBe('white');
  });

  it('stops painting when the pointer leaves the grid', () => {
    render(<Tessellator />);
    press(0, 0);
    fireEvent.mouseLeave(grid());
    pointerOver(0, 1);
    fireEvent.mouseMove(grid(), pointAt(0, 1));
    flush();
    expect(colorOf(0, 1)).toBe('white');
    expect(colorOf(0, 0)).toBe('white');
  });

  it('ignores presses and drags that land outside any cell', () => {
    render(<Tessellator />);
    document.elementFromPoint = vi.fn(() => document.body);
    fireEvent.mouseDown(grid(), { clientX: 999, clientY: 999 });
    flush();
    press(0, 0);
    document.elementFromPoint = vi.fn(() => null);
    fireEvent.mouseMove(grid(), { clientX: 999, clientY: 999 });
    release();
    expect(document.querySelectorAll('[data-row]')).toHaveLength(25);
  });

  it('supports touch painting', () => {
    render(<Tessellator />);
    pointerOver(3, 3);
    fireEvent.touchStart(grid(), { touches: [pointAt(3, 3)] });
    pointerOver(3, 4);
    fireEvent.touchMove(grid(), { touches: [pointAt(3, 4)] });
    fireEvent.touchEnd(grid());
    flush();
    expect(colorOf(3, 4)).toBe(GREEN);
  });

  it('recolors every cell of the same color in "Change All Same Color" mode', () => {
    render(<Tessellator />);
    click(0, 0);
    click(4, 4);
    fireEvent.click(screen.getByLabelText('Change All Same Color'));
    fireEvent.input(screen.getByLabelText('Select Color:'), { target: { value: '#ff0000' } });

    press(0, 0);
    pointerOver(1, 1);
    fireEvent.mouseMove(grid(), pointAt(1, 1)); // dragging does nothing in this mode
    release();

    expect([colorOf(0, 0), colorOf(4, 4), colorOf(1, 1)]).toEqual([RED, RED, 'white']);
  });

  it('recolors matching triangles only in triangle mode', () => {
    render(<Tessellator />);
    fireEvent.click(screen.getByLabelText('Triangle Mode'));
    click(0, 0); // the center of a '/' cell lands on one triangle -> green
    fireEvent.click(screen.getByLabelText('Change All Same Color'));
    fireEvent.input(screen.getByLabelText('Select Color:'), { target: { value: '#ff0000' } });

    press(0, 0);

    const tris = Array.from(cell(0, 0).querySelectorAll<HTMLElement>('.triangle')).map((t) => t.style.backgroundColor);
    // the painted triangle turned red, its untouched neighbor stayed white
    expect([...tris].sort()).toEqual([RED, 'white'].sort());
  });

  it('resizes the grid with the row and column sliders', () => {
    render(<Tessellator />);
    fireEvent.change(screen.getByLabelText('Rows:'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Columns:'), { target: { value: '7' } });
    expect(document.querySelectorAll('[data-row]')).toHaveLength(21);
    expect(grid().style.gridTemplateColumns).toBe('repeat(7, 50px)');
    expect(tessCanvas().style.width).toBe('350px');
  });

  it('draws one rotated copy of the motif per cell', () => {
    render(<Tessellator />);
    expect(main.fillRect).toHaveBeenCalledWith(0, 0, 250, 250);
    expect(main.drawImage).toHaveBeenCalledTimes(25);
    expect(lastRotations(25).every((r) => r === 0)).toBe(true);
  });

  it('draws painted squares into the motif', () => {
    render(<Tessellator />);
    click(0, 0);
    expect(offscreen.fillRect).toHaveBeenCalledWith(0, 0, 10, 10);
  });

  it('draws triangles into the motif in triangle mode', () => {
    render(<Tessellator />);
    fireEvent.click(screen.getByLabelText('Triangle Mode'));
    expect(offscreen.moveTo).toHaveBeenCalled();
    expect(offscreen.fill).toHaveBeenCalledTimes(50); // two triangles per cell
  });

  it('rotates a single box, a column, or a row when the tessellation is clicked', () => {
    render(<Tessellator />);

    clickCanvas(1, 2);
    expect(lastRotations(25)[1 * 5 + 2]).toBe(90);

    fireEvent.click(screen.getByLabelText('Rotate Column'));
    clickCanvas(0, 0);
    const afterColumn = lastRotations(25);
    expect([0, 1, 2, 3, 4].map((r) => afterColumn[r * 5])).toEqual([90, 90, 90, 90, 90]);

    fireEvent.click(screen.getByLabelText('Rotate Row'));
    clickCanvas(4, 0);
    expect(lastRotations(25).slice(20)).toEqual([180, 90, 90, 90, 90]);

    fireEvent.click(screen.getByLabelText('Rotate Box'));
    clickCanvas(1, 2);
    expect(lastRotations(25)[1 * 5 + 2]).toBe(180);
  });

  it('wraps rotation back to 0 after four turns', () => {
    render(<Tessellator />);
    for (let i = 0; i < 4; i++) clickCanvas(0, 0);
    expect(lastRotations(25)[0]).toBe(0);
  });

  it('ignores clicks outside the tessellation', () => {
    render(<Tessellator />);
    const before = main.rotate.mock.calls.length;
    vi.spyOn(tessCanvas(), 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0 } as DOMRect);
    fireEvent.click(tessCanvas(), { clientX: 999, clientY: 10 });
    fireEvent.click(tessCanvas(), { clientX: -5, clientY: 10 });
    expect(main.rotate.mock.calls.length).toBe(before);
  });

  it('resets all rotations', () => {
    render(<Tessellator />);
    clickCanvas(0, 0);
    clickCanvas(3, 3);
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(lastRotations(25).every((r) => r === 0)).toBe(true);
  });

  it('clears paint and rotations', () => {
    render(<Tessellator />);
    click(0, 0);
    clickCanvas(0, 0);
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(colorOf(0, 0)).toBe('white');
    expect(lastRotations(25)[0]).toBe(0);
  });

  it('downloads the tessellation as a PNG', async () => {
    const linkClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.mocked(html2canvas).mockResolvedValue({ toDataURL: () => 'data:image/png;base64,TESS' } as HTMLCanvasElement);
    render(<Tessellator />);

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Download' })));

    expect(html2canvas).toHaveBeenCalledWith(tessCanvas());
    const link = linkClick.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('tessellation.png');
    expect(link.href).toBe('data:image/png;base64,TESS');
  });

  it('skips drawing when there is no 2D context for the motif', () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(function (this: HTMLCanvasElement) {
      return (this.isConnected ? main : null) as unknown as CanvasRenderingContext2D;
    });
    render(<Tessellator />);
    expect(main.fillRect).toHaveBeenCalled();
    expect(main.drawImage).not.toHaveBeenCalled();
  });
});
