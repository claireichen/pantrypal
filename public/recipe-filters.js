(function recipeFiltersModule(root) {
  'use strict';

  const defaults = { diet: 'any', allergies: [], customAllergies: [] };
  const supportedDiets = new Set(['any', 'vegetarian', 'vegan', 'pescatarian', 'gluten-free']);
  const supportedAllergies = new Set(['dairy', 'egg', 'peanut', 'tree-nut', 'shellfish', 'fish', 'soy', 'sesame', 'gluten']);
  const landMeat = ['beef', 'chicken', 'pork', 'ham', 'bacon', 'turkey', 'lamb', 'veal', 'venison', 'duck', 'goat', 'sausage', 'pepperoni', 'salami', 'prosciutto', 'gelatin', 'lard'];
  const fish = ['fish', 'salmon', 'tuna', 'cod', 'tilapia', 'trout', 'anchovy', 'anchovies', 'sardine', 'sardines', 'mackerel', 'haddock', 'halibut', 'sea bass', 'swordfish'];
  const shellfish = ['shrimp', 'prawn', 'prawns', 'crab', 'lobster', 'scallop', 'scallops', 'clam', 'clams', 'mussel', 'mussels', 'oyster', 'oysters', 'crawfish', 'crayfish'];
  const dairy = ['milk', 'cream', 'butter', 'cheese', 'yogurt', 'yoghurt', 'whey', 'casein', 'ghee', 'buttermilk', 'half and half', 'creme fraiche', 'sour cream'];
  const dairyExceptions = ['coconut milk', 'almond milk', 'oat milk', 'soy milk', 'rice milk', 'cashew milk', 'coconut cream', 'vegan butter', 'dairy free'];
  const egg = ['egg', 'eggs', 'mayonnaise', 'mayo', 'meringue', 'custard'];
  const peanut = ['peanut', 'peanuts', 'groundnut', 'groundnuts'];
  const treeNut = ['almond', 'almonds', 'walnut', 'walnuts', 'pecan', 'pecans', 'cashew', 'cashews', 'pistachio', 'pistachios', 'hazelnut', 'hazelnuts', 'macadamia', 'brazil nut', 'pine nut', 'pine nuts', 'marzipan', 'praline'];
  const soy = ['soy', 'soya', 'tofu', 'tempeh', 'edamame', 'miso'];
  const sesame = ['sesame', 'tahini'];
  const gluten = ['wheat', 'barley', 'rye', 'spelt', 'farro', 'couscous', 'bulgur', 'seitan', 'bread', 'breadcrumbs', 'pasta', 'noodle', 'noodles', 'flour', 'tortilla', 'cracker', 'crackers', 'soy sauce'];
  const glutenFlourExceptions = ['rice flour', 'corn flour', 'cornflour', 'almond flour', 'coconut flour', 'chickpea flour', 'oat flour', 'potato flour', 'tapioca flour', 'gluten free flour'];
  const glutenNoodleExceptions = ['rice noodle', 'rice noodles', 'glass noodle', 'glass noodles', 'bean thread', 'zucchini noodles'];

  function normalize(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function containsTerm(value, term) {
    const normalized = ` ${normalize(value)} `;
    return normalized.includes(` ${normalize(term)} `);
  }

  function containsAny(value, terms) {
    return terms.some((term) => containsTerm(value, term));
  }

  function isDairyIngredient(value) {
    return !containsAny(value, dairyExceptions) && containsAny(value, dairy);
  }

  function hasGluten(value) {
    if (containsAny(value, ['gluten free', 'gluten-free'])) return false;
    if (containsAny(value, [...glutenFlourExceptions, ...glutenNoodleExceptions])) {
      return gluten.some((term) => !['flour', 'noodle', 'noodles'].includes(term) && containsTerm(value, term));
    }
    return containsAny(value, gluten);
  }

  function hasAllergen(ingredient, allergy) {
    if (allergy === 'dairy') return isDairyIngredient(ingredient);
    if (allergy === 'egg') return containsAny(ingredient, egg);
    if (allergy === 'peanut') return containsAny(ingredient, peanut);
    if (allergy === 'tree-nut') return containsAny(ingredient, treeNut);
    if (allergy === 'shellfish') return containsAny(ingredient, shellfish);
    if (allergy === 'fish') return containsAny(ingredient, fish);
    if (allergy === 'soy') return containsAny(ingredient, soy);
    if (allergy === 'sesame') return containsAny(ingredient, sesame);
    if (allergy === 'gluten') return hasGluten(ingredient);
    return false;
  }

  function sanitize(filters = {}) {
    const diet = supportedDiets.has(filters.diet) ? filters.diet : 'any';
    const allergies = [...new Set(Array.isArray(filters.allergies) ? filters.allergies.filter((value) => supportedAllergies.has(value)) : [])];
    const customAllergies = [...new Set(Array.isArray(filters.customAllergies)
      ? filters.customAllergies.map(normalize).filter((value) => value.length >= 2 && value.length <= 40).slice(0, 10)
      : [])];
    return { diet, allergies, customAllergies };
  }

  function matches(recipe, rawFilters = defaults) {
    const filters = sanitize(rawFilters);
    const ingredients = Array.isArray(recipe?.ingredients) ? recipe.ingredients : [];
    if (filters.allergies.some((allergy) => ingredients.some((ingredient) => hasAllergen(ingredient, allergy)))) return false;
    if (filters.customAllergies.some((allergy) => ingredients.some((ingredient) => containsTerm(ingredient, allergy)))) return false;
    if (filters.diet === 'vegetarian' && ingredients.some((ingredient) => containsAny(ingredient, [...landMeat, ...fish, ...shellfish]))) return false;
    if (filters.diet === 'vegan' && ingredients.some((ingredient) => containsAny(ingredient, [...landMeat, ...fish, ...shellfish, ...egg, 'honey']) || isDairyIngredient(ingredient))) return false;
    if (filters.diet === 'pescatarian' && ingredients.some((ingredient) => containsAny(ingredient, landMeat))) return false;
    if (filters.diet === 'gluten-free' && ingredients.some(hasGluten)) return false;
    return true;
  }

  const api = { defaults, hasAllergen, hasGluten, matches, sanitize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.RecipeFilters = api;
}(typeof window !== 'undefined' ? window : globalThis));
