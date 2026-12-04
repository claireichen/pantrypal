'use strict';

const { getStore } = require('../src/store');
const { getRequestUser } = require('../src/auth');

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
    if (body.length > 10_000) throw Object.assign(new Error('Request body is too large.'), { statusCode: 413 });
  }
  return body ? JSON.parse(body) : {};
}

async function handler(req, res) {
  try {
    const database = getStore();
    const user = await getRequestUser(req);
    if (req.method === 'GET') return send(res, 200, { household: await database.getHousehold(user) });

    if (req.method === 'PUT') {
      const body = await readBody(req);
      const name = String(body.name || '').trim();
      if (!name || name.length > 60) return send(res, 400, { error: 'Enter a household name up to 60 characters.' });
      return send(res, 200, { household: await database.renameHousehold(user, name) });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const code = String(body.code || '').trim().toUpperCase();
      if (!/^[A-F0-9]{8}$/.test(code)) return send(res, 400, { error: 'Enter the 8-character household code.' });
      return send(res, 200, { household: await database.joinHousehold(user, code) });
    }

    res.setHeader('Allow', 'GET, PUT, POST');
    return send(res, 405, { error: 'Method not allowed.' });
  } catch (error) {
    console.error(error);
    const status = error.statusCode || (error instanceof SyntaxError ? 400 : 500);
    return send(res, status, { error: status >= 500 ? 'Household sharing is temporarily unavailable.' : error.message });
  }
}

module.exports = handler;
