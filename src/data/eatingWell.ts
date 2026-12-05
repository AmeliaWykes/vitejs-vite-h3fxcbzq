/** Evidence-based eating for egg and sperm health. Gentle, UK (NHS) based, and never a promise. */

export interface FoodGroup {
  id: string;
  icon: string;
  title: string;
  why: string;
  foods: string[];
  recipeIds: string[];
}

export const EATING_WELL_INTRO =
  "Eggs and sperm take around three months to develop, so steady, everyday habits matter far more than any single meal. There's no magic food, but eating well gives your body a good base for treatment, for both of you.";

export const FOOD_GROUPS: FoodGroup[] = [
  {
    id: "mediterranean",
    icon: "🫒",
    title: "A Mediterranean-style way of eating",
    why: "Research links this overall pattern (lots of vegetables, fruit, wholegrains, beans, fish and olive oil) with better fertility for both partners. It's the pattern that counts, not one ingredient.",
    foods: ["Olive oil", "Vegetables and salad", "Beans and lentils", "Wholegrains", "Fish", "Nuts and seeds"],
    recipeIds: ["lentil-roasted-veg-salad", "chickpea-feta-salad", "salmon-quinoa-greens"],
  },
  {
    id: "folate",
    icon: "🥬",
    title: "Folate and leafy greens",
    why: "The NHS recommends taking a 400 microgram folic acid supplement every day while trying to conceive. Folate-rich foods are a good top-up alongside it, not instead of it.",
    foods: ["Spinach and kale", "Broccoli", "Chickpeas and lentils", "Oranges", "Fortified breakfast cereals"],
    recipeIds: ["red-lentil-spinach-dhal", "green-glow-smoothie", "edamame-chilli-lime", "chickpea-sweet-potato-curry"],
  },
  {
    id: "omega3",
    icon: "🐟",
    title: "Oily fish and omega-3",
    why: "Omega-3 fats are important for healthy cells, including eggs and sperm. Aim for up to two portions of oily fish a week. If you don't eat fish, walnuts, chia and flaxseed have plant omega-3s.",
    foods: ["Salmon", "Mackerel", "Sardines", "Walnuts", "Chia and ground flaxseed"],
    recipeIds: ["salmon-quinoa-greens", "mackerel-pate-rye", "berry-walnut-oats", "yoghurt-berry-seed-pot"],
  },
  {
    id: "protein",
    icon: "🥚",
    title: "Good protein, including from plants",
    why: "Protein helps your body repair and recover, especially around egg collection. Mixing in plant proteins like beans and lentils is linked with better fertility than relying mostly on red or processed meat.",
    foods: ["Eggs", "Beans, lentils and chickpeas", "Chicken and turkey", "Fish", "Greek yoghurt", "Tofu"],
    recipeIds: ["shakshuka", "bean-minestrone", "turkey-meatballs"],
  },
  {
    id: "colour",
    icon: "🫐",
    title: "Colourful fruit and vegetables",
    why: "Different colours bring different antioxidants and vitamins, which help protect cells from damage. Fresh, frozen and tinned all count.",
    foods: ["Berries", "Peppers", "Tomatoes", "Sweet potato", "Carrots", "Citrus fruit"],
    recipeIds: ["berry-spinach-smoothie", "orange-carrot-ginger-smoothie", "chicken-fajitas", "sweet-potato-black-bean-bowl"],
  },
  {
    id: "wholegrains",
    icon: "🌾",
    title: "Wholegrains for steady energy",
    why: "Wholegrains release energy slowly and help keep blood sugar steady, which supports healthy hormones. Swap in a few where you can.",
    foods: ["Porridge oats", "Wholemeal bread and pitta", "Brown rice", "Quinoa", "Wholewheat pasta"],
    recipeIds: ["peanut-butter-banana-porridge", "berry-walnut-oats", "halloumi-veg-pitta"],
  },
  {
    id: "vitamins",
    icon: "☀️",
    title: "Vitamin D, iodine and iron",
    why: "The NHS suggests a 10 microgram vitamin D supplement daily in autumn and winter. Iodine (from dairy, eggs and fish) and iron (from meat, beans and fortified cereals) are easy to run low on.",
    foods: ["Milk and yoghurt", "Eggs", "White fish", "Red meat (in moderation)", "Beans and fortified cereals"],
    recipeIds: ["veggie-omelette", "granola-yoghurt-bowl", "spinach-eggs-toast"],
  },
  {
    id: "partner",
    icon: "💙",
    title: "If a partner's sperm is being used",
    why: "The same healthy pattern helps sperm too. Zinc and selenium are especially useful, and cutting down on alcohol, stopping smoking and keeping things cool (no laptops on laps or long hot baths) all make a real difference.",
    foods: ["Shellfish and lean meat (zinc)", "Pumpkin seeds", "Eggs and fish (selenium)", "A couple of Brazil nuts", "Tomatoes"],
    recipeIds: ["prawn-veg-stir-fry", "homemade-trail-mix", "pumpkin-seed-energy-bites", "shakshuka"],
  },
];

export const CUT_DOWN: string[] = [
  "Alcohol: the NHS advises not drinking at all when trying to get pregnant. If a partner's sperm is being used, it's worth them cutting down too.",
  "Caffeine: keep to under 200mg a day, about two mugs of instant coffee.",
  "Smoking and vaping.",
  "Lots of ultra-processed food, sugary drinks and takeaway fats. A treat is fine; it's the everyday pattern that matters.",
];

export const NO_FADS = {
  title: "Please don't get caught up in internet trends",
  body: [
    "Social media is full of “egg quality hacks”: pineapple core rituals, fertility teas and detoxes, expensive supplement stacks, cutting out whole food groups, or eating huge amounts of one “superfood”.",
    "Most have no proven evidence behind them. Some cost a lot, and a few (like detox teas or high-dose herbal supplements) could even be unsafe during treatment.",
    "If something sounds too good to be true, it probably is. Your clinic will tell you if they recommend anything extra, like a particular supplement, so always check with them before you start something new.",
    "And please don't blame yourself. What you eat matters, but no single food, and no amount of getting it “perfect”, decides how treatment goes.",
  ],
};
