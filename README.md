# Vyntrix Scripts

A fast, single-page React/Vite website for the Vyntrix Roblox scripting channel.

## Run locally

```bash
pnpm install
pnpm dev
```

The app runs on port 3000.

## Add a video or change a script link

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

The app tries to sync the latest uploads from the configured public YouTube RSS feed on load. It uses the verified Vyntrix channel ID in `siteConfig`, then merges any matching local catalog entries so your custom `scriptUrl` values stay attached. If a static host blocks cross-origin XML, the six seeded entries in `videos` remain available as the fallback. The thumbnail is generated automatically from `https://i.ytimg.com/vi/{id}/maxresdefault.jpg`, and the player is loaded only after the user clicks play. Update `siteConfig` in the same file to change the channel links, tagline, stats, or social destinations.

## Deploy

Build with `pnpm build`. The static output is written to `dist/` and can be deployed to any static host.
