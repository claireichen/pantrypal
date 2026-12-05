(function receiptParserModule(root) {
  'use strict';

  const ignored = /\b(total|subtotal|sub total|tax|change|cash|credit|debit|visa|mastercard|amex|payment|balance|amount|tender|receipt|thank you|savings|discount|coupon|member|loyalty|store|cashier|register|transaction|approval|phone|tel|www\.|http|date|time)\b/i;
  const knownNames = {
    bnna: 'Banana', banana: 'Banana', orgbnna: 'Organic Banana',
    mlk: 'Milk', milk: 'Milk', whlmilk: 'Whole Milk',
    chkn: 'Chicken', brst: 'Chicken Breast', chknbrst: 'Chicken Breast',
    egg: 'Eggs', eggs: 'Eggs', brd: 'Bread', bread: 'Bread',
    avoc: 'Avocado', avocado: 'Avocado', tom: 'Tomato', tomato: 'Tomato',
    spnch: 'Spinach', spinach: 'Spinach', yog: 'Yogurt', yogurt: 'Yogurt'
  };

  function titleCase(value) {
    return value.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, space, letter) => `${space}${letter.toUpperCase()}`);
  }

  function cleanName(raw) {
    let value = String(raw || '')
      .replace(/^\s*\d{4,}\s+/, '')
      .replace(/^\s*\d+\s*[xX@]\s*/, '')
      .replace(/\s+[-–—]?\s*\$?\d+[.,]\d{2}\s*[A-Z]?\s*$/i, '')
      .replace(/\b(?:ea|each|reg|grocery|food)\b\s*$/i, '')
      .replace(/[^a-zA-Z&'\-\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!value || value.length < 2 || value.length > 80 || !/[a-z]{2}/i.test(value) || ignored.test(value)) return '';
    const compact = value.toLowerCase().replace(/[^a-z]/g, '');
    return knownNames[compact] || titleCase(value);
  }

  function parseReceiptText(text) {
    const found = new Map();
    String(text || '').split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || ignored.test(trimmed) || /^\W*\d+[\d\s:/.-]*$/.test(trimmed)) return;
      const quantityMatch = trimmed.match(/^\s*(\d{1,2})\s*[xX@]\s*/);
      const hasPrice = /\$?\d+[.,]\d{2}\s*[A-Z]?\s*$/i.test(trimmed);
      if (!hasPrice && trimmed.length > 40) return;
      const compact = trimmed.toLowerCase().replace(/[^a-z]/g, '');
      if (!hasPrice && !knownNames[compact]) return;
      const name = cleanName(trimmed);
      if (!name) return;
      const key = name.toLowerCase();
      const quantity = quantityMatch ? Number(quantityMatch[1]) : 1;
      if (found.has(key)) found.get(key).quantity += quantity;
      else found.set(key, { name, quantity });
    });
    return [...found.values()].slice(0, 30);
  }

  const api = { cleanName, parseReceiptText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ReceiptParser = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
