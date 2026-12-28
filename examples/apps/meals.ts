type Ingredient = [name: string, amount: number, unit: string];
export type Recipe = {
  id: string;
  title: string;
  short: string;
  description: string;
  prep: number;
  cook: number;
  ingredients: Ingredient[];
  steps: [string, string][];
};
// Fixture quantities serve four. Stable ingredient labels keep identical items together.
export const recipes: Recipe[] = [
  {
    id: "linguine",
    title: "Garlic shrimp linguine",
    short: "Shrimp linguine",
    description:
      "Sweet cherry tomatoes, garlic and a squeeze of lemon make a silky sauce that clings to every strand.",
    prep: 10,
    cook: 15,
    ingredients: [
      ["Linguine", 360, "g"],
      ["Cooked shrimp", 400, "g"],
      ["Cherry tomatoes", 300, "g"],
      ["Garlic", 4, "cloves"],
      ["Olive oil", 2, "tbsp"],
      ["Lemon", 1, ""],
      ["Flat-leaf parsley", 20, "g"],
      ["Chilli flakes", 1, "tsp"],
    ],
    steps: [
      [
        "Cook the pasta",
        "Boil the linguine in generously salted water until al dente. Reserve a mug of pasta water before draining.",
      ],
      [
        "Blister the tomatoes",
        "Halve the tomatoes and thinly slice the garlic. Warm the oil in a wide pan, add the tomatoes and cook until they start to burst.",
      ],
      [
        "Add the shrimp",
        "Stir in the garlic and chilli flakes for a minute. Add the cooked shrimp and warm through.",
      ],
      [
        "Toss and finish",
        "Toss in the linguine with a splash of pasta water. Finish with lemon zest, juice and chopped parsley.",
      ],
    ],
  },
  {
    id: "salmon",
    title: "Salmon with avocado salsa",
    short: "Salmon & avocado",
    description:
      "Flaky salmon over tender greens with a bright spoonful of avocado, cucumber and lime.",
    prep: 15,
    cook: 5,
    ingredients: [
      ["Cooked salmon", 560, "g"],
      ["Avocado", 2, ""],
      ["Cucumber", 1, ""],
      ["Baby spinach", 240, "g"],
      ["Lime", 2, ""],
      ["Olive oil", 2, "tbsp"],
    ],
    steps: [
      [
        "Make the salsa",
        "Dice the avocado and cucumber. Toss gently with lime juice and half the oil.",
      ],
      [
        "Wilt the greens",
        "Warm the remaining oil in a pan. Add spinach in handfuls and toss until just wilted.",
      ],
      [
        "Serve",
        "Divide the greens among the plates. Top with flaked salmon and the avocado salsa.",
      ],
    ],
  },
  {
    id: "soup",
    title: "Roasted squash soup",
    short: "Squash soup",
    description:
      "Caramelised squash and ginger blended until smooth, with a swirl of cream and toasted seeds.",
    prep: 10,
    cook: 35,
    ingredients: [
      ["Butternut squash", 1000, "g"],
      ["Olive oil", 2, "tbsp"],
      ["Garlic", 2, "cloves"],
      ["Ginger", 20, "g"],
      ["Vegetable stock", 800, "ml"],
      ["Cream", 80, "ml"],
      ["Pumpkin seeds", 40, "g"],
    ],
    steps: [
      [
        "Roast the squash",
        "Heat the oven to 220°C. Peel and cube the squash. Toss with oil and roast with the garlic for 30 minutes, until tender.",
      ],
      [
        "Blend",
        "Simmer the ginger in the stock. Add the roasted vegetables, then blend smooth with an immersion blender.",
      ],
      [
        "Garnish",
        "Stir through the cream and finish with toasted pumpkin seeds.",
      ],
    ],
  },
  {
    id: "tacos",
    title: "Black bean tacos",
    short: "Black bean tacos",
    description:
      "Smoky black beans in warm tortillas with crisp radishes, coriander and fresh lime.",
    prep: 10,
    cook: 10,
    ingredients: [
      ["Corn tortillas", 12, ""],
      ["Cooked black beans", 500, "g"],
      ["Radishes", 8, ""],
      ["Lime", 2, ""],
      ["Coriander", 20, "g"],
      ["Garlic", 2, "cloves"],
      ["Olive oil", 1, "tbsp"],
      ["Smoked paprika", 2, "tsp"],
    ],
    steps: [
      [
        "Prepare the toppings",
        "Slice the radishes, pick the coriander leaves and cut the limes into wedges.",
      ],
      [
        "Season the beans",
        "Warm the oil in a pan. Add crushed garlic and paprika, then the drained beans. Mash lightly with a splash of water and simmer for 5 minutes.",
      ],
      [
        "Build the tacos",
        "Warm the tortillas in a dry pan and fill with beans. Add radishes, coriander and a squeeze of lime.",
      ],
    ],
  },
  {
    id: "pesto",
    title: "Basil pesto farfalle",
    short: "Pesto farfalle",
    description:
      "Bow-tie pasta tossed with basil pesto, juicy tomatoes and a generous shower of Parmesan.",
    prep: 5,
    cook: 15,
    ingredients: [
      ["Farfalle", 360, "g"],
      ["Basil pesto", 120, "g"],
      ["Cherry tomatoes", 250, "g"],
      ["Parmesan", 60, "g"],
      ["Lemon", 1, ""],
    ],
    steps: [
      [
        "Boil the pasta",
        "Cook the farfalle in salted water until al dente. Set aside some pasta water and drain.",
      ],
      [
        "Make the sauce",
        "Loosen the pesto with pasta water. Cut the tomatoes in half and grate the Parmesan.",
      ],
      [
        "Combine",
        "Toss everything together off the heat and finish with lemon zest.",
      ],
    ],
  },
  {
    id: "pizza",
    title: "Garden flatbread pizza",
    short: "Garden flatbreads",
    description:
      "Crisp flatbreads topped with roasted peppers, red onion, mozzarella and fresh basil.",
    prep: 10,
    cook: 12,
    ingredients: [
      ["Flatbread", 4, ""],
      ["Tomato sauce", 240, "ml"],
      ["Mozzarella", 200, "g"],
      ["Roasted peppers", 180, "g"],
      ["Red onion", 1, ""],
      ["Basil", 20, "g"],
    ],
    steps: [
      [
        "Prepare the base",
        "Preheat the oven to 220°C. Lay the flatbreads on baking trays and spread with tomato sauce.",
      ],
      [
        "Add the toppings",
        "Scatter the sliced onions, peppers and torn mozzarella over the sauce.",
      ],
      ["Bake", "Bake for 10 to 12 minutes until golden. Finish with basil."],
    ],
  },
  {
    id: "salad",
    title: "Crunchy chickpea bowls",
    short: "Chickpea bowls",
    description:
      "Creamy avocado, chickpeas, radishes and crunchy peppers with a lively lemon dressing.",
    prep: 15,
    cook: 0,
    ingredients: [
      ["Cooked chickpeas", 500, "g"],
      ["Avocado", 2, ""],
      ["Radishes", 8, ""],
      ["Bell pepper", 2, ""],
      ["Lemon", 1, ""],
      ["Olive oil", 2, "tbsp"],
      ["Baby spinach", 200, "g"],
    ],
    steps: [
      [
        "Chop the vegetables",
        "Thinly slice the radishes, avocado and peppers. Rinse and drain the chickpeas.",
      ],
      [
        "Whisk the dressing",
        "Whisk the olive oil with the lemon juice, a pinch of salt and a little lemon zest.",
      ],
      [
        "Assemble",
        "Arrange the vegetables and chickpeas over spinach. Spoon over the dressing.",
      ],
    ],
  },
];
export const images = recipes.map((r) => ({
  src: "assets/" + r.id + ".svg",
  alt: r.title,
}));
export type Meal = { recipe: number; servings: number };
export function collect(list: Meal[], book: Recipe[] = recipes) {
  const result = new Map<
    string,
    { name: string; unit: string; amount: number }
  >();
  for (const { recipe, servings } of list) {
    for (const [name, portion, unit] of book[recipe].ingredients) {
      const key = name + "-" + unit;
      const amount = (result.get(key)?.amount ?? 0) + (portion * servings) / 4;
      result.set(key, { name, unit, amount });
    }
  }
  return [...result.values()].map((item) => ({
    ...item,
    key: [item.name, item.unit, item.amount].join("/"),
    quantity: (item.amount + " " + item.unit).trim(),
  }));
}
