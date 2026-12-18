import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Soup, { splitSoup } from './Soup';

const SOUP = "You should make \n\nNewman's Zesty crab, kale soup with pesto on top!";

describe('splitSoup', () => {
  it('separates the lead from the name', () => {
    expect(splitSoup(SOUP)).toEqual({ lead: 'You should make', name: "Newman's Zesty crab, kale soup with pesto on top!" });
  });

  it('leaves strings without the lead alone', () => {
    expect(splitSoup('  plain soup ')).toEqual({ lead: '', name: 'plain soup' });
  });
});

describe('<Soup />', () => {
  it('shows the soup name as a heading under the lead', () => {
    render(<Soup generatedSoup={SOUP} onGenerateRecipe={() => {}} />);
    expect(screen.getByText('You should make')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: "Newman's Zesty crab, kale soup with pesto on top!" })).toBeInTheDocument();
  });

  it('omits the lead when there is none', () => {
    render(<Soup generatedSoup="plain soup" onGenerateRecipe={() => {}} />);
    expect(screen.queryByText('You should make')).not.toBeInTheDocument();
  });

  it('calls onGenerateRecipe when the button is clicked', () => {
    const onGenerateRecipe = vi.fn();
    render(<Soup generatedSoup={SOUP} onGenerateRecipe={onGenerateRecipe} />);

    fireEvent.click(screen.getByRole('button', { name: 'Get the recipe' }));

    expect(onGenerateRecipe).toHaveBeenCalledTimes(1);
  });

  it('disables the button while a recipe is loading so it cannot fire duplicate requests', () => {
    const onGenerateRecipe = vi.fn();
    render(<Soup generatedSoup={SOUP} onGenerateRecipe={onGenerateRecipe} isLoading />);

    const button = screen.getByRole('button', { name: 'Cooking...' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    expect(onGenerateRecipe).not.toHaveBeenCalled();
  });
});
