# Vyntrix Scripts upgrade plan

## Goal

Extend the existing Vyntrix Scripts website without changing the current public visual language, video-card layout, hero, library, or responsive behavior. Add a real member/owner account layer, YouTube Data API synchronization, cached view statistics, and description-driven script-link synchronization.

## Product and design decisions

- **Design movement:** preserve the existing neon glassmorphism control-room aesthetic; new auth and settings surfaces are compact glass panels using the existing purple/cyan/magenta tokens.
- **Core principles:** public browsing stays fast and familiar; private actions are explicit; automation is reversible; manual overrides always win; API data is cached rather than fetched per card.
- **Color philosophy:** cyan signals live/healthy sync, purple signals controls, magenta/orange signals warnings or missing script links.
- **Layout paradigm:** retain the existing asymmetric hero/library composition; add `/login` as a focused single-panel entry surface and extend `/admin` with tabbed control-room panels rather than introducing a new visual system.
- **Signature elements:** keep the V mark, orbit/glow motifs, monospace status labels, glass borders, and animated ambient background.
- **Interaction philosophy:** owner controls expose sync status and safety states; member-facing login and optional script-link gating are clear but low-friction.
- **Animation:** reuse current reveal/hover motion; avoid distracting dashboard animation and respect reduced motion.
- **Typography:** preserve Space Grotesk for UI/headlines and DM Mono for status, IDs, timestamps, and sync diagnostics.
- **Brand essence:** Vyntrix is the fast, verified bridge from Roblox discovery to usable scripting resources; energetic, technical, direct.
- **Brand voice:** “Your next drop is already indexed.” and “Manual overrides stay yours.”
- **Wordmark/mark:** preserve the existing V brand mark and wordmark exactly.
- **Signature brand color:** electric cyan used for live states and primary data health.

## Implementation

### Backend

- Keep Express and the managed MySQL database.
- Add additive schema migration logic for `users`, `sessions`, `password_resets`, `script_clicks`, `app_settings`, and new video metadata columns.
- Use Node `crypto.scrypt` for password hashing, random token hashes for sessions/reset links, constant-time comparisons, and secure HTTP-only cookies.
- Keep an allowlisted owner record with username `Vyntrix`, initialize its password as a secure scrypt hash, and authenticate the owner through the same hashed-password session system as members. Do not expose Manus owner OAuth.
- Add role middleware for owner/member routes, generic forgot-password request handling, and reset-token redemption. Email delivery is optional/configurable; without an email provider, the app records a reset request and exposes an owner-safe setup path in the guide instead of leaking whether an address exists.
- Add YouTube Data API client using server-side `YOUTUBE_DATA_API_KEY`, channel ID from the existing config, and a configurable keyword pattern.
- Fetch uploads, snippets, content details, and statistics in batches; exclude videos with Shorts-like URLs where known and videos at or below the short-duration threshold. Preserve manual overrides and `auto_sync_enabled = 0` rows.
- Parse descriptions case-insensitively with flexible spaces, punctuation, brackets, and emoji around configurable keywords. Validate extracted links as HTTP(S), prefer the first matching URL, and record missing-link warnings.
- Add owner routes for sync-all, sync-one, refresh-stats, settings, member management, per-video auto/manual mode, click analytics, and dashboard summaries. Route every Get Script destination through a server-side counting redirect.
- Run the same YouTube sync service 15 seconds after startup and every seven minutes while the server is running so description links update without manual per-video work.
- Add an idempotent `POST /api/scheduled/youtube-sync` handler that authenticates the platform heartbeat JWT and runs the same sync service. Schedule registration is documented as a post-publication operation because heartbeat targets a published URL.
- Cache view counts in MySQL and let the public API return cached data; the frontend polls the cached endpoint every 45 seconds. Owner “Refresh stats” performs a quota-aware API refresh.

### Frontend

- Preserve all existing public components and styles.
- Add a matching `/login` route with one shared username-or-email sign-in form, member signup, and forgot-password flow.
- Add session-aware public header states and optional script-link gating based on settings.
- Extend `/admin` with tabs/panels for overview, analytics, video sync, per-video script mode, members, and settings while retaining the existing owner dashboard styling.
- Add sync status, last-run information, missing-link warnings, a keyword-pattern input, gate toggle, manual stats refresh, and per-video auto/manual controls.
- Add live-stat refresh without page reload and preserve the current cards exactly when no gate is enabled.

### Project structure

- `src/main.jsx`: existing public UI plus login/member/admin views and polling.
- `src/styles.css`: additive auth/admin controls using existing tokens and responsive rules.
- `server/index.js`: HTTP routes, password-session middleware, click redirects, recurring sync loop, and scheduled callback.
- `server/auth.js`: password hashing, sessions, reset-token helpers, role checks.
- `server/youtube.js`: YouTube API client, duration/Shorts filtering, description parser, sync orchestration.
- `server/db.js`: schema migration, catalog persistence, users/settings/sync helpers.
- `public/manus-routes.json`: `/`, `/login`, `/admin`.
- `README.md` and `YOUTUBE_SYNC.md`: setup, API key, schedule, parsing rules, and operational notes.

## Material constraints

- YouTube API credentials remain server-side and are supplied through protected project secrets.
- Existing database data is shared by development and production; migrations are additive and preserve current manual script URLs.
- A recurring scheduler can only call a published URL. The code will be ready and tested locally/Preview; activation requires publication and schedule registration.
- The current owner allowlist remains `goofyahhbruh@gmail.com`.
