'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanName, parseReceiptText } = require('../public/receipt-parser');

test('receipt parser extracts grocery lines and ignores totals and payment details', () => {
  const items = parseReceiptText(`
    FRESH MARKET
    004332 ORG BNNA       2.49
    2 x AVOC             $3.00
    MLK                  4.99
    SUBTOTAL            10.48
    TAX                   0.82
    VISA                 11.30
    THANK YOU
  `);
  assert.deepEqual(items, [
    { name: 'Organic Banana', quantity: 1 },
    { name: 'Avocado', quantity: 2 },
    { name: 'Milk', quantity: 1 }
  ]);
});

test('receipt parser combines duplicate item lines', () => {
  assert.deepEqual(parseReceiptText('SPNCH 2.99\nSPNCH 2.99'), [{ name: 'Spinach', quantity: 2 }]);
});

test('receipt parser cleans common receipt abbreviations', () => {
  assert.equal(cleanName('008765 CHKN BRST $8.49'), 'Chicken Breast');
  assert.equal(cleanName('SUBTOTAL 12.00'), '');
});
