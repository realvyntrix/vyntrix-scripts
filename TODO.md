# Vyntrix Scripts upgrade outcomes

- [x] Preserve the existing public Vyntrix neon/glass UI, hero, video cards, search/sort behavior, responsive layouts, and social footer while extending the app.

- [x] Add a modern `/login` experience matching the existing vibrant glass/neon style with one shared sign-in form accepting the owner username `Vyntrix` or a member email, member signup, and forgot-password flow; do not use Manus owner OAuth. Support two roles: the allowlisted owner has full control; members can log in and browse. Use hashed passwords, protected routes, secure sessions, and no public owner self-promotion.

- [ ] Extend the owner dashboard with sync controls, member management, settings, and per-video script-link controls. Guests and members must not be able to edit catalog data.

- [ ] Add an optional settings toggle that gates every Get Script destination behind a logged-in member or owner session, while leaving public browsing available.

- [ ] Connect server-side YouTube Data API access to the existing Vyntrix channel ID. Automatically import new non-Shorts uploads, preserve existing manual overrides, and provide an idempotent scheduled sync handler suitable for a 5–10 minute published heartbeat schedule, plus a server-side seven-minute automatic refresh loop.

- [ ] Cache YouTube view counts in the database. Display cached counts on each card, refresh the public catalog automatically every 30–60 seconds without a page reload, and provide an owner-only Refresh stats action that respects API quota.

- [ ] Read each video's YouTube description and extract HTTP(S) script URLs from flexible case-insensitive lines such as `SCRIPT HERE:`, `SCRIPT:`, and `GET SCRIPT:`. Make the keyword pattern configurable.

- [x] Add an owner-only Sync latest uploads + descriptions action that processes the existing archive and new uploads. Add a per-video Auto-sync from description toggle defaulting ON; manual overrides must never be overwritten. Show missing-link warnings in the dashboard.

- [ ] Re-check descriptions during scheduled syncs and update auto-synced links when the YouTube description changes, without changing manual overrides. Re-check descriptions automatically every seven minutes and expose server-side Get Script click analytics to the owner.

- [ ] Provide a short YouTube setup guide covering the API key secret, channel ID, description patterns, scheduled sync activation after publication, quota-aware caching, manual overrides, and troubleshooting.
