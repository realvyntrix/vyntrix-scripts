import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import jwt from 'jsonwebtoken';
import { initializeDatabase, listVideos, updateVideoLink, setVideoSyncMode, getSettings, getSetting, setSetting, saveSettings, findUserByEmail, findUserByIdentifier, findUserById, createMember, listMembers, setMemberActive, createSession, findSession, deleteSession, createPasswordReset, consumePasswordReset, updatePassword, recordScriptClick, getClickAnalytics } from './db.js';
import { hashPassword, verifyPassword, randomToken, safeName, normalizeEmail, validatePassword, hashToken, ownerEmail } from './auth.js';
import { fetchChannelStats, syncYouTubeCatalog } from './youtube.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 3000);
const app = express();
const publicStatsRefreshSetting = 'public_stats_refresh_at';
let catalogSyncPromise = null;
app.use(express.json({ limit: '128kb' }));

function getOrigin(req) {
  const protocol = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0];
  const host = String(req.headers['x-forwarded-host'] || req.headers.host).split(',')[0];
  return `${protocol}://${host}`;
}
function serializeCookie(name, value, maxAge, httpOnly = true) { return `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; ${httpOnly ? 'HttpOnly; ' : ''}SameSite=None; Secure`; }
function clearCookie(name) { return `${name}=; Max-Age=0; Path=/; HttpOnly; SameSite=None; Secure`; }
function readCookies(req) { return String(req.headers.cookie || '').split(';').reduce((cookies, part) => { const index = part.indexOf('='); if (index >= 0) cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim()); return cookies; }, {}); }
async function authUser(req) {
  const cookies = readCookies(req);
  if (cookies.vyntrix_session) {
    const user = await findSession(cookies.vyntrix_session);
    if (user) return { ...user, source: 'password' };
  }
  return null;
}
function csrfGuard(req, res, next) {
  const origin = String(req.headers.origin || '').trim();
  const referer = String(req.headers.referer || '').trim();
  const requestOrigin = getOrigin(req);
  if (origin && origin !== requestOrigin) return res.status(403).json({ error: 'csrf_origin_rejected' });
  if (!origin && referer) {
    try { if (new URL(referer).origin !== requestOrigin) return res.status(403).json({ error: 'csrf_origin_rejected' }); } catch { return res.status(403).json({ error: 'csrf_origin_rejected' }); }
  }
  next();
}
async function requireAuth(req, res, next) { const user = await authUser(req); if (!user) return res.status(401).json({ error: 'login_required' }); req.user = user; csrfGuard(req, res, next); }
async function requireOwner(req, res, next) { const user = await authUser(req); if (!user || user.role !== 'owner') return res.status(403).json({ error: 'owner_login_required' }); req.user = user; csrfGuard(req, res, next); }
async function issueSession(res, user) { const token = randomToken(32); const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30); await createSession(user.id, token, expiresAt); res.setHeader('Set-Cookie', serializeCookie('vyntrix_session', token, 60 * 60 * 24 * 30)); }

app.get('/api/health', (_req, res) => res.json({ ok: true }));
async function syncCatalogIfStale() {
  if (!process.env.YOUTUBE_DATA_API_KEY) return null;
  if (catalogSyncPromise) return catalogSyncPromise;
  catalogSyncPromise = (async () => {
    try {
      const raw = await getSetting('last_sync_summary');
      const lastSync = JSON.parse(raw || '{}').completedAt;
      if (lastSync && Date.now() - new Date(lastSync).getTime() < 5 * 60 * 1000) return;
      return await syncYouTubeCatalog({ onlyMissing: true });
    } catch (error) {
      console.error('Stale catalog sync failed:', error.message);
      return null;
    } finally {
      catalogSyncPromise = null;
    }
  })();
  return catalogSyncPromise;
}
app.get('/api/session', async (req, res, next) => { try { const user = await authUser(req); const settings = await getSettings(); res.json({ authenticated: Boolean(user), user: user ? { id: user.id, username: user.username, email: user.email, name: user.name, role: user.role } : null, settings: { gateScripts: settings.gateScripts, announcementEnabled: settings.announcementEnabled, announcementText: settings.announcementText } }); } catch (error) { next(error); } });
app.get('/api/me', async (req, res, next) => { try { const user = await authUser(req); if (!user) return res.status(401).json({ authenticated: false }); res.json({ authenticated: true, owner: user.role === 'owner', user: { id: user.id, username: user.username, name: user.name, email: user.email, role: user.role } }); } catch (error) { next(error); } });
app.get('/api/videos', async (req, res, next) => { try { await syncCatalogIfStale(); const settings = await getSettings(); const user = await authUser(req); const catalog = await listVideos(); const videos = settings.gateScripts && !user ? catalog.map((video) => ({ ...video, scriptUrl: '' })) : catalog; res.json({ videos, settings: { gateScripts: settings.gateScripts, announcementEnabled: settings.announcementEnabled, announcementText: settings.announcementText } }); } catch (error) { next(error); } });
app.get('/api/channel-stats', async (_req, res, next) => { try { const cached = JSON.parse(await getSetting('channel_stats_cache') || '{}'); if (cached.fetchedAt && Date.now() - new Date(cached.fetchedAt).getTime() < 5 * 60 * 1000) return res.json(cached); const stats = await fetchChannelStats(); await setSetting('channel_stats_cache', JSON.stringify(stats)); res.json(stats); } catch (error) { next(error); } });

app.post('/api/auth/signup', async (req, res, next) => { try { const email = normalizeEmail(req.body?.email); const passwordError = validatePassword(req.body?.password); if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' }); if (passwordError) return res.status(400).json({ error: passwordError }); if (email === ownerEmail()) return res.status(403).json({ error: 'That email is reserved for the owner account.' }); const user = await createMember({ email, name: safeName(req.body?.name), passwordHash: await hashPassword(req.body.password) }); await issueSession(res, user); res.status(201).json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } }); } catch (error) { next(error); } });
app.post('/api/auth/login', async (req, res, next) => { try { const user = await findUserByIdentifier(req.body?.identifier ?? req.body?.email); const password = String(req.body?.password || ''); let valid = Boolean(user?.active && user?.password_hash && await verifyPassword(password, user.password_hash)); if (!valid && user?.role === 'owner' && process.env.VYNTRIX_OWNER_PASSWORD_LEGACY) valid = password === process.env.VYNTRIX_OWNER_PASSWORD_LEGACY; if (!user || !user.active || !valid) return res.status(401).json({ error: 'username_or_password_invalid' }); await issueSession(res, user); res.json({ user: { id: user.id, username: user.username, email: user.email, name: user.name, role: user.role } }); } catch (error) { next(error); } });
app.post('/api/auth/forgot-password', async (req, res, next) => { try { const user = await findUserByEmail(req.body?.email); if (user?.password_hash) { const token = randomToken(32); await createPasswordReset(user.id, token, new Date(Date.now() + 1000 * 60 * 30)); } res.json({ ok: true, message: 'If that email is registered, a reset link can be issued privately by the account administrator.' }); } catch (error) { next(error); } });
app.post('/api/auth/reset-password', async (req, res, next) => { try { const passwordError = validatePassword(req.body?.password); if (passwordError) return res.status(400).json({ error: passwordError }); const user = await consumePasswordReset(req.body?.token); if (!user) return res.status(400).json({ error: 'reset_link_invalid_or_expired' }); await updatePassword(user.id, await hashPassword(req.body.password)); await issueSession(res, user); res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } }); } catch (error) { next(error); } });
app.post('/api/logout', csrfGuard, async (req, res, next) => { try { const cookies = readCookies(req); if (cookies.vyntrix_session) await deleteSession(cookies.vyntrix_session); res.setHeader('Set-Cookie', [clearCookie('vyntrix_session'), clearCookie('webdev_app_session')]); res.json({ ok: true }); } catch (error) { next(error); } });


app.get('/api/admin/settings', requireOwner, async (_req, res, next) => { try { res.json(await getSettings()); } catch (error) { next(error); } });
app.put('/api/admin/settings', requireOwner, async (req, res, next) => { try { res.json(await saveSettings({ gateScripts: Boolean(req.body?.gateScripts), keywordPattern: req.body?.keywordPattern, announcementEnabled: Boolean(req.body?.announcementEnabled), announcementText: req.body?.announcementText })); } catch (error) { next(error); } });
app.post('/api/admin/sync', requireOwner, async (_req, res, next) => { try { res.json(await syncYouTubeCatalog()); } catch (error) { next(error); } });
app.post('/api/admin/refresh-stats', requireOwner, async (_req, res, next) => { try { res.json(await syncYouTubeCatalog({ statsOnly: true })); } catch (error) { next(error); } });
app.post('/api/videos/refresh-stats', async (_req, res, next) => { try { const now = Date.now(); const lastRefresh = Number(await getSetting(publicStatsRefreshSetting) || 0); const waitSeconds = Math.ceil((60000 - (now - lastRefresh)) / 1000); if (lastRefresh && waitSeconds > 0) return res.status(429).json({ error: 'refresh_cooldown', retryAfterSeconds: waitSeconds }); await setSetting(publicStatsRefreshSetting, now); try { res.json(await syncYouTubeCatalog({ statsOnly: true })); } catch (error) { await setSetting(publicStatsRefreshSetting, 0); throw error; } } catch (error) { next(error); } });
app.put('/api/admin/videos/:id', requireOwner, async (req, res, next) => { try { res.json({ video: await setVideoSyncMode(req.params.id, req.body?.autoSyncEnabled, req.body?.scriptUrl) }); } catch (error) { next(error); } });
app.put('/api/videos/:id', requireOwner, async (req, res, next) => { try { res.json({ video: await updateVideoLink(req.params.id, req.body?.scriptUrl) }); } catch (error) { next(error); } });
app.get('/api/videos/:id/script-click', async (req, res, next) => { try { const user = await authUser(req); const settings = await getSettings(); if (settings.gateScripts && !user) return res.redirect(`/login?next=${encodeURIComponent(`/api/videos/${req.params.id}/script-click`)}`); const video = (await listVideos()).find((item) => item.id === req.params.id); if (!video?.scriptUrl) return res.status(404).send('Script link is not available.'); const cookies = readCookies(req); const visitorKey = cookies.vyntrix_visitor_id || randomToken(24); await recordScriptClick(video.id, { userId: user?.id || null, visitorKey }); if (!cookies.vyntrix_visitor_id) res.setHeader('Set-Cookie', serializeCookie('vyntrix_visitor_id', visitorKey, 60 * 60 * 24 * 365)); res.redirect(video.scriptUrl); } catch (error) { next(error); } });
app.get('/api/admin/members', requireOwner, async (_req, res, next) => { try { res.json({ members: await listMembers() }); } catch (error) { next(error); } });
app.put('/api/admin/members/:id', requireOwner, async (req, res, next) => { try { res.json({ member: await setMemberActive(req.params.id, req.body?.active) }); } catch (error) { next(error); } });
app.post('/api/admin/members/:id/reset', requireOwner, async (req, res, next) => { try { const token = randomToken(32); await createPasswordReset(req.params.id, token, new Date(Date.now() + 1000 * 60 * 30)); res.json({ resetUrl: `${getOrigin(req)}/login?reset=${token}` }); } catch (error) { next(error); } });
app.get('/api/admin/analytics', requireOwner, async (_req, res, next) => { try { res.json(await getClickAnalytics()); } catch (error) { next(error); } });

app.post('/api/scheduled/youtube-sync', async (req, res, next) => { try { const raw = readCookies(req).app_session_id; if (!raw || !process.env.MANUS_JWT_SECRET || !process.env.MANUS_PROJECT_ID || !process.env.MANUS_OAUTH_API_URL) return res.status(401).json({ error: 'scheduled_auth_required' }); const ticket = jwt.verify(raw, process.env.MANUS_JWT_SECRET, { algorithms: ['HS256'] }); if (ticket.appId && ticket.appId !== process.env.MANUS_PROJECT_ID) return res.status(401).json({ error: 'scheduled_auth_invalid' }); const identity = await fetch(`${process.env.MANUS_OAUTH_API_URL}/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jwt_token: raw, project_id: process.env.MANUS_PROJECT_ID }) }); if (!identity.ok) return res.status(401).json({ error: 'scheduled_identity_invalid' }); const scheduleUser = await identity.json(); if (!scheduleUser.taskUid) return res.status(401).json({ error: 'scheduled_identity_invalid' }); const summary = await syncYouTubeCatalog(); res.json({ ok: true, summary }); } catch (error) { next(error); } });

if (isProduction) app.use(express.static(path.join(rootDir, 'dist'))); else { const { createServer: createViteServer } = await import('vite'); const vite = await createViteServer({ root: rootDir, server: { middlewareMode: true, hmr: { protocol: 'wss', clientPort: 443 } }, appType: 'spa' }); app.use(vite.middlewares); }
app.use((error, _req, res, _next) => res.status(error.statusCode || 500).json({ error: error.message || 'server_error' }));
if (isProduction) app.get('/{*splat}', (_req, res) => res.sendFile(path.join(rootDir, 'dist', 'index.html')));
await initializeDatabase();
if (process.env.YOUTUBE_DATA_API_KEY && !process.env.VERCEL) {
  setTimeout(() => syncYouTubeCatalog().catch((error) => console.error('Initial YouTube sync failed:', error.message)), 15000);
  setInterval(() => syncYouTubeCatalog().catch((error) => console.error('Automatic YouTube sync failed:', error.message)), 5 * 60 * 1000);
}
if (!process.env.VERCEL) app.listen(port, '0.0.0.0', () => console.log(`Vyntrix server listening on ${port}`));

export default app;
