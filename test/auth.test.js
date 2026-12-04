'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { authConfig, bearerToken, getRequestUser, oauthAuthorizationUrl } = require('../src/auth');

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

test('builds a Google OAuth URL with an allowed app redirect', () => {
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_URL = 'https://project.supabase.co/';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'server-key';
  try {
    const url = new URL(oauthAuthorizationUrl('google', 'https://pantrypal.example/'));
    assert.equal(url.origin, 'https://project.supabase.co');
    assert.equal(url.pathname, '/auth/v1/authorize');
    assert.equal(url.searchParams.get('provider'), 'google');
    assert.equal(url.searchParams.get('redirect_to'), 'https://pantrypal.example/');
    assert.throws(() => oauthAuthorizationUrl('unsupported', 'https://pantrypal.example/'), /supported sign-in provider/);
  } finally {
    if (previousUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previousKey;
  }
});
