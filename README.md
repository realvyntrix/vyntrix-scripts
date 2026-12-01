# Vyntrix Scripts

A fast, single-page React/Vite website for the Vyntrix Roblox scripting channel.

## Run locally

```bash
pnpm install
pnpm dev
```

The app runs on port 3000.

## Add a video or change a script link

The protected owner dashboard at `/admin` controls links, members, sync, cached statistics, and settings. Members can create accounts at `/login`. The owner signs in through that same form with the username `Vyntrix` and the owner password. Guests can still browse, and only the owner account can change catalog data.

Open `src/config.js` and edit the `videos` array. Each item needs:

- `id`: the YouTube video ID from the URL after `v=`.
- `title`: the card title.
- `game`: the Roblox experience name.
- `views`: a number used by the Popular sort.
- `publishedAt`: an ISO date used by the Newest sort.
- `publishedLabel`: the friendly label shown on the card.
- `duration`: the YouTube duration label.
- `scriptUrl`: optional seed data only; the live destination is synced from the video's YouTube description, or set as a manual owner override in `/admin`.

Example:

```js
{
  id: 'YOUR_VIDEO_ID',
  title: 'Your Roblox Script Showcase',
  game: 'Your Game',
  category: 'Auto Farm',
  views: 0,
  publishedAt: '2026-12-01T12:00:00+08:00',
  publishedLabel: 'just now',
  duration: '4:20',
  scriptUrl: 'https://your-script-destination.example'
}
```

The catalog includes the full public channel archive imported from the Videos tab. The server-backed upgrade can sync uploads, descriptions, durations, and cached view counts through the YouTube Data API. See [YOUTUBE_SYNC.md](YOUTUBE_SYNC.md) for API-key setup, scheduled heartbeat behavior, parser keywords, manual overrides, member access, and reset-link behavior. The thumbnail is generated automatically from `https://i.ytimg.com/vi/{id}/maxresdefault.jpg`, and the player is loaded only after the user clicks play. Update `siteConfig` in the same file to change the channel links, tagline, stats, or social destinations.

## Deploy

This version uses the included `Dockerfile` because member login, owner controls, YouTube sync, and saved link edits need a server and database. Local production assets are still built with `pnpm build`; the managed deployment runs `node server/index.js`, exposes `/api/health`, serves the public frontend, and protects owner mutations with the allowlisted owner record, username login, and a hashed owner password. Guests do not need an account.
