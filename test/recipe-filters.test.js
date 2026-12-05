'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hasAllergen, hasGluten, matches, sanitize } = require('../public/recipe-filters');

const recipe = (...ingredients) => ({ ingredients });

test('diet filters exclude incompatible animal ingredients', () => {
  assert.equal(matches(recipe('chicken breast', 'rice'), { diet: 'vegetarian' }), false);
  assert.equal(matches(recipe('salmon', 'lemon'), { diet: 'pescatarian' }), true);
  assert.equal(matches(recipe('parmesan cheese', 'tomato'), { diet: 'vegan' }), false);
  assert.equal(matches(recipe('black beans', 'avocado'), { diet: 'vegan' }), true);
});

test('allergy filters recognize common ingredient aliases', () => {
  assert.equal(hasAllergen('creamy peanut butter', 'peanut'), true);
  assert.equal(hasAllergen('tahini paste', 'sesame'), true);
  assert.equal(hasAllergen('prawns', 'shellfish'), true);
  assert.equal(hasAllergen('coconut milk', 'dairy'), false);
});

test('gluten detection allows common gluten-free flours', () => {
  assert.equal(hasGluten('plain wheat flour'), true);
  assert.equal(hasGluten('rice flour'), false);
  assert.equal(matches(recipe('rice noodles', 'tofu'), { diet: 'gluten-free' }), true);
});

test('filter values are restricted to supported options', () => {
  assert.deepEqual(sanitize({ diet: 'invalid', allergies: ['dairy', 'dairy', 'unknown'] }), { diet: 'any', allergies: ['dairy'], customAllergies: [] });
});

test('custom allergies are normalized, persisted, and matched as ingredient terms', () => {
  const filters = sanitize({ customAllergies: [' Mustard ', 'CELERY', 'mustard', 'x'] });
  assert.deepEqual(filters.customAllergies, ['mustard', 'celery']);
  assert.equal(matches(recipe('Dijon mustard', 'potatoes'), filters), false);
  assert.equal(matches(recipe('mustard greens', 'potatoes'), filters), false);
  assert.equal(matches(recipe('custard', 'potatoes'), filters), true);
});
