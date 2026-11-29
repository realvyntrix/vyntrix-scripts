import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { initializeDatabase, listVideos, updateVideoLink } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 3000);
const app = express();

app.use(express.json({ limit: '64kb' }));

function getOrigin(req) {
  const protocol = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0];
  const host = String(req.headers['x-forwarded-host'] || req.headers.host).split(',')[0];
  return `${protocol}://${host}`;
}

function serializeCookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=None; Secure`;
}

function clearCookie(name) {
  return `${name}=; Max-Age=0; Path=/; HttpOnly; SameSite=None; Secure`;
}

function readCookies(req) {
  return String(req.headers.cookie || '').split(';').reduce((cookies, part) => {
    const index = part.indexOf('=');
    if (index < 0) return cookies;
    cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
    return cookies;
  }, {});
}

function ownerEmail() {
  return String(process.env.VYNTRIX_OWNER_EMAIL || '').trim().toLowerCase();
}

function authUser(req) {
  const cookies = readCookies(req);
  const token = cookies.webdev_app_session;
  if (!token || !process.env.MANUS_JWT_SECRET) return null;
  try {
    const payload = jwt.verify(token, process.env.MANUS_JWT_SECRET, { algorithms: ['HS256'] });
    if (payload.appId && process.env.MANUS_PROJECT_ID && payload.appId !== process.env.MANUS_PROJECT_ID) return null;
    if (!payload.email || payload.email.toLowerCase() !== ownerEmail()) return null;
    return payload;
  } catch {
    return null;
  }
}

function requireOwner(req, res, next) {
  const user = authUser(req);
  if (!user) return res.status(401).json({ error: 'owner_login_required' });
  req.user = user;
  next();
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/videos', async (_req, res, next) => {
  try {
    res.json({ videos: await listVideos() });
  } catch (error) {
    next(error);
  }
});

app.get('/api/me', (req, res) => {
  const user = authUser(req);
  if (!user) return res.status(401).json({ authenticated: false });
  res.json({ authenticated: true, owner: true, user: { name: user.name || 'Owner', email: user.email } });
});

app.put('/api/videos/:id', requireOwner, async (req, res, next) => {
  try {
    const video = await updateVideoLink(req.params.id, req.body?.scriptUrl);
    res.json({ video });
  } catch (error) {
    next(error);
  }
});

app.post('/api/logout', (req, res) => {
  res.setHeader('Set-Cookie', clearCookie('webdev_app_session'));
  res.json({ ok: true });
});

app.get('/api/auth/login', (req, res) => {
  if (!process.env.MANUS_OAUTH_PORTAL_URL || !process.env.MANUS_PROJECT_ID) return res.status(503).send('OAuth is not configured yet.');
  const redirectUri = `${getOrigin(req)}/api/oauth/callback`;
  const nonce = crypto.randomBytes(24).toString('hex');
  const state = Buffer.from(JSON.stringify({ redirectUri, nonce })).toString('base64url');
  res.setHeader('Set-Cookie', serializeCookie('vyntrix_oauth_state', nonce, 600));
  const loginUrl = new URL(`${process.env.MANUS_OAUTH_PORTAL_URL}/app-auth`);
  loginUrl.searchParams.set('appId', process.env.MANUS_PROJECT_ID);
  loginUrl.searchParams.set('redirectUri', redirectUri);
  loginUrl.searchParams.set('responseType', 'code');
  loginUrl.searchParams.set('state', state);
  res.redirect(loginUrl.toString());
});

app.get('/api/oauth/callback', async (req, res) => {
  const fail = (reason) => res.redirect(`/admin?error=${encodeURIComponent(reason)}`);
  const cookies = readCookies(req);
  let state;
  try {
    state = JSON.parse(Buffer.from(String(req.query.state || ''), 'base64url').toString('utf8'));
  } catch {
    return fail('invalid_state');
  }
  if (!state.nonce || state.nonce !== cookies.vyntrix_oauth_state || !req.query.code) return fail('invalid_state');

  try {
    const exchange = await fetch(`${process.env.MANUS_OAUTH_API_URL}/webdev.v1.WebDevAuthPublicService/ExchangeToken`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ clientId: process.env.MANUS_PROJECT_ID, grantType: 'authorization_code', code: req.query.code, redirectUri: state.redirectUri })
    });
    if (!exchange.ok) return fail('oauth_exchange_failed');
    const token = await exchange.json();
    const identity = await fetch(`${process.env.MANUS_OAUTH_API_URL}/webdev.v1.WebDevAuthPublicService/GetUserInfo`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ accessToken: token.accessToken })
    });
    if (!identity.ok) return fail('identity_lookup_failed');
    const user = await identity.json();
    if (!user.email || user.email.toLowerCase() !== ownerEmail()) return fail('owner_only');
    const session = jwt.sign({ appId: process.env.MANUS_PROJECT_ID, openId: user.openId, email: user.email, name: user.name }, process.env.MANUS_JWT_SECRET, { algorithm: 'HS256', expiresIn: '7d' });
    res.setHeader('Set-Cookie', [serializeCookie('webdev_app_session', session, 604800), clearCookie('vyntrix_oauth_state')]);
    res.redirect('/admin');
  } catch {
    return fail('oauth_unavailable');
  }
});

if (isProduction) {
  app.use(express.static(path.join(rootDir, 'dist')));
} else {
  const vite = await createViteServer({ root: rootDir, server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
}

app.use((error, _req, res, _next) => {
  const status = error.statusCode || 500;
  res.status(status).json({ error: error.message || 'server_error' });
});

if (isProduction) {
  app.get('/{*splat}', (_req, res) => res.sendFile(path.join(rootDir, 'dist', 'index.html')));
}

await initializeDatabase();
app.listen(port, '0.0.0.0', () => console.log(`Vyntrix server listening on ${port}`));
