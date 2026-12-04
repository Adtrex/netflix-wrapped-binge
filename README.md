# Binge Tape

A year-in-review of your Netflix viewing history, told like a season of TV. Upload your viewing-history export and Binge Tape turns it into a story, a browse view and share cards.

All parsing happens in your browser. The only thing sent to a server is a list of **titles**, and only when poster enrichment is switched on. They go to our own `/api/enrich` proxy, which looks them up on TMDB. If you turn on usage stats (below), anonymous event counts are also sent to Umami.

## Run locally

```bash
npm install
cp .env.example .env      # then paste your TMDB token (optional)
npm run dev               # http://localhost:5173
```

Without a token the app still works fully. Posters are generated art instead of real key art, and genre and country slides are skipped.

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server, including the `/api/*` routes (dev middleware) |
| `npm run build` | Typecheck and production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Engine tests (vitest) |

**Test with your own file.** Put `NetflixViewingHistory.csv` in `tests/fixtures/`. It is gitignored, and the fixture test only runs when the file is present. To try the app without a file, click **Try with sample data**.

## TMDB (posters, genres, countries)

1. Create a free account at <https://www.themoviedb.org/signup>.
2. Go to **Settings → API**, request a developer key and pick **Personal / non-commercial**.
3. Copy the **API Read Access Token**. This is the long token starting with `eyJ`, not the short API key.
4. Put it in `.env` as `TMDB_TOKEN=...` (locally) or in your host's environment variables (production). `TMDB_API_KEY` (v3 key) also works.

The token stays on the server and is never shipped to the browser. Results are cached in memory on the server and in IndexedDB on the device for 30 days.

TMDB terms require the attribution that is already in the footer ("This product uses the TMDB API but is not endorsed or certified by TMDB"). If you ever monetise the app, you need a commercial TMDB licence.

## Usage stats (optional)

To see how many people use your deployment, Binge Tape can send anonymous, cookieless counts to [Umami Cloud](https://cloud.umami.is) (free up to 100,000 events a month). It is off until you set a website ID.

1. Sign up at <https://cloud.umami.is>, click **Add website**, and enter your site's domain (for example `bingetape.vercel.app`).
2. Copy the **Website ID** (a UUID) from the website's settings.
3. Set `VITE_UMAMI_WEBSITE_ID=<that id>` in `.env` locally, or in Vercel under **Settings → Environment Variables** (Production). It is read at build time, so redeploy after adding it.
4. Open the Umami dashboard to see visitors, countries, devices and the events below.

| Event | When | Extra data |
| --- | --- | --- |
| `file_loaded` | someone's own file finished parsing | `format` (quick/full), `profiles` and `years` as buckets (1, 2-3, 4-5, 6+) |
| `sample_used` | someone tried the sample data | none |
| `story_started` / `story_finished` | the story opened / reached the finale | none |
| `poster_downloaded` / `poster_shared` / `poster_copied` | a share card left the app | `card` (design name), `format` |
| `tip_clicked` | someone clicked a tip button | `where` (finale, share, footer, browse) |
| `sample_cta` | someone on the sample clicked "Try it with yours" | `where` (story, browse) |

No names, titles, dates or viewing history are ever sent, and browsers with Do Not Track switched on are not counted. The code is in `src/lib/analytics.ts`. To self-host Umami instead, also set `VITE_UMAMI_SRC` to your instance's `script.js` URL.

## Tips ("Fund my next binge", optional)

Set `VITE_TIP_URL` to any `https://` payment link, for example a Flutterwave donation link (Flutterwave dashboard → **Payment links → Create donation link**). A "Fund my next binge" button then appears on the finale slide, under the share buttons and in the footer. Clicks are counted as the `tip_clicked` event if usage stats are on. Leave it empty to hide every tip button. It is read at build time, so redeploy after changing it.

## SEO and link previews

Set `VITE_SITE_URL` to your live domain (for example `https://bingetape.com`, no trailing slash). It is used for the canonical URL, the link-preview image (`public/og-image.png`, 1200×630), the structured data, `robots.txt` and `sitemap.xml`, which are generated at build time. After you deploy, submit `https://<your-domain>/sitemap.xml` in [Google Search Console](https://search.google.com/search-console), and check how links look with a preview tool such as [opengraph.xyz](https://www.opengraph.xyz).

## Deploy (Vercel)

1. Push the repo to GitHub.
2. Import it at <https://vercel.com/new>. The framework preset is detected as **Vite**.
3. Add the environment variable `TMDB_TOKEN` (Production and Preview), `VITE_UMAMI_WEBSITE_ID` if you want usage stats, and `VITE_TIP_URL` for a tip link.
4. Deploy. Files in `api/` become Edge Functions (`/api/health`, `/api/enrich`, `/api/trending`). `api/_tmdb.ts` is shared code, not a route.

On another host (Netlify, Cloudflare Pages and so on), serve `dist/` statically and port the three tiny `api/*.ts` wrappers. They all call `route(req)` from `api/_tmdb.ts` with a standard Fetch `Request`.

## Structure

```
src/engine/     pure TS: CSV parsing, stats, personas, insights (unit-tested)
src/workers/    Web Worker that parses CSV / ZIP off the main thread
src/story/      the story player and its episodes
src/browse/     browse-mode rows and detail modal
src/share/      canvas share-card renderer and share screen
src/audio/      Web Audio sound engine, genre-scored music (sources in SOUND_CREDITS.md)
src/lib/        store, enrichment client, optional anonymous analytics
api/            TMDB proxy (Edge Functions plus dev middleware)
```

## Legal

Binge Tape is not affiliated with, endorsed by or sponsored by Netflix. "Netflix" is used only to describe the file format the app reads. Do not use Netflix logos, fonts or artwork.
