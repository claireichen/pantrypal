'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { fromPredictions } = require('../public/grocery-detector');

test('converts supported camera detections into inventory suggestions', () => {
  const items = fromPredictions([
    { class: 'banana', score: 0.91 },
    { class: 'broccoli', score: 0.76 }
  ]);
  assert.deepEqual(items.map(({ name, category, location, quantity }) => ({ name, category, location, quantity })), [
    { name: 'Banana', category: 'fruit', location: 'pantry', quantity: 1 },
    { name: 'Broccoli', category: 'vegetables', location: 'refrigerator', quantity: 1 }
  ]);
});

test('combines repeated groceries and keeps the strongest confidence', () => {
  const [item] = fromPredictions([
    { class: 'apple', score: 0.64 },
    { class: 'apple', score: 0.88 }
  ]);
  assert.equal(item.quantity, 2);
  assert.equal(item.confidence, 0.88);
});

test('ignores unsupported objects and weak detections', () => {
  assert.deepEqual(fromPredictions([
    { class: 'person', score: 0.99 },
    { class: 'carrot', score: 0.2 }
  ]), []);
});
