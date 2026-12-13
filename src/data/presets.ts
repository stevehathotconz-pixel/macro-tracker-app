import type { FoodPreset, LogsByDate, MacroGoals } from "../types";

export const DEFAULT_GOALS: MacroGoals = {
  kcal: 2000,
  protein: 150,
  fat: 60,
  carbs: 190,
};

export const DEFAULT_PRESETS: FoodPreset[] = [
  { id: "p1", name: "Usual Breakfast", sub: "30g Muesli, 10g Honey, 20g PB, 50ml Milk, 50g Yogurt", kcal: 362, protein: 11.9, fat: 19.3, carbs: 33.7, tag: "Breakfast" },
  { id: "p2", name: "Musashi Protein Shake", sub: "34g Powder + 400ml Full Cream Milk", kcal: 389, protein: 35.8, fat: 17.1, carbs: 22.2, tag: "Snack" },
  { id: "p3", name: "Tuna, Chickpea & Bean Mix 315g", sub: "Meal prep serving", kcal: 232, protein: 20.7, fat: 4.1, carbs: 22.6, tag: "Lunch" },
  { id: "p4", name: "Canned Tuna Mix 170g", sub: "Label macro single serve can", kcal: 247, protein: 25.5, fat: 8.5, carbs: 15.3, tag: "Lunch" },
  { id: "p5", name: "3 Eggs, 2 Toast & 30g PB", sub: "High-calorie lunch option", kcal: 608, protein: 33.3, fat: 33.4, carbs: 41.5, tag: "Lunch" },
  { id: "p6", name: "2 Eggs & 1 Toast (no PB)", sub: "Lighter egg lunch", kcal: 220, protein: 14.0, fat: 9.0, carbs: 17.0, tag: "Lunch" },
  { id: "p7", name: "Chicken Breast & Veggies", sub: "250g Chicken + mixed steamed veg", kcal: 300, protein: 55.0, fat: 3.0, carbs: 10.0, tag: "Dinner" },
  { id: "p8", name: "Chicken, Beans, Rice & Veggies", sub: "Balanced high-carb dinner", kcal: 450, protein: 50.0, fat: 4.0, carbs: 50.0, tag: "Dinner" },
  { id: "p9", name: "150g Greek Yogurt & Blueberries", sub: "High-protein dessert / supper", kcal: 130, protein: 15.0, fat: 1.0, carbs: 15.0, tag: "Dessert" },
  { id: "p10", name: "Blender Banana Bread - 1 Slice", sub: "1/8th loaf meal prep", kcal: 145, protein: 10.0, fat: 2.5, carbs: 20.0, tag: "Recipe" },
  { id: "p11", name: "3-Ingredient Banana Pancakes - Batch", sub: "1 Banana, 1 scoop Musashi, 2 eggs", kcal: 395, protein: 36.0, fat: 11.5, carbs: 35.0, tag: "Recipe" },
  { id: "p12", name: "Medium Banana", sub: "Quick carb snack", kcal: 105, protein: 1.3, fat: 0.3, carbs: 27.0, tag: "Snack" },
  { id: "p13", name: "Cup of Tea with Milk", sub: "Splash of full cream milk", kcal: 30, protein: 1.5, fat: 1.0, carbs: 1.5, tag: "Drink" },
  { id: "p14", name: "High Protein Breakfast", sub: "30g Muesli, 10g Honey, 20g PB, 25ml Milk, 125g Yogurt", kcal: 356, protein: 20.5, fat: 13.2, carbs: 35.6, tag: "Breakfast" },
  { id: "p15", name: "Musashi High Protein Shake", sub: "45g Powder + 400ml Lite Cream Milk", kcal: 356, protein: 44.4, fat: 8.3, carbs: 24.5, tag: "Snack" },
  { id: "p16", name: "Granola, Yogurt & Whey Bowl", sub: "125g skim yogurt, 40g coconut & chia granola, 20g Musashi HP, 20g PB, 10g honey", kcal: 475, protein: 29.7, fat: 17.9, carbs: 43.6, tag: "Breakfast" },
];

export const INITIAL_LOGS: LogsByDate = {
  "2026-10-29": [
    { uid: "h1", name: "Usual Breakfast (30g Muesli, 10g Honey, 20g PB, 50ml Milk, 50g Yogurt)", kcal: 362, protein: 11.9, fat: 19.3, carbs: 33.7 },
    { uid: "h2", name: "Lunch: 2 Eggs & 1x Toast", kcal: 220, protein: 14.0, fat: 9.0, carbs: 17.0 },
    { uid: "h3", name: "Musashi Protein Shake (34g Powder + 400ml Full Cream Milk)", kcal: 389, protein: 35.8, fat: 17.1, carbs: 22.2 },
    { uid: "h4", name: "Medium Banana", kcal: 105, protein: 1.3, fat: 0.3, carbs: 27.0 },
    { uid: "h5", name: "Cup of Tea with Milk", kcal: 30, protein: 1.5, fat: 1.0, carbs: 1.5 },
    { uid: "h6", name: "Dinner: Chicken Breast & Veggies", kcal: 300, protein: 55.0, fat: 3.0, carbs: 10.0 },
    { uid: "h7", name: "Dessert: 150g Greek Yogurt & Blueberries", kcal: 130, protein: 15.0, fat: 1.0, carbs: 15.0 },
  ],
  "2026-10-30": [
    { uid: "h8", name: "Usual Breakfast", kcal: 362, protein: 11.9, fat: 19.3, carbs: 33.7 },
    { uid: "h9", name: "Lunch: 2 Eggs & 1x Toast", kcal: 220, protein: 14.0, fat: 9.0, carbs: 17.0 },
    { uid: "h10", name: "Musashi Protein Shake", kcal: 389, protein: 35.8, fat: 17.1, carbs: 22.2 },
    { uid: "h11", name: "Medium Banana", kcal: 105, protein: 1.3, fat: 0.3, carbs: 27.0 },
    { uid: "h12", name: "Cup of Tea with Milk", kcal: 30, protein: 1.5, fat: 1.0, carbs: 1.5 },
    { uid: "h13", name: "Dinner: Chicken, Veggies, Kidney Beans & Brown Rice", kcal: 450, protein: 50.0, fat: 4.0, carbs: 50.0 },
  ],
  "2026-10-31": [
    { uid: "h14", name: "Usual Breakfast", kcal: 362, protein: 11.9, fat: 19.3, carbs: 33.7 },
    { uid: "h15", name: "Lunch: Canned Tuna Mix (170g)", kcal: 247, protein: 25.5, fat: 8.5, carbs: 15.3 },
    { uid: "h16", name: "Musashi Protein Shake", kcal: 389, protein: 35.8, fat: 17.1, carbs: 22.2 },
    { uid: "h17", name: "Snack: Oat Bar", kcal: 200, protein: 3.0, fat: 6.0, carbs: 30.0 },
    { uid: "h18", name: "Dinner: Fried Chicken & Coleslaw", kcal: 650, protein: 35.0, fat: 35.0, carbs: 30.0 },
  ],
};
