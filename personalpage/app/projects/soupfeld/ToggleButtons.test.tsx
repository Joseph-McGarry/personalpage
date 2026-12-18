import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ToggleButtons, { nextModes } from './ToggleButtons';
import { DEFAULT_MODES } from './soupGen';

describe('nextModes', () => {
  it('flips the chosen mode', () => {
    expect(nextModes(DEFAULT_MODES, 'bizarroMode')).toEqual({ ...DEFAULT_MODES, bizarroMode: true });
    expect(nextModes({ ...DEFAULT_MODES, bizarroMode: true }, 'bizarroMode')).toEqual(DEFAULT_MODES);
  });

  it('turns veggie off when seafood turns on, and vice versa', () => {
    expect(nextModes({ ...DEFAULT_MODES, veggieMode: true }, 'seafoodMode')).toEqual({
      ...DEFAULT_MODES,
      seafoodMode: true,
    });
    expect(nextModes({ ...DEFAULT_MODES, seafoodMode: true }, 'veggieMode')).toEqual({
      ...DEFAULT_MODES,
      veggieMode: true,
    });
  });

  it('leaves the other diet alone when turning one off', () => {
    expect(nextModes({ ...DEFAULT_MODES, seafoodMode: true, bizarroMode: true }, 'seafoodMode')).toEqual({
      ...DEFAULT_MODES,
      bizarroMode: true,
    });
  });

  it('does not mutate its input', () => {
    const modes = { ...DEFAULT_MODES };
    nextModes(modes, 'seafoodMode');
    expect(modes).toEqual(DEFAULT_MODES);
  });
});

describe('<ToggleButtons />', () => {
  it('renders an accessible switch for each mode reflecting the current state', () => {
    render(<ToggleButtons modes={{ ...DEFAULT_MODES, veggieMode: true }} onChange={() => {}} />);

    expect(screen.getByRole('switch', { name: 'Seafood' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('switch', { name: 'Veggie' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('switch', { name: 'Bizarro' })).toHaveAttribute('aria-checked', 'false');
  });

  it('reports the next modes when a switch is clicked', () => {
    const onChange = vi.fn();
    render(<ToggleButtons modes={{ ...DEFAULT_MODES, veggieMode: true }} onChange={onChange} />);

    fireEvent.click(screen.getByRole('switch', { name: 'Seafood' }));

    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_MODES, seafoodMode: true });
  });
});
