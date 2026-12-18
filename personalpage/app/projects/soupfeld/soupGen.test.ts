import { describe, it, expect, afterEach, vi } from 'vitest';
import { createSoup, categoriesFor, DEFAULT_MODES, MAX_BIZARRO_PER_CATEGORY, type Modes } from './soupGen';
import { isValidSoup } from './soupValidate';
import { ingredients } from './soupData';

const off = DEFAULT_MODES;

// "You should make \n\n<Person>'s <Adjective> <a, b, c> soup with <topping> on top!"
const SOUP_PATTERN = /^You should make \n\n(.+)'s (\w+) (.+) soup with (.+) on top!$/;

const ingredientsOf = (soup: string): string[] => {
  const match = soup.match(SOUP_PATTERN);
  if (!match) throw new Error(`Unexpected soup format: ${soup}`);
  return match[3].split(', ');
};

const allModes: Modes[] = [false, true].flatMap((seafoodMode) =>
  [false, true].flatMap((veggieMode) =>
    [false, true].map((bizarroMode) => ({ seafoodMode, veggieMode, bizarroMode })),
  ),
);

describe('createSoup', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns a soup in the expected sentence format', () => {
    expect(createSoup(off)).toMatch(SOUP_PATTERN);
  });

  it('picks exactly one ingredient per category in normal mode', () => {
    for (let i = 0; i < 50; i++) {
      expect(ingredientsOf(createSoup(off))).toHaveLength(6);
    }
  });

  it('uses the first entry of each list when Math.random returns 0', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(createSoup(off)).toBe(
      "You should make \n\nKramer's Hearty chicken, onions, green beans, black beans, rice, thyme soup with parmesan cheese on top!"
    );
  });

  it('accepts an injected random source', () => {
    expect(createSoup(off, () => 0)).toContain("Kramer's Hearty chicken");
    // just below 1 picks the last entry of every list
    expect(createSoup(off, () => 0.9999)).toMatch(/^You should make \n\nKenny Roaster's Gourmet venison/);
  });

  it('uses seafood instead of meat in seafood mode', () => {
    const [protein] = ingredientsOf(createSoup({ ...off, seafoodMode: true }, () => 0));
    expect(protein).toBe('lobster');
  });

  it('uses a vegetarian protein in veggie mode', () => {
    const [protein] = ingredientsOf(createSoup({ ...off, veggieMode: true }, () => 0));
    expect(protein).toBe('tofu');
  });

  it('never includes meat in veggie mode', () => {
    for (let i = 0; i < 200; i++) {
      const soup = ingredientsOf(createSoup({ ...off, veggieMode: true, bizarroMode: i % 2 === 0 }));
      for (const item of soup) {
        expect(ingredients.protein).not.toContain(item);
        expect(ingredients.seafood).not.toContain(item);
      }
    }
  });

  it('gives seafood mode priority when seafood and veggie are both on', () => {
    expect(categoriesFor({ ...off, seafoodMode: true, veggieMode: true })[0]).toBe('seafood');
  });

  it('never repeats an ingredient in bizarro mode', () => {
    for (let i = 0; i < 100; i++) {
      const items = ingredientsOf(createSoup({ ...off, bizarroMode: true }));
      expect(new Set(items).size).toBe(items.length);
    }
  });

  it(`caps bizarro mode at ${MAX_BIZARRO_PER_CATEGORY} per category so the soup stays readable`, () => {
    // just below 1 asks for the maximum count every time
    const items = ingredientsOf(createSoup({ ...off, bizarroMode: true }, () => 0.9999));
    expect(items).toHaveLength(6 * MAX_BIZARRO_PER_CATEGORY);
    for (let i = 0; i < 200; i++) {
      const n = ingredientsOf(createSoup({ ...off, bizarroMode: true })).length;
      expect(n).toBeGreaterThanOrEqual(6);
      expect(n).toBeLessThanOrEqual(6 * MAX_BIZARRO_PER_CATEGORY);
    }
  });

  it.each(allModes)('always produces a soup the server will accept (%o)', (modes) => {
    for (let i = 0; i < 300; i++) {
      const soup = createSoup(modes);
      expect(isValidSoup(soup), soup).toBe(true);
    }
  });
});
