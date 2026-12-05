(function groceryDetectorModule(root) {
  'use strict';

  const classDetails = {
    apple: { name: 'Apple', category: 'fruit', location: 'refrigerator' },
    banana: { name: 'Banana', category: 'fruit', location: 'pantry' },
    orange: { name: 'Orange', category: 'fruit', location: 'refrigerator' },
    broccoli: { name: 'Broccoli', category: 'vegetables', location: 'refrigerator' },
    carrot: { name: 'Carrots', category: 'vegetables', location: 'refrigerator' },
    'hot dog': { name: 'Hot dogs', category: 'meat', location: 'refrigerator' }
  };

  function fromPredictions(predictions, minimumScore = 0.45) {
    const grouped = new Map();
    (Array.isArray(predictions) ? predictions : []).forEach((prediction) => {
      const details = classDetails[prediction.class];
      if (!details || Number(prediction.score) < minimumScore) return;
      const existing = grouped.get(details.name);
      if (existing) {
        existing.quantity += 1;
        existing.confidence = Math.max(existing.confidence, Number(prediction.score));
      } else {
        grouped.set(details.name, { ...details, quantity: 1, confidence: Number(prediction.score) });
      }
    });
    return [...grouped.values()];
  }

  const api = { classDetails, fromPredictions };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GroceryDetector = api;
}(typeof window !== 'undefined' ? window : globalThis));
