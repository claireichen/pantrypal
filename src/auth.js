'use strict';

function authConfig() {
  const { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  return {
    enabled: Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY),
    url: SUPABASE_URL?.replace(/\/$/, ''),
    apiKey: SUPABASE_ANON_KEY || SUPABASE_SERVICE_ROLE_KEY
  };
}

function authError(message, statusCode = 401) {
  return Object.assign(new Error(message), { statusCode });
}

async function supabaseAuthRequest(path, options = {}, req) {
  const config = authConfig();
  if (!config.enabled) throw authError('Account authentication is not configured.', 503);
  const forwardedFor = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  const response = await fetch(`${config.url}/auth/v1${path}`, {
    ...options,
    headers: {
      apikey: config.apiKey,
      'Content-Type': 'application/json',
      ...(forwardedFor ? { 'Sb-Forwarded-For': forwardedFor } : {}),
      ...options.headers
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw authError(payload.msg || payload.message || payload.error_description || 'Account request failed.', response.status);
  }
  return payload;
}

function bearerToken(req) {
  const match = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
  return match?.[1] || '';
}

function oauthAuthorizationUrl(provider, redirectTo) {
  const config = authConfig();
  if (!config.enabled) throw authError('Account authentication is not configured.', 503);
  if (provider !== 'google') throw authError('Choose a supported sign-in provider.', 400);
  const url = new URL(`${config.url}/auth/v1/authorize`);
  url.searchParams.set('provider', provider);
  url.searchParams.set('redirect_to', redirectTo);
  return url.toString();
}

async function getRequestUser(req) {
  const config = authConfig();
  if (!config.enabled) return { id: 'local-user', email: 'Local development' };
  const token = bearerToken(req);
  if (!token) throw authError('Sign in to continue.');
  return supabaseAuthRequest('/user', { method: 'GET', headers: { Authorization: `Bearer ${token}` } }, req);
}

module.exports = { authConfig, authError, bearerToken, getRequestUser, oauthAuthorizationUrl, supabaseAuthRequest };
