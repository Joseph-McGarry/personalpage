// Random soup generator. The vocabulary lives in soupData.ts so the server can validate against it.
import { ingredients, toppings, description, type Ingredients } from './soupData';

export interface Modes {
  seafoodMode: boolean;
  veggieMode: boolean;
  bizarroMode: boolean;
}

export const DEFAULT_MODES: Modes = { seafoodMode: false, veggieMode: false, bizarroMode: false };

// Bizarro mode piles on extra ingredients, but keeps the soup short enough to read (and to send to the API).
export const MAX_BIZARRO_PER_CATEGORY = 3;

type Category = keyof Ingredients;

const NORMAL_CATEGORIES: Category[] = ['protein', 'veggie', 'veggie2', 'legumes', 'carb', 'spice'];

const pick = <T,>(list: readonly T[], rand: () => number): T => list[Math.floor(rand() * list.length)];

// Chooses `count` distinct items without the retry loop a naive "pick until unique" needs.
const pickUnique = (list: readonly string[], count: number, rand: () => number): string[] => {
  const pool = [...list];
  const picked: string[] = [];
  while (picked.length < count && pool.length > 0) {
    picked.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  }
  return picked;
};

export const categoriesFor = ({ seafoodMode, veggieMode }: Modes): Category[] => {
  const base = [...NORMAL_CATEGORIES];
  // Seafood wins when both are on; the UI keeps them mutually exclusive, this is the backstop.
  if (seafoodMode) base[0] = 'seafood';
  else if (veggieMode) base[0] = 'vegetarian';
  return base;
};

export const createSoup = (modes: Modes, rand: () => number = Math.random): string => {
  const chosen: string[] = [];

  for (const category of categoriesFor(modes)) {
    const options = ingredients[category];
    if (modes.bizarroMode) {
      const max = Math.min(MAX_BIZARRO_PER_CATEGORY, options.length);
      chosen.push(...pickUnique(options, 1 + Math.floor(rand() * max), rand));
    } else {
      chosen.push(pick(options, rand));
    }
  }

  const person = pick(description.characters, rand);
  const adjective = pick(description.adjectives, rand);
  const topping = pick(toppings, rand);

  return `You should make \n\n${person}'s ${adjective} ${chosen.join(', ')} soup with ${topping} on top!`;
};
