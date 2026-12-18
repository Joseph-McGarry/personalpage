import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SoupfeldPage from './page';

class FakeAudio {
  play = vi.fn(() => Promise.resolve());
  pause = vi.fn();
  currentTime = 0;
}

describe('Soupfeld page', () => {
  beforeEach(() => {
    vi.stubGlobal('Audio', FakeAudio);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the title, the logo, a way back, and the controls', () => {
    render(<SoupfeldPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Vandelay Industries Presents' })).toBeInTheDocument();
    expect(screen.getByAltText('Soupfeld logo')).toHaveAttribute('src', expect.stringContaining('soup2.png'));
    expect(screen.getByRole('link', { name: /back to projects/i })).toHaveAttribute('href', '/#projects');
    expect(screen.getAllByRole('switch')).toHaveLength(4); // 3 modes + theme music
    expect(screen.getByRole('button', { name: 'Make me a soup' })).toBeInTheDocument();
  });

  it('owns the body background while mounted and restores it after', () => {
    const { unmount } = render(<SoupfeldPage />);
    expect(document.body).toHaveClass('soupfeld-body');
    expect(document.body).not.toHaveClass('bizarroMode-checkered');

    fireEvent.click(screen.getByRole('switch', { name: 'Bizarro' }));
    expect(document.body).toHaveClass('bizarroMode-checkered');

    fireEvent.click(screen.getByRole('switch', { name: 'Bizarro' }));
    expect(document.body).not.toHaveClass('bizarroMode-checkered');

    fireEvent.click(screen.getByRole('switch', { name: 'Bizarro' }));
    unmount();
    expect(document.body).not.toHaveClass('soupfeld-body');
    expect(document.body).not.toHaveClass('bizarroMode-checkered');
  });

  it('feeds the chosen modes into the generator', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<SoupfeldPage />);

    fireEvent.click(screen.getByRole('switch', { name: 'Veggie' }));
    fireEvent.click(screen.getByRole('button', { name: 'Make me a soup' }));

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent("Kramer's Hearty tofu");
    vi.restoreAllMocks();
  });
});
