// Server-side check that a soup string is one our generator could have produced.
// This is what stops /api/recipe from being used as a free, general-purpose ChatGPT endpoint.
import { ingredients, toppings, description } from './soupData';

export const MAX_SOUP_LENGTH = 1500;
const MAX_INGREDIENTS = 24;

const PREFIX = 'You should make \n\n';
const MIDDLE = ' soup with ';
const SUFFIX = ' on top!';

const allIngredients = new Set(Object.values(ingredients).flat());
const toppingSet = new Set(toppings);

export const isValidSoup = (soup: unknown): soup is string => {
  if (typeof soup !== 'string' || soup.length > MAX_SOUP_LENGTH) return false;
  if (!soup.startsWith(PREFIX) || !soup.endsWith(SUFFIX)) return false;

  const body = soup.slice(PREFIX.length, soup.length - SUFFIX.length);
  const middleAt = body.lastIndexOf(MIDDLE);
  if (middleAt === -1) return false;

  const topping = body.slice(middleAt + MIDDLE.length);
  if (!toppingSet.has(topping)) return false;

  // "<Character>'s <Adjective> <ingredient list>"
  const head = body.slice(0, middleAt);
  const character = description.characters.find((c) => head.startsWith(`${c}'s `));
  if (!character) return false;
  const afterCharacter = head.slice(character.length + 3);
  const adjective = description.adjectives.find((a) => afterCharacter.startsWith(`${a} `));
  if (!adjective) return false;

  const list = afterCharacter.slice(adjective.length + 1).split(', ');
  if (list.length > MAX_INGREDIENTS || new Set(list).size !== list.length) return false;
  return list.every((item) => allIngredients.has(item));
};
