import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import Generate, { recipeFileName } from './Generate';
import { DEFAULT_MODES } from './soupGen';
import { fetchRecipe, type RecipeResult } from './recipeClient';

vi.mock('./recipeClient', () => ({ fetchRecipe: vi.fn() }));
const fetchRecipeMock = vi.mocked(fetchRecipe);

const players: { play: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn>; currentTime: number }[] = [];

class FakeAudio {
  play = vi.fn(() => Promise.reject(new Error('autoplay blocked')));
  pause = vi.fn();
  currentTime = 0;
  constructor() {
    players.push(this);
  }
}

const deferred = () => {
  let resolve!: (r: RecipeResult) => void;
  const promise = new Promise<RecipeResult>((r) => (resolve = r));
  return { promise, resolve };
};

const makeSoup = () => fireEvent.click(screen.getByRole('button', { name: /make me a soup|another soup/i }));
const askForRecipe = () => fireEvent.click(screen.getByRole('button', { name: 'Get the recipe' }));

describe('recipeFileName', () => {
  it('slugs the soup name', () => {
    expect(recipeFileName("You should make \n\nKramer's Hearty chicken soup with pesto on top!")).toBe(
      'soupfeld-kramer-s-hearty-chicken-soup-with-pesto-on-top.txt',
    );
  });

  it('caps the length without a trailing dash', () => {
    const name = recipeFileName(`You should make \n\n${'ab '.repeat(40)}`);
    expect(name.length).toBeLessThanOrEqual('soupfeld-.txt'.length + 60);
    expect(name).not.toMatch(/-\.txt$/);
  });

  it('falls back when nothing sluggable is left', () => {
    expect(recipeFileName('!!!')).toBe('soupfeld-recipe.txt');
  });
});

describe('<Generate />', () => {
  beforeEach(() => {
    players.length = 0;
    vi.stubGlobal('Audio', FakeAudio);
    fetchRecipeMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('starts with only the soup button', () => {
    render(<Generate modes={DEFAULT_MODES} />);
    expect(screen.getByRole('button', { name: 'Make me a soup' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Get the recipe' })).not.toBeInTheDocument();
  });

  it('makes a soup using the current modes', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<Generate modes={{ ...DEFAULT_MODES, seafoodMode: true }} />);

    makeSoup();

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent("Kramer's Hearty lobster");
    expect(screen.getByRole('button', { name: 'Another soup' })).toBeInTheDocument();
  });

  it('fetches and shows a recipe, playing the theme while it cooks', async () => {
    const pending = deferred();
    fetchRecipeMock.mockReturnValue(pending.promise);
    render(<Generate modes={DEFAULT_MODES} />);
    makeSoup();

    askForRecipe();

    expect(fetchRecipeMock).toHaveBeenCalledWith(expect.stringMatching(/^You should make/), expect.any(AbortSignal));
    expect(screen.getByText('Cooking up your recipe...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cooking...' })).toBeDisabled();
    expect(players[0].play).toHaveBeenCalled();

    await act(async () => pending.resolve({ ok: true, recipe: 'Boil. Stir. Serve.' }));

    expect(screen.getByRole('heading', { name: 'Recipe' })).toBeInTheDocument();
    expect(screen.getByText('Boil. Stir. Serve.')).toBeInTheDocument();
    expect(screen.queryByText('Cooking up your recipe...')).not.toBeInTheDocument();
    expect(players[0].pause).toHaveBeenCalled();
    expect(players[0].currentTime).toBe(0);
  });

  it('shows an error, not a fake recipe, when the request fails', async () => {
    fetchRecipeMock.mockResolvedValue({ ok: false, error: 'No soup for you!' });
    render(<Generate modes={DEFAULT_MODES} />);
    makeSoup();

    await act(async () => askForRecipe());

    expect(screen.getByRole('alert')).toHaveTextContent('No soup for you!');
    expect(screen.queryByRole('heading', { name: 'Recipe' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Download' })).not.toBeInTheDocument();
  });

  it('does not play music when theme music is off', async () => {
    fetchRecipeMock.mockReturnValue(deferred().promise);
    render(<Generate modes={DEFAULT_MODES} />);
    const sound = screen.getByRole('switch', { name: 'Theme music: on' });

    fireEvent.click(sound);
    expect(sound).toHaveAttribute('aria-checked', 'false');
    expect(sound).toHaveTextContent('Theme music: off');

    makeSoup();
    askForRecipe();
    expect(players[0].play).not.toHaveBeenCalled();
  });

  it('drops a recipe that arrives after a new soup was made', async () => {
    const first = deferred();
    fetchRecipeMock.mockReturnValueOnce(first.promise);
    render(<Generate modes={DEFAULT_MODES} />);
    makeSoup();
    askForRecipe();
    const signal = fetchRecipeMock.mock.calls[0][1]!;

    makeSoup();
    expect(signal.aborted).toBe(true);
    expect(screen.getByRole('button', { name: 'Get the recipe' })).toBeEnabled();

    await act(async () => first.resolve({ ok: true, recipe: 'Stale recipe' }));
    expect(screen.queryByText('Stale recipe')).not.toBeInTheDocument();
  });

  it('clears the old recipe when a new soup is made', async () => {
    fetchRecipeMock.mockResolvedValue({ ok: true, recipe: 'Old recipe' });
    render(<Generate modes={DEFAULT_MODES} />);
    makeSoup();
    await act(async () => askForRecipe());
    expect(screen.getByText('Old recipe')).toBeInTheDocument();

    makeSoup();

    expect(screen.queryByText('Old recipe')).not.toBeInTheDocument();
  });

  it('aborts an in-flight request on unmount', () => {
    fetchRecipeMock.mockReturnValue(deferred().promise);
    const { unmount } = render(<Generate modes={DEFAULT_MODES} />);
    makeSoup();
    askForRecipe();
    const signal = fetchRecipeMock.mock.calls[0][1]!;

    unmount();

    expect(signal.aborted).toBe(true);
    expect(players[0].pause).toHaveBeenCalled();
  });

  it('copies the recipe and briefly confirms', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    fetchRecipeMock.mockResolvedValue({ ok: true, recipe: 'Recipe text' });
    render(<Generate modes={DEFAULT_MODES} />);
    makeSoup();
    await act(async () => askForRecipe());

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy' })));

    expect(writeText).toHaveBeenCalledWith('Recipe text');
    expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
  });

  it('explains when copying is not allowed', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    fetchRecipeMock.mockResolvedValue({ ok: true, recipe: 'Recipe text' });
    render(<Generate modes={DEFAULT_MODES} />);
    makeSoup();
    await act(async () => askForRecipe());

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy' })));

    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't copy the recipe");
  });

  it('downloads the soup and recipe as a text file, then frees the URL', async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const createObjectURL = vi.fn(() => 'blob:recipe');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fetchRecipeMock.mockResolvedValue({ ok: true, recipe: 'Recipe text' });
    render(<Generate modes={DEFAULT_MODES} />);
    makeSoup();
    await act(async () => askForRecipe());

    fireEvent.click(screen.getByRole('button', { name: 'Download' }));

    const blob = (createObjectURL.mock.calls[0] as unknown as [Blob])[0];
    expect(await blob.text()).toBe(
      "Kramer's Hearty chicken, onions, green beans, black beans, rice, thyme soup with parmesan cheese on top!\n\nRecipe text\n",
    );
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toMatch(/^soupfeld-kramer-s-hearty-chicken/);
    expect(link.isConnected).toBe(false);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    act(() => vi.runAllTimers());
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:recipe');
  });

  it('ignores a second click while a recipe is cooking', async () => {
    fetchRecipeMock.mockReturnValue(deferred().promise);
    render(<Generate modes={DEFAULT_MODES} />);
    makeSoup();
    askForRecipe();

    // the button is disabled, but guard the handler too
    fireEvent.click(screen.getByRole('button', { name: 'Cooking...' }));

    await waitFor(() => expect(fetchRecipeMock).toHaveBeenCalledTimes(1));
  });
});
