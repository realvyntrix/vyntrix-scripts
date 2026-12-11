import mysql from 'mysql2/promise';
import { videos as seedVideos } from '../src/config.js';
import { hashPassword, hashToken, normalizeEmail, normalizeUsername, ownerEmail, ownerUsername } from './auth.js';

let pool;
let memoryVideos = seedVideos.map((video) => ({ ...video, scriptUrl: '', description: '', autoSyncEnabled: true, scriptSource: 'none', durationSeconds: 0, missingScript: true }));
const memoryUsers = [];
const memorySessions = new Map();
const memoryResets = new Map();
const memoryClicks = [];
const memorySettings = { gate_scripts: '0', script_keyword_pattern: 'SCRIPT HERE,GET SCRIPT,SCRIPT', announcement_enabled: '0', announcement_text: '', last_sync_summary: '{}' };

function getPool() {
  if (pool || !process.env.DATABASE_URL) return pool;
  const url = new URL(process.env.DATABASE_URL);
  pool = mysql.createPool({ host: url.hostname, port: Number(url.port || 3306), user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), database: url.pathname.replace(/^\//, ''), ssl: { rejectUnauthorized: false }, waitForConnections: true, connectionLimit: 5, maxIdle: 3, idleTimeout: 240000, enableKeepAlive: true });
  return pool;
}

async function addColumn(db, sql) {
  try { await db.query(sql); } catch (error) { if (!/duplicate column|already exists/i.test(error.message)) throw error; }
}

function toApiVideo(row) {
  const publishedAt = row.published_at instanceof Date ? row.published_at.toISOString() : row.published_at;
  return {
    id: row.id, title: row.title, game: row.game, views: Number(row.views || 0), publishedAt,
    publishedLabel: row.published_label || (publishedAt ? new Date(publishedAt).toLocaleDateString() : 'channel archive'),
    duration: row.duration || 'watch', durationSeconds: Number(row.duration_seconds || 0), scriptUrl: row.script_url || '',
    autoSyncEnabled: Boolean(row.auto_sync_enabled), scriptSource: row.script_source || 'none', description: row.description || '',
    missingScript: Boolean(row.auto_sync_enabled && !row.script_url), youtubeUrl: row.youtube_url || `https://www.youtube.com/watch?v=${row.id}`,
    lastSyncedAt: row.last_synced_at, sortOrder: Number(row.sort_order || 0)
  };
}

const videoSelect = 'id, title, game, views, published_at, published_label, duration, duration_seconds, description, script_url, auto_sync_enabled, script_source, youtube_url, last_synced_at, sort_order';

export async function initializeDatabase() {
  const db = getPool();
  if (!db) {
    if (!memoryUsers.some((user) => user.email === ownerEmail())) memoryUsers.push({ id: 'owner', username: ownerUsername(), email: ownerEmail(), name: 'Vyntrix Owner', role: 'owner', password_hash: null, active: true });
    return;
  }
  await db.query(`CREATE TABLE IF NOT EXISTS videos (id VARCHAR(32) PRIMARY KEY, title TEXT NOT NULL, game VARCHAR(255) NOT NULL, views BIGINT NOT NULL DEFAULT 0, published_at DATETIME NULL, published_label VARCHAR(80) NOT NULL, duration VARCHAR(20) NOT NULL, script_url TEXT NOT NULL, sort_order INT NOT NULL DEFAULT 0, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`);
  await addColumn(db, 'ALTER TABLE videos ADD COLUMN duration_seconds INT NOT NULL DEFAULT 0');
  await addColumn(db, 'ALTER TABLE videos ADD COLUMN description MEDIUMTEXT NOT NULL');
  await addColumn(db, 'ALTER TABLE videos ADD COLUMN auto_sync_enabled BOOLEAN NOT NULL DEFAULT TRUE');
  await addColumn(db, "ALTER TABLE videos ADD COLUMN script_source VARCHAR(24) NOT NULL DEFAULT 'manual'");
  await addColumn(db, 'ALTER TABLE videos ADD COLUMN youtube_url VARCHAR(255) NOT NULL DEFAULT \'\'');
  await addColumn(db, 'ALTER TABLE videos ADD COLUMN last_synced_at DATETIME NULL');
  await db.query(`CREATE TABLE IF NOT EXISTS users (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, email VARCHAR(255) NOT NULL UNIQUE, name VARCHAR(80) NOT NULL, password_hash TEXT NULL, role ENUM('owner','member') NOT NULL DEFAULT 'member', active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`);
  await addColumn(db, 'ALTER TABLE users ADD COLUMN username VARCHAR(80) NULL');
  try { await db.query('CREATE UNIQUE INDEX users_username_unique ON users (username)'); } catch (error) { if (!/duplicate|already exists/i.test(error.message)) throw error; }
  await db.query(`CREATE TABLE IF NOT EXISTS sessions (token_hash CHAR(64) PRIMARY KEY, user_id BIGINT UNSIGNED NOT NULL, expires_at DATETIME NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX sessions_user_idx (user_id), INDEX sessions_expiry_idx (expires_at))`);
  await db.query(`CREATE TABLE IF NOT EXISTS password_resets (token_hash CHAR(64) PRIMARY KEY, user_id BIGINT UNSIGNED NOT NULL, expires_at DATETIME NOT NULL, used_at DATETIME NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX resets_user_idx (user_id))`);
  await db.query(`CREATE TABLE IF NOT EXISTS script_clicks (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, video_id VARCHAR(32) NOT NULL, user_id BIGINT UNSIGNED NULL, visitor_key CHAR(64) NOT NULL, clicked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX clicks_video_idx (video_id), INDEX clicks_user_idx (user_id), INDEX clicks_time_idx (clicked_at))`);
  await db.query(`CREATE TABLE IF NOT EXISTS app_settings (setting_key VARCHAR(80) PRIMARY KEY, setting_value TEXT NOT NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`);
  const [ownerRows] = await db.query('SELECT id FROM users WHERE email = ?', [ownerEmail()]);
  if (!ownerRows.length) await db.query('INSERT INTO users (username, email, name, role, active) VALUES (?, ?, ?, \'owner\', TRUE)', [ownerUsername(), ownerEmail(), 'Vyntrix Owner']);
  else await db.query('UPDATE users SET username = ? WHERE email = ? AND (username IS NULL OR username = \'\')', [ownerUsername(), ownerEmail()]);
  if (process.env.VYNTRIX_OWNER_PASSWORD) await db.query('UPDATE users SET password_hash = ? WHERE email = ? AND role = \'owner\'', [await hashPassword(process.env.VYNTRIX_OWNER_PASSWORD), ownerEmail()]);
  await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('gate_scripts', '0'), ('script_keyword_pattern', 'SCRIPT HERE,GET SCRIPT,SCRIPT'), ('announcement_enabled', '0'), ('announcement_text', ''), ('last_sync_summary', '{}') ON DUPLICATE KEY UPDATE setting_key = VALUES(setting_key)");
  await db.query("UPDATE videos SET script_url = '', auto_sync_enabled = TRUE, script_source = 'none' WHERE script_url LIKE 'https://py.md/%' AND script_source = 'manual'");
  for (const video of seedVideos) {
    await db.query(`INSERT INTO videos (id, title, game, views, published_at, published_label, duration, duration_seconds, description, script_url, sort_order, youtube_url, auto_sync_enabled, script_source) VALUES (?, ?, ?, ?, ?, ?, ?, 0, '', '', ?, ?, TRUE, 'none') ON DUPLICATE KEY UPDATE title = VALUES(title), game = VALUES(game), views = GREATEST(views, VALUES(views)), published_at = VALUES(published_at), published_label = VALUES(published_label), duration = VALUES(duration), sort_order = VALUES(sort_order), youtube_url = VALUES(youtube_url)`, [video.id, video.title, video.game, video.views || 0, video.publishedAt ? new Date(video.publishedAt) : null, video.publishedLabel || 'channel archive', video.duration || 'watch', video.sortOrder || 0, `https://www.youtube.com/watch?v=${video.id}`]);
  }
}

export async function listVideos({ includePrivate = false } = {}) {
  const db = getPool();
  if (!db) return memoryVideos.map((video) => ({ ...video }));
  const [rows] = await db.query(`SELECT ${videoSelect} FROM videos ORDER BY published_at DESC, sort_order ASC, title ASC`);
  return rows.map(toApiVideo).map((video) => includePrivate ? video : ({ ...video, description: undefined }));
}

export async function updateVideoLink(id, scriptUrl) {
  const normalized = String(scriptUrl || '').trim();
  if (normalized && !/^https?:\/\/[^\s]+$/i.test(normalized)) throw Object.assign(new Error('Enter a complete http(s) URL.'), { statusCode: 400 });
  const db = getPool();
  if (!db) {
    const match = memoryVideos.find((video) => video.id === id); if (!match) throw Object.assign(new Error('Video not found.'), { statusCode: 404 });
    match.scriptUrl = normalized; match.autoSyncEnabled = false; match.scriptSource = normalized ? 'manual' : 'none'; return { ...match };
  }
  const [result] = await db.query("UPDATE videos SET script_url = ?, auto_sync_enabled = FALSE, script_source = 'manual' WHERE id = ?", [normalized, id]);
  if (!result.affectedRows) throw Object.assign(new Error('Video not found.'), { statusCode: 404 });
  const [rows] = await db.query(`SELECT ${videoSelect} FROM videos WHERE id = ?`, [id]); return toApiVideo(rows[0]);
}

export async function upsertYouTubeVideo(data, { statsOnly = false } = {}) {
  const db = getPool();
  let existing;
  if (db) {
    const [rows] = await db.query(`SELECT ${videoSelect} FROM videos WHERE id = ?`, [data.id]);
    existing = rows[0] ? toApiVideo(rows[0]) : null;
  } else {
    existing = memoryVideos.find((video) => video.id === data.id);
  }
  const shouldAutoSync = existing ? existing.autoSyncEnabled : true;
  const nextScript = statsOnly ? (existing?.scriptUrl || '') : (shouldAutoSync ? (data.extractedScriptUrl || '') : (existing?.scriptUrl || ''));
  const source = statsOnly ? (existing?.scriptSource || (nextScript ? 'manual' : 'none')) : (shouldAutoSync ? (data.extractedScriptUrl ? 'description' : 'none') : (existing?.scriptSource || (nextScript ? 'manual' : 'none')));
  const description = statsOnly ? (existing?.description || '') : (data.description || '');
  const missingScript = shouldAutoSync && !nextScript;
  const publishedAt = data.publishedAt ? new Date(data.publishedAt) : null;
  const game = existing?.game || String(data.title || '').split('|')[0].replace(/^BEST\s+/i, '').trim().slice(0, 255) || 'Roblox';
  const sortOrder = existing?.sortOrder ?? -1;
  if (!db) {
    const index = memoryVideos.findIndex((video) => video.id === data.id);
    const next = { ...(index >= 0 ? memoryVideos[index] : {}), ...data, description, game, scriptUrl: nextScript, autoSyncEnabled: shouldAutoSync, scriptSource: source, missingScript, sortOrder, publishedLabel: data.publishedAt ? 'recent upload' : 'channel archive', lastSyncedAt: new Date().toISOString() };
    if (index >= 0) memoryVideos[index] = next; else memoryVideos.unshift(next);
    return next;
  }
  await db.query(`INSERT INTO videos (id, title, game, views, published_at, published_label, duration, duration_seconds, description, script_url, auto_sync_enabled, script_source, youtube_url, last_synced_at, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?) ON DUPLICATE KEY UPDATE title = VALUES(title), game = VALUES(game), views = VALUES(views), published_at = VALUES(published_at), published_label = VALUES(published_label), duration = VALUES(duration), duration_seconds = VALUES(duration_seconds), description = IF(VALUES(description) = '', description, VALUES(description)), script_url = IF(auto_sync_enabled, VALUES(script_url), script_url), script_source = IF(auto_sync_enabled, VALUES(script_source), script_source), youtube_url = VALUES(youtube_url), last_synced_at = NOW()`, [data.id, data.title, game, data.views || 0, publishedAt, data.publishedAt ? 'recent upload' : 'channel archive', data.duration || 'watch', data.durationSeconds || 0, description, nextScript, shouldAutoSync, source, data.youtubeUrl || `https://www.youtube.com/watch?v=${data.id}`, sortOrder]);
  const [rows] = await db.query(`SELECT ${videoSelect} FROM videos WHERE id = ?`, [data.id]); return { ...toApiVideo(rows[0]), missingScript };
}

export async function setVideoSyncMode(id, autoSyncEnabled, scriptUrl) {
  const db = getPool();
  const enabled = Boolean(autoSyncEnabled);
  const normalized = String(scriptUrl || '').trim();
  if (!enabled && normalized && !/^https?:\/\/[^\s]+$/i.test(normalized)) throw Object.assign(new Error('Enter a complete http(s) URL.'), { statusCode: 400 });
  if (!db) {
    const video = memoryVideos.find((item) => item.id === id); if (!video) throw Object.assign(new Error('Video not found.'), { statusCode: 404 });
    video.autoSyncEnabled = enabled; if (enabled) { video.scriptUrl = ''; video.scriptSource = 'none'; video.missingScript = true; } else { video.scriptUrl = normalized; video.scriptSource = 'manual'; } return { ...video };
  }
  const [result] = await db.query(enabled ? "UPDATE videos SET auto_sync_enabled = TRUE, script_url = '', script_source = 'none' WHERE id = ?" : "UPDATE videos SET auto_sync_enabled = FALSE, script_url = ?, script_source = 'manual' WHERE id = ?", enabled ? [id] : [normalized, id]);
  if (!result.affectedRows) throw Object.assign(new Error('Video not found.'), { statusCode: 404 });
  const [rows] = await db.query(`SELECT ${videoSelect} FROM videos WHERE id = ?`, [id]); return toApiVideo(rows[0]);
}

export async function getSetting(key) {
  const db = getPool(); if (!db) return memorySettings[key] || '';
  const [rows] = await db.query('SELECT setting_value FROM app_settings WHERE setting_key = ?', [key]); return rows[0]?.setting_value || '';
}

export async function setSetting(key, value) {
  const db = getPool();
  if (!db) { memorySettings[key] = String(value); return String(value); }
  await db.query('INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)', [key, String(value)]);
  return String(value);
}

export async function getSettings() {
  const db = getPool(); if (!db) return { gateScripts: memorySettings.gate_scripts === '1', keywordPattern: memorySettings.script_keyword_pattern, announcementEnabled: memorySettings.announcement_enabled === '1', announcementText: memorySettings.announcement_text, lastSyncSummary: JSON.parse(memorySettings.last_sync_summary || '{}') };
  const [rows] = await db.query('SELECT setting_key, setting_value FROM app_settings'); const values = Object.fromEntries(rows.map((row) => [row.setting_key, row.setting_value]));
  return { gateScripts: values.gate_scripts === '1', keywordPattern: values.script_keyword_pattern || 'SCRIPT HERE,GET SCRIPT,SCRIPT', announcementEnabled: values.announcement_enabled === '1', announcementText: values.announcement_text || '', lastSyncSummary: JSON.parse(values.last_sync_summary || '{}') };
}

export async function saveSettings({ gateScripts, keywordPattern, announcementEnabled, announcementText }) {
  const db = getPool(); const values = { gate_scripts: gateScripts ? '1' : '0', script_keyword_pattern: String(keywordPattern || 'SCRIPT HERE,GET SCRIPT,SCRIPT').slice(0, 240) };
  values.announcement_enabled = announcementEnabled ? '1' : '0';
  values.announcement_text = String(announcementText || '').trim().slice(0, 500);
  if (!db) { Object.assign(memorySettings, values); return getSettings(); }
  for (const [key, value] of Object.entries(values)) await db.query('INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)', [key, value]);
  return getSettings();
}

export async function updateSyncRun(summary) {
  const db = getPool(); memorySettings.last_sync_summary = JSON.stringify(summary);
  if (db) await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('last_sync_summary', ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)", [JSON.stringify(summary)]);
}

export async function findUserByEmail(email) {
  const normalized = normalizeEmail(email); const db = getPool();
  if (!db) return memoryUsers.find((user) => user.email === normalized) || null;
  const [rows] = await db.query('SELECT id, username, email, name, password_hash, role, active, created_at FROM users WHERE email = ?', [normalized]); return rows[0] || null;
}

export async function findUserByIdentifier(identifier) {
  const value = String(identifier || '').trim();
  const db = getPool();
  if (!db) return memoryUsers.find((user) => user.email === normalizeEmail(value) || user.username === normalizeUsername(value)) || null;
  const [rows] = await db.query('SELECT id, username, email, name, password_hash, role, active, created_at FROM users WHERE email = ? OR username = ?', [normalizeEmail(value), normalizeUsername(value)]);
  return rows[0] || null;
}

export async function findUserById(id) {
  const db = getPool(); if (!db) return memoryUsers.find((user) => String(user.id) === String(id)) || null;
  const [rows] = await db.query('SELECT id, username, email, name, password_hash, role, active, created_at FROM users WHERE id = ?', [id]); return rows[0] || null;
}

export async function createMember({ email, name, passwordHash }) {
  const normalized = normalizeEmail(email); const db = getPool();
  if (!db) { if (memoryUsers.some((user) => user.email === normalized)) throw Object.assign(new Error('An account with that email already exists.'), { statusCode: 409 }); const user = { id: String(Date.now()), username: null, email: normalized, name, password_hash: passwordHash, role: 'member', active: true }; memoryUsers.push(user); return user; }
  try { const [result] = await db.query('INSERT INTO users (email, name, password_hash, role, active) VALUES (?, ?, ?, \'member\', TRUE)', [normalized, name, passwordHash]); return findUserById(result.insertId); } catch (error) { if (error.code === 'ER_DUP_ENTRY') throw Object.assign(new Error('An account with that email already exists.'), { statusCode: 409 }); throw error; }
}

export async function listMembers() {
  const db = getPool(); if (!db) return memoryUsers.filter((user) => user.role === 'member').map((user) => ({ id: user.id, email: user.email, name: user.name, active: user.active, created_at: user.created_at }));
  const [rows] = await db.query("SELECT id, email, name, active, created_at FROM users WHERE role = 'member' ORDER BY created_at DESC"); return rows;
}

export async function setMemberActive(id, active) {
  const db = getPool(); if (!db) { const user = memoryUsers.find((item) => String(item.id) === String(id)); if (!user) throw Object.assign(new Error('Member not found.'), { statusCode: 404 }); user.active = Boolean(active); return user; }
  const [result] = await db.query("UPDATE users SET active = ? WHERE id = ? AND role = 'member'", [Boolean(active), id]); if (!result.affectedRows) throw Object.assign(new Error('Member not found.'), { statusCode: 404 }); return findUserById(id);
}

export async function createSession(userId, token, expiresAt) {
  const db = getPool(); if (!db) { memorySessions.set(hashToken(token), { userId, expiresAt: new Date(expiresAt).getTime() }); return; }
  await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)', [hashToken(token), userId, expiresAt]);
}

export async function findSession(token) {
  const db = getPool();
  if (!db) { const session = memorySessions.get(hashToken(token)); if (!session || session.expiresAt <= Date.now()) { memorySessions.delete(hashToken(token)); return null; } const user = memoryUsers.find((item) => String(item.id) === String(session.userId) && item.active); return user || null; }
  const [rows] = await db.query('SELECT s.user_id, u.id, u.username, u.email, u.name, u.role, u.active FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > NOW() AND u.active = TRUE', [hashToken(token)]); return rows[0] || null;
}

export async function deleteSession(token) { const db = getPool(); if (db) await db.query('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]); else memorySessions.delete(hashToken(token)); }

export async function createPasswordReset(userId, token, expiresAt) { const db = getPool(); if (db) await db.query('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)', [hashToken(token), userId, expiresAt]); else memoryResets.set(hashToken(token), { userId, expiresAt: new Date(expiresAt).getTime() }); }

export async function consumePasswordReset(token) {
  const db = getPool();
  if (!db) { const key = hashToken(token); const reset = memoryResets.get(key); if (!reset || reset.expiresAt <= Date.now()) { memoryResets.delete(key); return null; } memoryResets.delete(key); return findUserById(reset.userId); }
  const key = hashToken(token);
  const [result] = await db.query('UPDATE password_resets SET used_at = NOW() WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()', [key]);
  if (!result.affectedRows) return null;
  const [rows] = await db.query('SELECT user_id FROM password_resets WHERE token_hash = ?', [key]);
  return rows[0] ? findUserById(rows[0].user_id) : null;
}

export async function updatePassword(userId, passwordHash) { const db = getPool(); if (db) await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]); else { const user = memoryUsers.find((item) => String(item.id) === String(userId)); if (user) user.password_hash = passwordHash; } }

export async function recordScriptClick(videoId, { userId = null, visitorKey }) {
  const key = String(visitorKey || '').slice(0, 64);
  const db = getPool();
  if (!db) { memoryClicks.push({ videoId, userId: userId ? String(userId) : null, visitorKey: key, clickedAt: new Date().toISOString() }); return; }
  await db.query('INSERT INTO script_clicks (video_id, user_id, visitor_key) VALUES (?, ?, ?)', [videoId, userId || null, key]);
}

export async function getClickAnalytics() {
  const db = getPool();
  if (!db) {
    const byVideo = new Map();
    for (const click of memoryClicks) {
      const current = byVideo.get(click.videoId) || { videoId: click.videoId, clicks: 0, visitors: new Set() };
      current.clicks += 1; current.visitors.add(click.userId || click.visitorKey); byVideo.set(click.videoId, current);
    }
    const rows = memoryVideos.map((video) => { const item = byVideo.get(video.id); return { videoId: video.id, title: video.title, clicks: item?.clicks || 0, uniqueVisitors: item?.visitors.size || 0 }; }).sort((a, b) => b.clicks - a.clicks);
    return { totalClicks: rows.reduce((sum, row) => sum + row.clicks, 0), uniqueVisitors: new Set(memoryClicks.map((click) => click.userId || click.visitorKey)).size, videos: rows };
  }
  const [rows] = await db.query(`SELECT v.id AS videoId, v.title, COUNT(sc.id) AS clicks, COUNT(DISTINCT COALESCE(CAST(sc.user_id AS CHAR), sc.visitor_key)) AS uniqueVisitors FROM videos v LEFT JOIN script_clicks sc ON sc.video_id = v.id GROUP BY v.id, v.title ORDER BY clicks DESC, v.title ASC`);
  return { totalClicks: rows.reduce((sum, row) => sum + Number(row.clicks || 0), 0), uniqueVisitors: Number((await db.query('SELECT COUNT(DISTINCT COALESCE(CAST(user_id AS CHAR), visitor_key)) AS count FROM script_clicks'))[0][0]?.count || 0), videos: rows.map((row) => ({ videoId: row.videoId, title: row.title, clicks: Number(row.clicks || 0), uniqueVisitors: Number(row.uniqueVisitors || 0) })) };
}
