import type { Recipe } from "./recipes";

/** The 14 allergens UK food law says must be highlighted. */
export type Allergen =
  | "Celery"
  | "Gluten"
  | "Crustaceans"
  | "Eggs"
  | "Fish"
  | "Lupin"
  | "Milk"
  | "Molluscs"
  | "Mustard"
  | "Tree nuts"
  | "Peanuts"
  | "Sesame"
  | "Soya"
  | "Sulphites";

export const ALLERGEN_ORDER: Allergen[] = [
  "Milk",
  "Eggs",
  "Gluten",
  "Tree nuts",
  "Peanuts",
  "Sesame",
  "Soya",
  "Fish",
  "Crustaceans",
  "Molluscs",
  "Celery",
  "Mustard",
  "Sulphites",
  "Lupin",
];

/** Words that look like an allergen but aren't (checked first and blanked out). */
const NOT_ALLERGENS = [
  /coconut milk/g,
  /coconut yoghurt/g,
  /oat milk/g,
  /almond milk/g,
  /soya milk/g,
  /plant milk/g,
  /dairy-free/g,
  /butternut/g,
  /nutmeg/g,
  /coconut/g,
  /cornflour/g,
  /gram flour/g,
  /rice noodles/g,
  /gluten-free/g,
  /eggplant/g,
  /butter beans?/g,
];

const RULES: [Allergen, RegExp][] = [
  ["Peanuts", /peanut/],
  ["Tree nuts", /\b(almonds?|walnuts?|cashews?|pecans?|hazelnuts?|pistachios?|brazil nuts?|macadamias?|mixed nuts|nuts|pesto|marzipan|praline)\b/],
  ["Milk", /\b(milk|butter|buttery|cheese|cheddar|feta|mozzarella|parmesan|halloumi|yoghurt|yogurt|cream|crème fraîche|creme fraiche|ghee|paneer|ricotta|mascarpone|chocolate|milkshake|lassi|pesto|marshmallows?)\b/],
  ["Eggs", /\b(eggs?|mayo|mayonnaise|egg noodles)\b/],
  ["Gluten", /\b(flour|self-raising|bread|breadcrumbs|toast|toastie|soldiers|pittas?|pitta chips|wraps?|tortillas?|pasta|spaghetti|penne|fusilli|lasagne|noodles|couscous|barley|bulgur|spelt|semolina|oats|oatcakes|oat|porridge|granola|muesli|rye|crackers?|crispbreads?|water biscuits|biscuits?|pastry|naan|scones?|sourdough|flatbread|rolls?|bagels?|muffins|worcestershire|soy sauce|suet|gravy granules|sausages?|beer|ale)\b/],
  ["Fish", /\b(salmon|mackerel|tuna|cod|haddock|fish|anchov(y|ies)|sardines?|trout|pollock|worcestershire)\b/],
  ["Crustaceans", /\b(prawns?|shrimps?|crab|lobster|crayfish)\b/],
  ["Molluscs", /\b(mussels?|squid|oysters?|scallops?|clams?)\b/],
  ["Sesame", /\b(sesame|tahini|hummus|houmous)\b/],
  ["Soya", /\b(soy|soya|tofu|edamame|miso|tempeh)\b/],
  ["Celery", /\b(celery|celeriac)\b/],
  ["Mustard", /\b(mustard|dijon)\b/],
  ["Sulphites", /\b(dried apricots?|wine|sausages?)\b/],
  ["Lupin", /\blupin/],
];

const OPTIONAL = /\b(optional|to serve|to dust|to drizzle|to finish|if you like)\b/i;

function allergensIn(text: string): Set<Allergen> {
  let t = text.toLowerCase();
  // Nut butters aren't dairy.
  t = t.replace(/peanut butter/g, "peanut").replace(/(almond|cashew|hazelnut|nut) butter/g, "nuts");
  for (const re of NOT_ALLERGENS) t = t.replace(re, " ");
  const found = new Set<Allergen>();
  for (const [name, re] of RULES) if (re.test(t)) found.add(name);
  return found;
}

export interface RecipeAllergens {
  /** In the main ingredients. */
  contains: Allergen[];
  /** Only in optional extras or serving suggestions. */
  optional: Allergen[];
}

/** Works out the UK allergens in a recipe from its ingredient list. */
export function getAllergens(recipe: Recipe): RecipeAllergens {
  const main = new Set<Allergen>();
  const extra = new Set<Allergen>();
  for (const line of recipe.ingredients) {
    const target = OPTIONAL.test(line) ? extra : main;
    allergensIn(line).forEach((a) => target.add(a));
  }
  for (const a of recipe.allergens ?? []) main.add(a);
  for (const a of recipe.notAllergens ?? []) {
    main.delete(a);
    extra.delete(a);
  }
  return {
    contains: ALLERGEN_ORDER.filter((a) => main.has(a)),
    optional: ALLERGEN_ORDER.filter((a) => extra.has(a) && !main.has(a)),
  };
}
