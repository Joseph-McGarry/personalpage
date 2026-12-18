// Ingredient, character, and topping vocabulary for Soupfeld.
// Shared by the generator (client) and the /api/recipe validator (server).

export interface Ingredients {
  protein: string[];
  vegetarian: string[];
  seafood: string[];
  veggie: string[];
  veggie2: string[];
  legumes: string[];
  carb: string[];
  spice: string[];
}

export interface Description {
  characters: string[];
  adjectives: string[];
}

export const ingredients: Ingredients = {
  protein: [
    "chicken", "bacon", "steak", "ham", "lamb", "turkey", "sausage",
    "ground beef", "italian sausage", "chorizo", "ground pork", "duck",
    "pork belly", "veal", "goat", "venison"
  ],
  vegetarian: ["tofu", "tempeh", "seitan"],
  seafood: [
    "lobster", "clams", "crab", "cod", "sea bass", "halibut", "red snapper",
    "shrimp", "scallops", "tilapia", "salmon", "mussels", "trout", "oysters", "octopus"
  ],
  veggie: [
    "onions", "celery", "leeks", "shallots", "roma tomatoes", "carrots",
    "mushrooms", "squash", "beets", "jalapenos", "bell pepper", "corn",
    "parsnips", "turnips", "zucchini", "eggplant", "artichoke hearts", "fennel"
  ],
  veggie2: [
    "green beans", "kale", "spinach", "broccoli", "asparagus", "green peas",
    "green cabbage", "red cabbage", "brussels sprouts", "bok choy", "arugula",
    "collard greens", "mustard greens", "watercress"
  ],
  legumes: [
    "black beans", "pinto beans", "white beans", "lentils", "quinoa",
    "garbanzo beans", "edamame", "kidney beans", "navy beans", "split peas"
  ],
  carb: [
    "rice", "pasta", "couscous", "sweet potato", "potato", "chickpeas",
    "farro", "orzo", "barley", "gnocchi", "polenta", "millet"
  ],
  spice: [
    "thyme", "rosemary", "cayenne", "cinnamon", "ginger", "lemon", "garlic",
    "bay leaf", "sage", "oregano", "basil", "parsley", "paprika", "coriander",
    "dill", "fennel seeds", "turmeric", "chili powder", "cumin"
  ]
};

export const toppings: string[] = [
  "parmesan cheese", "parsley", "chives", "greek yogurt", "crackers",
  "herb croutons", "sour cream", "crumbled tortilla chips", "feta crumbles",
  "cheddar cheese", "gorgonzola", "pesto", "bacon bits", "avocado slices",
  "fried onions", "fresh cilantro", "toasted sesame seeds"
];

export const description: Description = {
  characters: [
    "Kramer", "Jerry", "George", "Elaine", "Puddy", "Newman", "Frank Costanza",
    "Estelle Costanza", "J. Peterman", "Uncle Leo", "Monk", "Steinbrenner",
    "Susan", "Mr. Lippman", "Mickey", "Jackie", "Lloyd Braun", "Babu Bhatt",
    "Morty Seinfeld", "Helen Seinfeld", "Mr. Wilhelm", "Mr. Pitt", "The Soup Nazi",
    "Dr. Tim Whatley", "Bob Sacamano", "Crazy Joe Davola", "The Maestro",
    "Sue Ellen Mischke", "Mr. Kruger", "Mulva", "Kenny Roaster"
  ],
  adjectives: [
    "Hearty", "Flavorful", "Savory", "Rich", "Spicy", "Creamy", "Nutritious",
    "Homemade", "Wholesome", "Comforting", "Zesty", "Delicious", "Yummy",
    "Satisfying", "Refreshing", "Robust", "Mouthwatering", "Aromatic", "Tasty",
    "Delectable", "Scrumptious", "Exquisite", "Sultry", "Invigorating",
    "Ambrosial", "Luscious", "Divine", "Opulent", "Sensational", "Decadent",
    "Enticing", "Palatable", "Irresistible", "Tantalizing", "Gourmet"
  ]
};

