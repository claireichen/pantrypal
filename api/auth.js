'use strict';

const { authConfig, bearerToken, getRequestUser, oauthAuthorizationUrl, supabaseAuthRequest } = require('../src/auth');

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 100_000) throw Object.assign(new Error('Request body is too large.'), { statusCode: 413 });
  }
  return body ? JSON.parse(body) : {};
}

function credentials(body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!/^\S+@\S+\.\S+$/.test(email)) throw Object.assign(new Error('Enter a valid email address.'), { statusCode: 400 });
  if (password.length < 8 || password.length > 128) throw Object.assign(new Error('Password must be between 8 and 128 characters.'), { statusCode: 400 });
  return { email, password };
}

function redirectOrigin(req) {
  const origin = String(req.headers.origin || '');
  if (/^https?:\/\/[a-zA-Z0-9.-]+(?::\d+)?$/.test(origin)) return origin;
  const protocol = req.headers['x-forwarded-proto'] || 'http';
  return `${protocol}://${req.headers.host || 'localhost:3000'}`;
}

async function handler(req, res) {
  try {
    if (req.method === 'GET') return send(res, 200, { enabled: authConfig().enabled });
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return send(res, 405, { error: 'Method not allowed.' });
    }

    const body = await readBody(req);
    if (body.action === 'oauth') {
      return send(res, 200, { url: oauthAuthorizationUrl(body.provider, redirectOrigin(req)) });
    }
    if (body.action === 'signup') {
      const input = credentials(body);
      const query = `?redirect_to=${encodeURIComponent(redirectOrigin(req))}`;
      const payload = await supabaseAuthRequest(`/signup${query}`, {
        method: 'POST', body: JSON.stringify(input)
      }, req);
      return send(res, 200, payload);
    }
    if (body.action === 'signin') {
      const input = credentials(body);
      const payload = await supabaseAuthRequest('/token?grant_type=password', {
        method: 'POST', body: JSON.stringify(input)
      }, req);
      return send(res, 200, payload);
    }
    if (body.action === 'refresh') {
      if (typeof body.refreshToken !== 'string' || !body.refreshToken) return send(res, 400, { error: 'A refresh token is required.' });
      const payload = await supabaseAuthRequest('/token?grant_type=refresh_token', {
        method: 'POST', body: JSON.stringify({ refresh_token: body.refreshToken })
      }, req);
      return send(res, 200, payload);
    }
    if (body.action === 'session') return send(res, 200, { user: await getRequestUser(req) });
    if (body.action === 'signout') {
      const token = bearerToken(req);
      if (token) await supabaseAuthRequest('/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }, req);
      return send(res, 200, { success: true });
    }
    return send(res, 400, { error: 'Choose a valid account action.' });
  } catch (error) {
    console.error(error);
    const status = error.statusCode || (error instanceof SyntaxError ? 400 : 500);
    return send(res, status, { error: status >= 500 ? 'The account service is temporarily unavailable.' : error.message });
  }
}

module.exports = handler;
