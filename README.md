# MOVLO.site

Editorial content platform built with React, TypeScript, Vite, Tailwind CSS, and Firebase.

## Monetag Ad Integration

Only the existing official Monetag tags for `movlo.site` are installed, each loaded once without altering UI, layout, fonts, or routes:

1. **Monetag MultiTag (Zone `293855`)**
   - Location: `/index.html` inside `<head>`
   - Script: `https://quge5.com/88/tag.min.js` (`data-zone="293855"`, `async`, `data-cfasync="false"`)

2. **Monetag Push / In-Page Tag (Zone `11766512`)**
   - Location: `/index.html` inside `<head>`
   - Script: `https://5gvci.com/pfe/current/tag.min.js?z=11766512` (`async`, `data-cfasync="false"`)

3. **Monetag Vignette Banner (Zone `11771759`)**
   - Location: `/index.html` inside `<head>`
   - Script: `https://n6wxm.com/vignette.min.js` (`data-zone="11771759"`, `data-cfasync="false"`)

4. **Monetag Push Service Worker (`sw.js`)**
   - Location: `/public/sw.js` (copied to `/dist/sw.js` during `npm run build`, and served at `https://movlo.site/sw.js`)
   - Config: `domain: "5gvci.com"`, `zoneId: 11766512`, `importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')`
   - Caching rule: `/public/_headers` sets `Cache-Control: no-cache` for `/sw.js` on Cloudflare Pages (and `/server.ts` serves `/sw.js` with `Cache-Control: no-cache`).
