# Vyntrix Scripts

A fast, single-page React/Vite website for the Vyntrix Roblox scripting channel.

## Run locally

```bash
pnpm install
pnpm dev
```

The app runs on port 3000.

## Add a video or change a script link

The easiest way to manage links is the protected owner dashboard at `/admin`. Open that page, choose **Sign in as owner**, complete Manus login with the allowlisted owner account, search for a video, paste its destination URL, and press **Save link**. There is no public signup: guests can browse the channel, but only the owner account can change links.

Open `src/config.js` and edit the `videos` array. Each item needs:

- `id`: the YouTube video ID from the URL after `v=`.
- `title`: the card title.
- `game`: the Roblox experience name.
- `category`: one of the existing filter labels, or a new label.
- `views`: a number used by the Popular sort.
- `publishedAt`: an ISO date used by the Newest sort.
- `publishedLabel`: the friendly label shown on the card.
- `duration`: the YouTube duration label.
- `scriptUrl`: the destination opened by the glowing **Get Script** button.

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

The catalog now includes the full public channel archive imported from the Videos tab. The app also tries to sync new uploads from the configured public YouTube RSS feed on load, while preserving the full local archive and its links. If a static host blocks cross-origin XML, the imported catalog still works normally. The thumbnail is generated automatically from `https://i.ytimg.com/vi/{id}/maxresdefault.jpg`, and the player is loaded only after the user clicks play. Update `siteConfig` in the same file to change the channel links, tagline, stats, or social destinations.

## Deploy

This version uses the included `Dockerfile` because owner login and saved link edits need a server and database. Local production assets are still built with `pnpm build`; the managed deployment runs `node server/index.js`, exposes `/api/health`, serves the public frontend, and protects `/admin` with Manus OAuth plus the owner allowlist. Guests do not need an account and there is no public signup.
