'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { authConfig, bearerToken, getRequestUser } = require('../src/auth');

test('authentication is optional for local development', async () => {
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    assert.equal(authConfig().enabled, false);
    assert.deepEqual(await getRequestUser({ headers: {} }), { id: 'local-user', email: 'Local development' });
  } finally {
    if (previousUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previousKey;
  }
});

test('extracts bearer tokens from API requests', () => {
  assert.equal(bearerToken({ headers: { authorization: 'Bearer user-token' } }), 'user-token');
  assert.equal(bearerToken({ headers: {} }), '');
});
