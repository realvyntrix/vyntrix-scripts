import mysql from 'mysql2/promise';
import { videos as seedVideos } from '../src/config.js';

let pool;
let memoryVideos = seedVideos.map((video) => ({ ...video }));

function toApiVideo(row) {
  return {
    id: row.id,
    title: row.title,
    game: row.game,
    views: Number(row.views || 0),
    publishedAt: row.published_at instanceof Date ? row.published_at.toISOString() : row.published_at,
    publishedLabel: row.published_label,
    duration: row.duration,
    scriptUrl: row.script_url,
    sortOrder: Number(row.sort_order || 0)
  };
}

function getPool() {
  if (pool || !process.env.DATABASE_URL) return pool;
  const url = new URL(process.env.DATABASE_URL);
  pool = mysql.createPool({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ''),
    ssl: { rejectUnauthorized: false },
    waitForConnections: true,
    connectionLimit: 5,
    maxIdle: 3,
    idleTimeout: 240000,
    enableKeepAlive: true
  });
  return pool;
}

export async function initializeDatabase() {
  const db = getPool();
  if (!db) return;

  await db.query(`
    CREATE TABLE IF NOT EXISTS videos (
      id VARCHAR(32) PRIMARY KEY,
      title TEXT NOT NULL,
      game VARCHAR(255) NOT NULL,
      views INT NOT NULL DEFAULT 0,
      published_at DATETIME NULL,
      published_label VARCHAR(80) NOT NULL,
      duration VARCHAR(20) NOT NULL,
      script_url TEXT NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  for (const video of seedVideos) {
    await db.query(
      `INSERT INTO videos (id, title, game, views, published_at, published_label, duration, script_url, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title), game = VALUES(game), views = VALUES(views),
         published_at = VALUES(published_at), published_label = VALUES(published_label),
         duration = VALUES(duration), sort_order = VALUES(sort_order)`,
      [video.id, video.title, video.game, video.views || 0, video.publishedAt ? new Date(video.publishedAt) : null, video.publishedLabel || 'channel archive', video.duration || 'watch', video.scriptUrl || '', video.sortOrder || 0]
    );
  }
}

export async function listVideos() {
  const db = getPool();
  if (!db) return memoryVideos.map((video) => ({ ...video }));
  const [rows] = await db.query('SELECT id, title, game, views, published_at, published_label, duration, script_url, sort_order FROM videos ORDER BY sort_order ASC');
  return rows.map(toApiVideo);
}

export async function updateVideoLink(id, scriptUrl) {
  const normalized = String(scriptUrl || '').trim();
  if (!/^https?:\/\/[^\s]+$/i.test(normalized)) {
    const error = new Error('Enter a complete http(s) URL.');
    error.statusCode = 400;
    throw error;
  }

  const db = getPool();
  if (!db) {
    const match = memoryVideos.find((video) => video.id === id);
    if (!match) {
      const error = new Error('Video not found.');
      error.statusCode = 404;
      throw error;
    }
    match.scriptUrl = normalized;
    return { ...match };
  }

  const [result] = await db.query('UPDATE videos SET script_url = ? WHERE id = ?', [normalized, id]);
  if (!result.affectedRows) {
    const error = new Error('Video not found.');
    error.statusCode = 404;
    throw error;
  }
  const [rows] = await db.query('SELECT id, title, game, views, published_at, published_label, duration, script_url, sort_order FROM videos WHERE id = ?', [id]);
  return toApiVideo(rows[0]);
}
