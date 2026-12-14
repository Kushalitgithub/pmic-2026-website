# IIMS PMIC 2026 — Official Website

Single-page, gaming-themed static website for **IIMS PMIC 2026 (IIMS PUBG Mobile Inter-College Championship)**, hosted by **IIMS College** (Kathmandu) and presented by the **IIMS eSports Club (IEC)**.

Registration is an external Google Form linked from a button — there is **no backend, no database, and no user accounts**.

## Project structure

- `/public/` — Shipped static site (`index.html`, `css/`, `js/`, `assets/`, `vendor/`). Only this folder is served.
- `/assets/logos/` — Official IIMS College and IEC logos (source PNGs; do not alter).
- `/reference/` — Reference INPUTS only (theme images, event PDF, previous sites). Never served or copied into builds.
- `/docs/theme-notes.md` — Theme analysis & CSS design system tokens.
- `/scripts/prepare-assets.mjs` — Asset optimizer (copies logos, generates AVIF/WebP/favicons/OG image, copies self-hosted fonts & vendor libs, builds `socials.js` & SVG sprite).
- `/scripts/check-links.mjs` — Build-time outbound-link/asset safety check.
- `/scripts/scan-svg.mjs` — Build-time SVG safety scan.
- `/vercel.json` — Static deployment config with security headers.
- `/tests/link-check.test.mjs` — Link/asset checker tests.
- `/tests/svg-scan.test.mjs` — SVG sanitizer tests.

## Run & build

1. Install dependencies:
   ```bash
   npm install
   ```
2. Prepare/rebuild assets into `/public`:
   ```bash
   npm run build
   ```
3. Serve `/public` locally:
   ```bash
   npx serve public
   # or
   python3 -m http.server 8080 --directory public
   ```

## Checks

- `npm run check` — runs both the SVG safety scan and the outbound-link/asset check. Fails the build on any violation.
- `npm test` — runs vitest (link-check + SVG scan tests).

## Configuration

### Set `REGISTRATION_FORMS`
Registration uses two external Google Forms (`interCollege` and `openBracket`) configured in `CONFIG.REGISTRATION_FORMS` at the top of `public/js/main.js` (must be `https://` on `docs.google.com` or `forms.gle`). Every "REGISTER NOW" button stays enabled and evaluates the Nepal time window (`2026-12-12T00:00:00+05:45` to `2027-01-08T23:59:59+05:45`): before open, clicking opens the countdown modal; from `2026-12-12` onward, clicking opens the two-option registration chooser dialog.

You can inject it at build time via `scripts/prepare-assets.mjs` or serve a `config.json` at build time (see deployment option b below). The frontend in `public/js/main.js` reads it from `/api/config` (server) or `config.json` (static).

### Edit social links
All social links (Discord, Instagram, TikTok, YouTube), handles, and Simple-Icons SVG paths are centralized in `public/js/socials.js`. Update the `SOCIALS` array there to update nav, hero, community cards, and footer everywhere at once.

Allowed hosts (enforced by `scripts/check-links.mjs`): discord.gg, instagram.com, www.instagram.com, tiktok.com, www.tiktok.com, youtube.com, www.youtube.com, docs.google.com, forms.gle, google.com/maps, maps.app.goo.gl.

### Toggle the Guests section
The `#guests` section is hidden by default because influencer attendance is not yet confirmed. Set `SHOW_GUESTS = true` in `public/js/main.js` only when confirmed, and add guest cards inside `<section id="guests">`.

## Deployment

### Option (a) — College server / any static host behind HTTPS
Build the assets (`npm run build`), then serve `/public` only. Put it behind HTTPS with the security headers in `vercel.json` (CSP, HSTS, nosniff, referrer policy, permissions policy, COOP/CORP, X-Frame-Options: DENY).

### Option (b) — Vercel
Push this repo to Vercel. `vercel.json` configures static serving of `/public`, sets the security headers on every response, and routes unknown paths to `404.html`. No server code is deployed.

## Security (build-time only)

- Every `.svg` under `/public` is scanned by `scripts/scan-svg.mjs`: fails on `<script>`, `on*` event attributes, `<foreignObject>`, external `href`/`xlink:href`, and embedded `data:` scripts.
- `scripts/check-links.mjs` fails on external links outside the social/registration/maps allowlist, `target="_blank"` without `rel="noopener noreferrer"`, and any remote-loaded script/stylesheet/font/icon/image (everything must be self-hosted).
- No cookies are used. If cookies are ever added: `SameSite=Strict`, `Secure`, `HttpOnly`.
