# Set a Get Script destination

Use the protected owner dashboard at `/admin` instead of editing code. Sign in with the allowlisted owner Manus account, search for a video, paste the destination URL, and press **Save link**. The change is saved in the managed project database and immediately powers that card’s **Get Script** button for guests.

There is no public signup. Guests can browse and play videos, but only the owner account can open the editor and update links.

For seed/catalog maintenance, the same values are still present in `src/config.js`. Each item has a `scriptUrl` field:

```js
{
  id: 'bMppIhm7vOA',
  title: 'BEST NEW SCRIPT FOR ANIME CHAMPIONS X! ...',
  scriptUrl: 'https://your-script-link.example'
}
```

Keep each YouTube `id` unchanged; it controls the thumbnail and embedded player. Use the dashboard for normal link changes so the database remains the source of truth.
