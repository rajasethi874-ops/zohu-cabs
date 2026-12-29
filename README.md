# Zohu Cabs website

A plain website: no build step, no database. Edit the files in any text editor.

## 1. Run it on your computer

1. Open Terminal in the folder that contains `zohu-cabs` (the parent folder, not `zohu-cabs` itself).
2. Run `python3 -m http.server 8123`
3. Open http://localhost:8123/zohu-cabs/
4. Press Ctrl+C in Terminal to stop it.

## 2. Contact number and fares

Bookings go to +91 93142 36055. To change the number, edit `whatsapp` in `assets/config.js`, then use "Replace all" in `index.html` and `jaipur-to-delhi-cab/index.html` for both forms: `919314236055` (links and Google data) and `93142 36055` (the visible text). Do the same in `404.html`.

The site shows no prices, because fares change daily. Customers send their trip and you reply with the day's fare on WhatsApp.

## 3. Publishing

The site is served by GitHub Pages from the `main` branch (root folder) of `rajasethi874-ops/zohu-cabs`. Every push to `main` updates it within a few minutes.

## 4. If the web address changes

Search for `https://rajasethi874-ops.github.io/zohu-cabs/` and replace all with the new address, keeping the `/` at the end. Do this in:

- `index.html`
- `jaipur-to-delhi-cab/index.html`
- `404.html`
- `robots.txt`
- `sitemap.xml`

For a custom domain, also enter it in Settings > Pages and follow GitHub's DNS steps.

## 5. After publishing: get found on Google

1. Add the site in [Google Search Console](https://search.google.com/search-console) as a "URL prefix" property.
2. Open Sitemaps and submit `sitemap.xml`.
3. When you make a real change to a page, update its `lastmod` date in `sitemap.xml`.

Search engines read `robots.txt` only at the root of a domain, so the copy here is ignored while the site lives at `/zohu-cabs/`. That blocks nothing, but it means you must submit the sitemap yourself. A custom domain fixes this and is better for SEO in the long run.

## Photo credits

Adobe Stock: 362283707, 584768013, 360171904, 1880801719, 766585986, 273082331.

## Pickup suggestions

`assets/places.js` suggests addresses as the customer types. It uses a built-in list of common areas (edit it at the top of the file) plus free OpenStreetMap search from photon.komoot.io, which needs no key.

- What the customer types in the pickup box is sent to that service to find matches.
- It is a free public service with no uptime guarantee, and heavy use can be blocked. If it stops, the built-in list and normal typing still work.
- Keep the "OpenStreetMap" credit under the list; its licence requires it.

## After changing styles or scripts

Both pages load `style.css`, `config.js`, `site.js` and `places.js` with a version, such as `?v=202612292350`. After editing any of those files, change that number in `index.html` and `jaipur-to-delhi-cab/index.html`. Otherwise returning visitors may see the new page with old saved styling.
