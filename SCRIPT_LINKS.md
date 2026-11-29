# Set a Get Script destination

Open `src/config.js` and search for the video title or YouTube ID. Every catalog item has a `scriptUrl` field. Replace the URL inside that field with the destination you want the card button to open.

```js
{
  "id": "bMppIhm7vOA",
  "title": "BEST NEW SCRIPT FOR ANIME CHAMPIONS X! ...",
  "scriptUrl": "https://your-script-link.example"
}
```

The button below that video will now open the new URL in a separate tab. Keep the `id` unchanged; it controls the thumbnail and embedded YouTube player. If you add a newly uploaded video manually, copy the same object shape and set its `id`, `title`, and `scriptUrl`.

The catalog currently has the full imported archive. Videos that do not have a custom destination yet use the shared `siteConfig.defaultScriptUrl` so every card remains usable. You can replace those values one by one whenever you have the final script destinations.
