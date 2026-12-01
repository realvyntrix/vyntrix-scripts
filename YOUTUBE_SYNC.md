# YouTube sync and member access guide

The existing Vyntrix public UI remains unchanged. The shared `/login` page handles both member and owner sign-in, while `/admin` is still owner-only. Members can browse the library, and the owner can optionally turn on **Gate Get Script links** in `/admin` → **Settings**.

## 1. Configure the YouTube Data API key

Create a YouTube Data API v3 key in Google Cloud, enable the YouTube Data API v3 for the project, and restrict the key to the YouTube Data API where practical. In the Manus project secret settings, save it as `YOUTUBE_DATA_API_KEY`. The key is used only by the server; it is never sent to the browser or committed to Git.

The Vyntrix channel ID is already configured as `UCuDHYwdE3levgpqUIFL-E5Q`. The server reads the channel uploads playlist, batches `videos.list` requests for descriptions, durations, and statistics, and writes the results to the managed database.

## 2. Sync behavior

Use **Sync latest uploads + descriptions** in the owner dashboard to process the complete current archive, discover newest uploads, and refresh every description. The sync reads each description, refreshes metadata, caches view counts, and updates the Get Script destination when a matching link is found. It is safe to run again: the operation is idempotent and preserves manual overrides.

The description parser is case-insensitive. The default keyword list is `SCRIPT HERE,GET SCRIPT,SCRIPT`. It accepts flexible spaces, colons, equals signs, dashes, brackets, and emoji around a URL. When a description has no matching keyword label, sync falls back to the first valid unlocker URL in that description. The legacy `py.md` website, YouTube links, Discord links, and media/resource links are ignored so they cannot become the Get Script destination. For example, all of these are supported:

```text
SCRIPT HERE: https://example.com/script
GET SCRIPT = (https://example.com/script)
✨ Script: [https://example.com/script]
```

Change the comma-, pipe-, or newline-separated keyword list in **Settings**. A video set to **Auto-sync description** (the default) uses the first valid matching HTTP(S) URL. A video set to manual mode is never overwritten by a future sync. Videos without a matching URL appear in the dashboard fix queue with a warning badge.

Shorts are excluded when the API reports a duration of 60 seconds or less, when the title contains `#shorts`, or when the description contains a Shorts URL. The public library continues to show the existing non-Shorts catalog.

## 3. Automatic schedule

The server runs a full YouTube description/statistics sync 15 seconds after startup and then every seven minutes while the managed server is running. Auto-sync videos are re-read from YouTube descriptions on every run, so edited links update without opening each video. Manual overrides remain untouched.

The application also includes an idempotent `POST /api/scheduled/youtube-sync` handler for the managed heartbeat scheduler. After the current checkpoint is published, create a heartbeat job targeting:

```text
POST https://YOUR-PUBLISHED-DOMAIN/api/scheduled/youtube-sync
```

Use a six-field UTC cron expression with a five-minute minimum, such as `0 */10 * * * *` for every ten minutes. The scheduler supplies its signed platform cookie; the handler verifies it before syncing. The app code is ready before publication, but a schedule must not target Preview because heartbeat jobs call the published application.

## 4. View counts

View counts are cached in MySQL, so every card does not make a YouTube API request. The public library refreshes its cached catalog about every 45 seconds without a page reload. **Refresh stats** in the owner dashboard performs an explicit statistics refresh and should be used when an immediate update is needed.

## 5. Members and password reset

Members create accounts at `/login`; passwords are hashed with Node's built-in `crypto.scrypt`. Sessions use HTTP-only, cross-site Preview-compatible cookies. The owner signs in through the same form using the username `Vyntrix` and the owner password. The owner record remains strictly role-protected and is the only account allowed into `/admin`.

Forgot-password requests create short-lived, hashed reset tokens and return a generic response so account existence is not disclosed. Because no mail provider is configured in this project, the owner dashboard's **Members** → **Reset link** action generates a reset link that can be delivered privately to that member. Reset tokens are never written to server logs. If direct email delivery is needed later, connect that owner action to the preferred mail service without exposing tokens in logs.

## Get Script analytics

Every available Get Script button uses a server-side redirect. The redirect records a click before sending the visitor to the current destination. The owner dashboard Analytics tab shows total clicks, unique visitor identities, and per-video totals. It does not expose analytics to members or guests.
