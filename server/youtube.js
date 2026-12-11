import { siteConfig } from '../src/config.js';
import { getSetting, listVideos, upsertYouTubeVideo, updateSyncRun } from './db.js';

function apiKey() {
  return String(process.env.YOUTUBE_DATA_API_KEY || '').trim();
}

function youtubeUrl(pathname, params = {}) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${pathname}`);
  url.searchParams.set('key', apiKey());
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return url;
}

async function youtubeRequest(pathname, params) {
  if (!apiKey()) throw Object.assign(new Error('YOUTUBE_DATA_API_KEY is not configured.'), { statusCode: 503 });
  const response = await fetch(youtubeUrl(pathname, params));
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(payload.error?.message || 'YouTube API request failed.'), { statusCode: response.status });
  return payload;
}

export async function fetchChannelStats() {
  let payload = await youtubeRequest('channels', { part: 'statistics', id: siteConfig.channelId });
  if (!payload.items?.length) payload = await youtubeRequest('channels', { part: 'statistics', forHandle: siteConfig.handle.replace(/^@/, '') });
  const statistics = payload.items?.[0]?.statistics || {};
  return { subscribers: Number(statistics.subscriberCount || 0), hiddenSubscriberCount: Boolean(statistics.hiddenSubscriberCount), fetchedAt: new Date().toISOString() };
}

function parseDuration(value) {
  const match = String(value || '').match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return 0;
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
}

function formatDuration(seconds) {
  const total = Number(seconds || 0);
  if (!total) return 'watch';
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainder = total % 60;
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}` : `${minutes}:${String(remainder).padStart(2, '0')}`;
}

function isShortVideo(item) {
  const seconds = parseDuration(item.contentDetails?.duration);
  const title = String(item.snippet?.title || '').toLowerCase();
  const description = String(item.snippet?.description || '').toLowerCase();
  return seconds > 0 && seconds <= 60 || title.includes('#shorts') || description.includes('/shorts/');
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function descriptionUrls(text) {
  return [...String(text || '').matchAll(/https?:\/\/[^\s)\]}>,'"]+/gi)]
    .map((match) => match[0].replace(/[.,!?]+$/g, ''))
    .filter((url) => {
      try {
        const hostname = new URL(url).hostname.toLowerCase();
        return !hostname.includes('py.md') && !/^(?:www\.)?(?:youtube\.com|youtu\.be|discord\.gg|mediafire\.com|audiolibra)/i.test(hostname) && !hostname.includes('vyntrixhub');
      } catch {
        return false;
      }
    });
}

export function extractScriptLink(description, keywordPattern = 'SCRIPT HERE,GET SCRIPT,SCRIPT') {
  const text = String(description || '');
  const keywords = String(keywordPattern || 'SCRIPT HERE,GET SCRIPT,SCRIPT').split(/[\n,|]+/).map((item) => item.trim()).filter(Boolean);
  const candidates = descriptionUrls(text);
  for (const keyword of keywords) {
    const normalized = keyword.replace(/[：:：\-]+$/u, '').trim();
    const phrase = escapeRegExp(normalized).replace(/\s+/g, '\\s*');
    const match = text.match(new RegExp(phrase, 'iu'));
    if (match?.index !== undefined) {
      const afterKeyword = match.index + match[0].length;
      const candidate = candidates.find((url) => text.indexOf(url, afterKeyword) >= afterKeyword);
      if (candidate) return candidate;
    }
  }
  return candidates[0] || '';
}

async function uploadVideoIds() {
  let channel = await youtubeRequest('channels', { part: 'contentDetails', id: siteConfig.channelId });
  if (!channel.items?.length) channel = await youtubeRequest('channels', { part: 'contentDetails', forHandle: siteConfig.handle.replace(/^@/, '') });
  const uploads = channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) return [];
  const ids = [];
  let pageToken = '';
  for (let page = 0; page < 100; page += 1) {
    const payload = await youtubeRequest('playlistItems', { part: 'contentDetails,snippet', playlistId: uploads, maxResults: 50, ...(pageToken ? { pageToken } : {}) });
    payload.items?.forEach((item) => { if (item.contentDetails?.videoId) ids.push(item.contentDetails.videoId); });
    pageToken = payload.nextPageToken || '';
    if (!pageToken) break;
  }
  return ids;
}

async function fetchVideoDetails(ids) {
  const result = [];
  for (let index = 0; index < ids.length; index += 50) {
    const payload = await youtubeRequest('videos', { part: 'snippet,contentDetails,statistics', id: ids.slice(index, index + 50).join(',') });
    result.push(...(payload.items || []));
  }
  return result;
}

export async function syncYouTubeCatalog({ statsOnly = false, onlyMissing = false } = {}) {
  const existing = await listVideos({ includePrivate: true });
  const existingIds = new Set(existing.map((video) => video.id));
  const ids = statsOnly
    ? existing.map((video) => video.id)
    : (await uploadVideoIds()).filter((id) => !onlyMissing || !existingIds.has(id));
  const details = await fetchVideoDetails(ids);
  const keywordPattern = await getSetting('script_keyword_pattern') || 'SCRIPT HERE,GET SCRIPT,SCRIPT';
  const accepted = details.filter((item) => !isShortVideo(item));
  let synced = 0;
  let missing = 0;
  for (const item of accepted) {
    const description = item.snippet?.description || '';
    const durationSeconds = parseDuration(item.contentDetails?.duration);
    const extracted = statsOnly ? undefined : extractScriptLink(description, keywordPattern);
    const result = await upsertYouTubeVideo({
      id: item.id,
      title: item.snippet?.title || item.id,
      publishedAt: item.snippet?.publishedAt || new Date().toISOString(),
      description,
      duration: formatDuration(durationSeconds),
      durationSeconds,
      views: Number(item.statistics?.viewCount || 0),
      youtubeUrl: `https://www.youtube.com/watch?v=${item.id}`,
      extractedScriptUrl: extracted,
      isShort: false
    }, { statsOnly });
    synced += 1;
    if (result.missingScript) missing += 1;
  }
  const summary = { synced, missing, total: accepted.length, skippedShorts: details.length - accepted.length, statsOnly, completedAt: new Date().toISOString() };
  await updateSyncRun(summary);
  return summary;
}

export { parseDuration };
