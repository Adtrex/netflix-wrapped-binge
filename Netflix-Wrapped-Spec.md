# BINGED — Your Year on Netflix, Wrapped

> Working title: **Binged**. A Spotify Wrapped-style recap of a person's Netflix viewing history, designed to feel like you're *using Netflix*: browsing, pressing play and binge-watching your own year as if it were a series.

---

## 1. The Core Idea

Spotify Wrapped works because it feels like Spotify: bold colors, music, quick tappable stories, and a share card at the end.

Binged applies the same idea to Netflix. **The recap is your year, presented as a Netflix Original series.**

- You don't "view your stats". You **press Play** on *"Tolu's 2026"*.
- Each stat is an **episode**.
- There's a **Skip Intro** button, a **"Next Episode in 5…"** countdown, a **Top 10 row**, an **"Are you still watching?"** prompt and **end credits**.
- When the story ends, you land on a **Netflix-style browse page** made entirely from your own year, which you can explore like the real home screen.

Spotify gives the format: story slides, kinetic type, big numbers and shareability. Netflix gives the setting: dark UI, a billboard hero, poster rows, a player, episodes, autoplay and the "one more episode" feeling.

---

## 2. The User Journey (end to end)

```
Landing → How to get your CSV → Upload → Who's watching? → Year picker
   → Intro sting → Billboard ("Play" / "More Info")
   → STORY MODE (Episodes 1–12) → End Credits → Post-credits scene
   → Share cards → BROWSE MODE (explore your year)
```

### 2.1 Landing page
Styled like the Netflix logged-out landing page: a dark hero with a blurred collage of poster tiles drifting slowly behind it.

- Headline: **"Your year. Binge-watched."**
- Sub: *"Turn your Netflix viewing history into a recap you'll actually want to share."*
- Primary CTA (red, full width on mobile): **Get Started**
- Trust line, always visible: 🔒 *"Your file never leaves your device. Everything runs in your browser."*
- Secondary: **Try with sample data**, so people can see the experience before downloading anything. This matters a lot for conversion.

### 2.2 "How to get your file" guide
A step-by-step accordion with screenshots for **mobile app, web and TV**. Two paths:

| Option | How | What it unlocks |
|---|---|---|
| **Quick (instant)** | Account → Profile → Viewing activity → *Download all* | Titles + dates only. Counts, top shows, months, streaks. |
| **Full (takes a day or so)** | Account → *Download your personal information* → `CONTENT_INTERACTION/ViewingActivity.csv` | Everything: hours watched, time of day, devices, profiles, binge length. |

The app detects which file was uploaded and adapts. Slides that need missing data are quietly skipped. They aren't shown broken. Show a small banner: *"Upload the full export to unlock 6 more episodes."*

### 2.3 Upload
- Large drag-and-drop zone on desktop/tablet; a single "Choose file" button on mobile.
- Accepts `.csv` (and `.zip` of the full export; unzip in the browser with JSZip and find `ViewingActivity.csv` automatically).
- While parsing, show a **Netflix-style loading spinner** (red ring) with rotating jokes:
  - *"Counting episodes you said were your last…"*
  - *"Locating that show you'll deny watching…"*
  - *"Calculating hours you'll never get back…"*

### 2.4 "Who's watching?" (profile picker)
**This is one of the most important "it feels like Netflix" moments.**

The full export contains a `Profile Name` column. Show the classic profile grid: colored square avatars, names underneath and a hover/focus zoom.

- One tile per profile, plus an **"Everyone"** tile (household recap).
- Kids profiles get a "Kids" badge.
- On the quick export (single profile), skip this screen or show one tile with the person's typed name.
- Let the user pick an avatar color/emoji. It's small, but it makes the recap feel like theirs.

### 2.5 Year picker
If the data spans multiple years, show a horizontal row of year "seasons": **Season 2024 · Season 2025 · Season 2026**. Default to the current year. Older years are a great repeat-use hook ("Watch previous seasons").

### 2.6 Intro sting
A short 2–3 second animated intro, like the one before a Netflix show: a thick red light-ribbon effect that resolves into **"A [NAME] ORIGINAL"**.

- Use an **original** sound sting (commission one or use a royalty-free cinematic "bwong"). Don't use Netflix's real "ta-dum".
- Show a **Skip Intro** button bottom-right after 1 second. People will press it, and that's part of the joke.

### 2.7 The Billboard
Recreate the Netflix title page for the user's year:

```
[full-bleed blurred mosaic of their top 5 posters, slow Ken Burns zoom]

  A TOLU ORIGINAL
  TOLU'S 2026                       ← huge title treatment
  98% Match  ·  2026  ·  412h 18m  ·  [16+]  ·  HD
  "One year. 1,204 episodes. Zero regrets (some regrets)."

  [ ▶ Play ]   [ ⓘ More Info ]

  Starring: Squid Game, Wednesday, Suits, Money Heist
```

- **Play** starts Story Mode.
- **More Info** skips straight to Browse Mode (for people who want the data, not the show).
- The maturity badge is dynamic and funny: `16+ · Language, Binge-watching, Mild Sleep Deprivation`.

---

## 3. STORY MODE: the episodes

The main experience is Spotify-style tap-through stories presented as an episode player.

### 3.1 Player chrome (on every slide)
- **Top:** segmented progress bars (like Stories), styled as Netflix's thin red scrubber. The current segment fills red and the others are gray.
- **Top-left:** `S2026 : E4 "The Binge"`, the episode label.
- **Top-right:** 🔊 mute toggle, ⏸ pause, ✕ exit.
- **Bottom-right (contextual):** *Skip Intro* / *Next Episode* buttons.
- **Controls:**
  - Mobile/tablet: tap right = next, tap left = back, press-and-hold = pause, swipe down = exit.
  - Desktop: → / ← / Space / Esc, plus clickable left/right zones and visible arrow buttons on hover.
  - TV/remote: D-pad left/right, OK = pause.
- Each slide auto-advances after 6–9 seconds, depending on how much there is to read.

### 3.2 Between "acts": the Next Episode card
Every 3–4 slides, show the Netflix post-play screen: the current slide shrinks into the corner and a card appears.

> **Next Episode in 5** ▸ *E5 "The Binge": In which you watch 11 episodes before sunrise.*

It feels exactly like autoplay, and it builds anticipation.

### 3.3 The episode list

Each episode has its **own bold color world** (Spotify style) on top of the dark Netflix base, with big kinetic type and numbers that count up.

| # | Episode title | What it shows | Data needed | Why people love it |
|---|---|---|---|---|
| **E1** | **"Previously On…"** | The first thing you watched this year, with date and time. *"It all started on Jan 1 at 2:14am with… Love Is Blind."* | Quick | Nostalgic and often funny |
| **E2** | **"By the Numbers"** | Total hours, titles, episodes and films. Counter animation. Then a comparison: *"That's 17 days straight. You could've flown Lagos → London 69 times."* | Full (hours) / Quick (counts) | The big number people screenshot |
| **E3** | **"Your Top 10"** | The Netflix Top 10 row: huge outlined numbers 1–10 with posters tucked behind, revealed 10 → 1 one at a time. | Quick | The format is recognizable straight away |
| **E4** | **"The One"** | Your #1 show, full-screen hero. Hours spent, episodes, *"You finished all 3 seasons in 9 days."* | Quick | Gives the year its headline |
| **E5** | **"Are You Still Watching?"** | Your biggest single-day binge. The slide recreates Netflix's real prompt with buttons: **Continue Watching** / **Back**. Either button reveals: *"You were. For 11 episodes. On a Tuesday."* | Full ideal / Quick (episode count per day) | The best joke in the app. Make this the most shared slide. |
| **E6** | **"After Dark"** | Viewing by hour as a 24-hour radial clock heatmap. Personality line: *"Peak hour: 1am. Sleep is a suggestion."* | Full | Personal and very relatable |
| **E7** | **"Your Seasons"** | Month-by-month bar chart. Busiest month called out: *"March was your Season Finale."* Quietest: *"July was a hiatus."* | Quick | Fits the season/series theme |
| **E8** | **"Comfort Rewatch"** | The title you rewatched most (same episodes watched again). *"You've seen this episode 6 times. It's not a show, it's a home."* | Quick | Emotional and very shareable |
| **E9** | **"Cancelled After One Episode"** | Shows you started and never continued, as tiles stamped **CANCELLED** in red. | Quick | Self-roast humor |
| **E10** | **"The Streak"** | Longest run of consecutive days watching. Rendered as a calendar strip lighting up. | Quick | Achievement feeling |
| **E11** | **"Where You Watched"** | TV vs phone vs laptop split. *"72% on your phone. In bed, probably."* | Full (Device Type) | Surprising insight |
| **E12** | **"Your Genre DNA"** | Top genres as a DNA strip or ring. *"You're 41% Crime, 22% K-Drama, 15% Reality chaos."* | TMDB enrichment | Feels "smart" |
| **E13** | **"Movies vs Series"** | Split visualization: films as one long bar, series as stacked episode blocks. | Quick | Simple and clean |
| **E14** | **"Household Battle"** *(Everyone mode only)* | Profiles ranked by hours, Top 10 style, with crowns. *"Mum watched more than all of you."* | Full | Families and roommates will fight over it |
| **E15** | **"Your Viewer Persona"** | The big reveal (see §4). | Derived | Spotify's "Listening Personality" equivalent |

> **Keep the story to about 10–12 slides.** Pick the strongest episodes for each person's data. If they have no rewatches, drop E8 rather than showing "0".

### 3.4 End Credits
After the persona, the screen darkens and **credits roll** with your year written as film credits:

```
                TOLU'S 2026

          Directed by        TOLU
          Starring           Squid Game
                             Wednesday
                             Suits
          Special Guest      Love Is Blind (a guilty pleasure)
          Filmed on location in BED, SOFA, LAGOS
          Total runtime      412 hours, 18 minutes
          Snacks consumed    Unknown (but significant)

          No sleep schedules were harmed in the making of this year.
          (That's a lie.)
```

Add a **Skip Credits** button and a small **"Post-credits scene →"** teaser.

### 3.5 Post-credits scene
A short bonus slide after the credits that only patient people see. Ideas:
- *"Your most-watched episode at 3am+: …"*
- *"The one show you watched exactly 1 minute of."*
- A teaser: *"Season 2027 is being written. Keep watching."*

Easter eggs like this get people talking ("did you see the post-credits scene?").

---

## 4. Viewer Personas

Each user gets one persona, like Spotify's listening personalities. Each has its own color, an original icon and a one-line roast. Assign it by scoring rules:

| Persona | Rule of thumb | Tagline |
|---|---|---|
| **The Binger** | Highest avg episodes/day on watch days, max single-day ≥ 8 | *"'One more episode' is a lifestyle."* |
| **The Night Owl** | ≥ 40% of watch time 11pm–4am | *"Your best viewing happens after bad decisions."* |
| **The Comfort Rewatcher** | ≥ 25% of time on titles watched before | *"Why risk something new when the old one is perfect?"* |
| **The Explorer** | Many unique titles, low concentration in top 3 | *"You've seen more trailers than most people have seen shows."* |
| **The Loyalist** | Top show ≥ 30% of total time | *"One show. Total commitment."* |
| **The Weekend Warrior** | ≥ 60% of time on Fri–Sun | *"Monday to Thursday you're a citizen. Weekends, a critic."* |
| **The Quitter** | Many 1-episode abandons | *"You have commitment issues and a full Continue Watching row."* |
| **The Cinephile** | Films > 50% of time | *"Series are a trap. You know this."* |

Show the main persona big, with "also a bit of…" secondary traits underneath (e.g., *Night Owl · Comfort Rewatcher*).

---

## 5. BROWSE MODE: explore your year like Netflix

After the story (or via **More Info**), drop people onto a **Netflix-style home screen built only from their year**. This is what makes it feel like *using* Netflix rather than just watching a slideshow.

### 5.1 Layout
- **Top nav:** wordmark · Home · Series · Films · My Top 10 · Personas · 🔍 search · profile avatar (switch profile / switch year).
- **Billboard hero:** your #1 show, autoplaying a slow poster pan, with stats overlaid.
- **Rows** (horizontal scrollers, poster cards):
  - **Your Top 10 in 2026** (big numbers style)
  - **Continue Watching**: shows you never finished, *with a red progress bar under each poster showing how far you got* (seasons/episodes watched)
  - **Binged in a Weekend**
  - **Your 3am Picks**
  - **Comfort Rewatches**
  - **Cancelled After One Episode**
  - **Because You Watched [#1 show]**: other titles you watched in the same weeks
  - **January**, **February**, … (one row per month, oldest-first)
  - **Films You Finished**

### 5.2 Title cards and detail modal
- **Desktop hover:** the card scales up and shows a mini panel with hours, episodes, first/last watched and a "Match %" (a fun score based on how much you watched it).
- **Click/tap:** opens a **Netflix detail modal**:
  - Hero poster, title, your stats line.
  - A **season dropdown** and **episode list**, where each episode shows *the date and time you watched it*, with ✓ for watched and gray for skipped. This is very satisfying to scroll through.
  - Mini timeline: when you started, when you finished, longest gap.
  - **Share this show** button (generates a card for just this title).

### 5.3 Search
Searching your own history ("when did I watch *Dark*?") is unexpectedly useful and gets people coming back.

---

## 6. Share Cards (the growth engine)

Every strong slide gets a **Share** button. Cards are generated **in the browser** as PNGs.

### 6.1 Formats
| Format | Size | For |
|---|---|---|
| Story | 1080×1920 (9:16) | Instagram/WhatsApp/TikTok stories |
| Square | 1080×1080 | Instagram feed, X |
| Wide | 1200×675 (16:9) | X, LinkedIn, WhatsApp link previews |

### 6.2 Card types
- **The Summary Card** (main one): Top 5, total hours, persona, peak hour, styled like a Netflix title page.
- **"Are You Still Watching?" card**
- **Top 10 card**
- **Persona card**
- **End credits card** (a vertical credit roll, which is very distinctive)

### 6.3 Privacy controls (very important)
Before sharing, show a **"Hide titles"** panel with a toggle beside each show. People *will not share* if their guilty pleasure appears. Options:
- Hide individual titles (replaced with a blurred tile labeled **"Classified"** 🤫).
- **"Guilty Pleasure mode"**: one title is shown as *"[REDACTED], and we're not talking about it."*
- Hide profile name.

### 6.4 Sharing mechanics
- Mobile: native share sheet via the Web Share API (`navigator.share` with files).
- Desktop: Download PNG + Copy image.
- Every card has a small watermark/URL in the corner so shares bring new users.

---

## 7. Visual Design System

> **Updated art direction:** §23 *Modern Clean Design* (based on the cinematic, editorial inspiration) is the final visual direction. Where §23 and this section disagree (pure black instead of #141414, square corners, serif body text, emoji-free UI), **§23 wins**.

### 7.1 Base (the Netflix feel)
| Token | Value | Use |
|---|---|---|
| `--bg` | `#141414` | App background |
| `--bg-elevated` | `#181818` / `#232323` | Cards, modals |
| `--red` | `#E50914` | Primary CTA, progress, accents only. Use it sparingly. |
| `--text` | `#FFFFFF` | Primary text |
| `--text-muted` | `#B3B3B3` | Secondary text |
| `--match-green` | `#46D369` | "98% Match" |
| Gradients | Bottom vignette `linear-gradient(to top, #141414, transparent)` | Over hero images |

### 7.2 Episode color worlds (the Spotify feel)
Each story episode gets a bold duotone over black so slides feel distinct:
- Numbers: red → hot pink
- Top 10: deep crimson + gold numbers
- Binge: electric purple
- After Dark: midnight navy + neon
- Comfort Rewatch: warm amber
- Cancelled: monochrome + red stamp
- Persona: unique per persona

### 7.3 Typography
Netflix uses its own proprietary typeface, so use close open alternatives:
- **Display/titles:** *Bebas Neue* or *Anton* (condensed, cinematic, uppercase).
- **UI/body:** *Inter* or *Manrope*.
- **Big numbers:** heavy condensed with tabular figures so count-ups don't jitter.

### 7.4 Motion
Animation is covered in full in **§17 Animation & Motion**: loading states, transitions, per-episode choreography, micro-interactions, easter eggs and performance rules.

### 7.5 Sound
Sound is a big part of the experience. See **§16 Sound Design** for the full sound map, where to get each sound, licensing and implementation.

### 7.6 Posters
- With TMDB enrichment: real posters/backdrops (with the required TMDB attribution in the footer).
- **Without posters (fallback):** generate stylish "Original" posters with a gradient based on the title's hash, the title in display type and a small "B" monogram. These should look intentional, not broken.

---

## 8. Responsive Behavior

| Device | Story Mode | Browse Mode | Interaction |
|---|---|---|---|
| **Phone portrait** (< 600px) | Full-screen 9:16 stories, edge to edge, safe-area aware (`env(safe-area-inset-*)`) | 2.5 posters visible per row, swipe rows, bottom tab bar (Home / Top 10 / Persona / Share) | Tap, hold, swipe; haptics via `navigator.vibrate` on big reveals (Android) |
| **Phone landscape** | Switch to the cinematic 16:9 layout, or show a gentle "rotate for portrait" hint | Same as tablet | Same |
| **Tablet portrait** (600–1024px) | 9:16 story centered with larger type; blurred poster backdrop fills the sides | 4–5 posters per row | Touch + optional keyboard |
| **Tablet landscape** | Cinematic 16:9 player layout | 5–6 per row, top nav | Touch + trackpad hover |
| **Desktop / laptop** (> 1024px) | **Cinematic player**: 16:9 stage with layouts redesigned for wide screens (text left, visuals right), not a phone frame in the middle | Full Netflix home: hover-expand cards, row arrows on hover | Mouse, keyboard shortcuts (←/→/Space/M/F/Esc) |
| **Large screens / Smart TV browsers** (≥ 1920px) | "10-foot UI": bigger type, thicker focus outlines | Row navigation by D-pad with a clear focus ring | Arrow keys / remote; no hover dependence |
| **Fullscreen** | **F** key / button for a true "watching" experience | — | Fullscreen API |

**Rule:** don't just scale the phone design up. The desktop version should feel like the Netflix **web player**, and the phone version like the **mobile app**.

---

## 9. Data & Logic

### 9.1 Parsing
- Parse with **PapaParse** (`header: true, skipEmptyLines: true`), using a Web Worker for big files (some exports have 50k+ rows).
- Detect the file type from the headers:
  - Quick: `Title, Date`
  - Full: `Profile Name, Start Time, Duration, Attributes, Title, Supplemental Video Type, Device Type, Bookmark, Latest Bookmark, Country`

### 9.2 Cleaning
- **Drop non-content rows:** any row with a `Supplemental Video Type` (trailers, hooks, teasers), plus plays under ~2 minutes (autoplay previews).
- **Time zones:** `Start Time` in the full export is **UTC**. Convert to the user's local time zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`) before any hour or day-of-week stats, otherwise "After Dark" will be wrong.
- **Duration** is `HH:MM:SS`; convert to seconds.
- **Date formats** in the quick export vary by locale (`12/3/26` vs `03/12/2026`). Detect the format by checking which interpretation produces valid dates across the whole file.

### 9.3 Title parsing
Netflix titles look like:
```
Squid Game: Season 2: Red Light, Green Light
Money Heist: Part 3: Episode 1
The Irishman
```
- Split on `": "`. If the second part matches `Season|Part|Volume|Series|Limited Series|Chapter`, treat it as a **series → season → episode**. Otherwise it's a **film**.
- Group episodes under the show name for all show-level stats.
- Watch for titles that contain colons themselves (e.g., *"Star Wars: …"*), which is another reason to check against the season pattern instead of splitting blindly.

### 9.4 Key metrics (definitions)
- **Watch time:** sum of durations (full export only).
- **Binge:** max episodes of one show (or total) in a single local calendar day. A "session" = plays with gaps < 45 min.
- **Rewatch:** the same series+season+episode watched on 2+ separate days.
- **Abandoned:** a series with ≤ 1 episode watched and no plays in the following 30 days.
- **Finished:** a show whose last watched episode is the latest season's final episode (needs TMDB), *or* a show with no plays for 60+ days after a run.
- **Streak:** max consecutive local days with ≥ 1 play.
- **Match %:** fun score = percentile of time spent on the title among all titles, mapped to 70–99%.

### 9.5 Fun comparisons (pick 1–2 randomly)
Turn total hours into relatable equivalents: flights (Lagos→London ≈ 6.5h), football matches (1.5h), working days (8h), full sleep nights (8h), "the entire *Lord of the Rings* extended trilogy X times" (~11.4h), audiobooks, etc.

### 9.6 Optional enrichment (TMDB)
- Posters, backdrops, genres, runtimes and episode counts.
- The API key goes behind **one small serverless function** (Vercel/Netlify/Cloudflare), so the app is still frontend-first.
- Only send **title strings** to that function, never the full history. Cache results in IndexedDB.
- Everything still works without enrichment.

---

## 10. Privacy & Trust (say it, show it, prove it)

- All parsing happens in the browser. No uploads, no accounts.
- An optional **"Remember on this device"** toggle (IndexedDB) so people can come back. Off by default, with a clear **"Delete my data"** button.
- No analytics on content. If you track anything, track only anonymous events ("story completed", "card shared").
- Put this on screen at the upload step, not hidden in a policy page.

---

## 11. Accessibility

- Every slide has readable text alternatives (charts get a one-sentence summary for screen readers via `aria-live` as each slide appears).
- Pause on focus/hover; auto-advance can be turned off entirely (**"Advance manually"** setting).
- Full keyboard and D-pad navigation, with visible focus rings.
- WCAG AA contrast, which is especially important over posters, so always use a dark scrim behind text.
- Captions for any voiceover or sound-based jokes.
- Reduced-motion mode (see §7.4).

---

## 12. Small Details That Make People Love It

- **"Skip Intro"** on the intro sting (and occasionally on a slide intro, as a joke).
- **"Are you still watching?"** as a real interactive moment.
- **The Next Episode countdown** between acts.
- **Profile picker** with avatar choice.
- **"Continue Watching" row of shame** with red progress bars.
- **End credits** with the user as Director and their shows as cast.
- **Post-credits scene** easter egg.
- **Maturity rating gag** on the billboard (`16+ · Binge-watching, Mild Sleep Deprivation`).
- **"Classified" redaction** for guilty pleasures when sharing.
- **Household Battle** for shared accounts.
- **Previous seasons** (other years) so people come back and compare.
- **"Your year in one frame"**: a giant mosaic of every poster you watched, which makes a great desktop wallpaper download.
- Loading-screen jokes.
- The final screen offers **"Watch again"** (replay story) and **"Browse your year"**, like Netflix's post-play options.

---

## 13. Suggested Tech Stack

The full technology plan (architecture, libraries, data model, enrichment proxy, testing and hosting) is in **§21 Technology & Architecture**.

---

## 14. Build Phases

**MVP (v1)**
- Landing, guide, upload, sample data
- Quick + full CSV parsing with cleaning and time zones
- Billboard + Story Mode with ~8 episodes (E1–E7, E15)
- Summary share card (9:16) with title hiding
- Responsive phone + desktop

**v2**
- Profile picker + Household Battle
- Browse Mode (rows, hover cards, detail modal with episode list)
- End credits + post-credits scene
- All share formats, sound design

**v3**
- TMDB enrichment (posters, genres, Genre DNA)
- Year picker / previous seasons, poster mosaic wallpaper
- TV/10-foot mode, PWA install

---

## 15. Brand & Legal Note

This is an unofficial fan project, so keep it clearly independent:
- **Don't use Netflix's logo, "N" mark, the real "ta-dum" sound or the proprietary Netflix Sans font.** Use your own wordmark (e.g., **BINGED**) and an original sting.
- Describing what it does ("works with your Netflix viewing history") is fine. Presenting it as an official Netflix product is not.
- Add a footer line: *"Not affiliated with or endorsed by Netflix."*
- If you use TMDB images, include their required attribution.

The look (dark UI, red accent, poster rows, player chrome) can still give the Netflix feeling without copying their brand assets.

---

## 16. Sound Design

Spotify Wrapped is driven by music. Netflix is driven by **cinematic moments**: the intro sting, the swell when a show starts and the silence before "Are you still watching?". Binged should sound like **a show's opening night**: punchy stings, airy transitions, warm music beds and well-timed comedy sounds.

### 16.1 Sound principles
1. **Never autoplay on the landing page.** Sound starts only after the user presses **Play** on the Billboard. That tap also counts as the gesture browsers require before playing audio.
2. **Three layers, mixed separately:**
   - **Music beds**: one per "act" of the story, looping softly underneath.
   - **Stingers/SFX**: reveals, whooshes, impacts, jokes.
   - **UI sounds**: clicks, ticks and toggles. Tiny, quiet and consistent with each other.
3. **Silence is a sound.** Cut the music to nothing right before big reveals (#1 show, "Are you still watching?", persona). Contrast makes the moment.
4. **Short UI sounds.** Keep clicks and ticks under ~200 ms so they never lag behind the visual.
5. **Original only.** Don't recreate Netflix's real two-hit "ta-dum" or anything that sounds like it. Make your own signature sound (see 16.3).

### 16.2 The sound map (every moment)

| Moment | What it should feel like | Suggested sound | Where to find it (search term) | Length | Level |
|---|---|---|---|---|---|
| Landing page | Silent | None | — | — | — |
| Any button / tap | Soft, tactile | Light click | Kenney *Interface Sounds*: `click`, `select` files | < 0.1s | Very low |
| File dropped | Satisfying "it landed" | Soft thunk / pop | Kenney *Interface Sounds*: `drop` files | < 0.3s | Low |
| Parsing / loading | Building anticipation | Low drone riser (loop) | Pixabay SFX: "low drone riser", "suspense hum" | Loop | Low |
| Profile selected | Confirmed, friendly | Soft confirm chime | Kenney: `confirmation` files | < 0.4s | Low |
| **Intro sting** | Big, cinematic, *yours* | Reverse cymbal → sub boom → shimmer | Pixabay: "reverse cymbal", "cinematic boom", "logo shimmer". Mixkit: Transitions/Cinematic. Or synthesize (16.3) | ~2.5s | Loudest moment |
| **Skip Intro** pressed | Comedic | Tape-stop / rewind zip | Pixabay: "tape stop", "rewind" | < 0.6s | Medium |
| Billboard | Warm, premium | Ambient cinematic pad (loop) | Pixabay Music: "ambient cinematic pad", "dark ambient intro" | 60–90s loop | Low bed |
| Slide-to-slide | Airy, quick | Short soft whoosh | Mixkit: "fast sweep transition". Pixabay: "soft whoosh" | ~0.4s | Low |
| Number count-up | Slot-machine fun | Rapid ticks → closing "ding" | Kenney: `tick` files + `confirmation` for the ding | Ticks ~30ms | Low |
| Top 10 reveal (10→2) | Rising tension | Drum hit per number, pitched up each time | Pixabay: "tom hit", "cinematic hit" (re-pitch in code) | ~0.3s each | Medium |
| Top 10 **#1** | Payoff | Big impact + sparkle tail | Pixabay: "cinematic impact", "magic sparkle" | ~1.5s | High |
| "The One" (#1 show) | Emotional swell | Orchestral/synth swell | Pixabay Music: "epic swell", "inspiring rise" | 3–5s | Medium-high |
| **"Are You Still Watching?"** | The joke | Music cuts to silence → soft notification pop → after button press, rimshot | Pixabay: "notification pop", "rimshot", "ba dum tss" | — | Medium |
| "After Dark" | Late night | Crickets + slow clock tick, muffled bed | Pixabay: "night crickets ambience", "clock ticking" | Loop | Low |
| "Your Seasons" (months) | Light, bouncy | Plucky marimba blips per bar | Synthesize in code (16.3) or Pixabay: "marimba notification" | ~0.1s each | Low |
| "Comfort Rewatch" | Cozy | Warm lo-fi chord / vinyl crackle | Pixabay Music: "lofi chill short", SFX: "vinyl crackle" | Loop | Low |
| "Cancelled" | Self-roast | Rubber stamp thud (+ optional sad trombone) | Pixabay: "rubber stamp", "sad trombone" | ~0.5s | Medium |
| "The Streak" | Achievement | Rising arpeggio: one note per day lit up | Synthesize in code (16.3) | Short notes | Low |
| "Where You Watched" | Playful | Phone buzz / TV static blip | Pixabay: "phone vibration", "tv static short" | < 0.5s | Low |
| **Persona reveal** | The finale moment | Riser → silence → impact + choir/sparkle | Pixabay: "riser", "epic reveal", "angelic choir short" | ~4s | High |
| Next Episode countdown | Autoplay feel | Soft tick per second (5…1) | Kenney: `tick` files | Short | Very low |
| **End credits** | Bittersweet, satisfying | Mellow piano/orchestral outro bed | Pixabay Music: "emotional piano ending", "cinematic outro" | 30–60s | Medium bed |
| Post-credits scene | Teasing | Short mysterious stinger | Pixabay: "mystery stinger", "suspense hit" | ~2s | Medium |
| Share card created | "Snap!" | Camera shutter | Pixabay: "camera shutter" | < 0.3s | Low |
| Browse mode hover | Silent, like Netflix web | None | — | — | — |
| Modal open/close | Subtle | Very soft whoosh | Same as slide whoosh, quieter | ~0.3s | Very low |

### 16.3 Signature sound + synthesized sounds (no licensing needed)
The **intro sting is your brand**, so it's worth making it unique instead of using a stock file everyone else uses. Two good options:

- **Layer stock pieces** (reverse cymbal + boom + shimmer from Pixabay/Mixkit) in a free editor like Audacity and export one custom file. Layering and editing makes it a new creative work, not a copy of one stock file.
- **Synthesize it in the browser with Tone.js**: a filtered noise sweep up, then a low sine "boom" with a long reverb tail, then a bright two-note chord in your own key. Zero file size and zero licensing.

Also synthesize the **repetitive musical bits** in code (Web Audio API / Tone.js) rather than shipping files:
- Count-up ticks (short filtered clicks).
- Streak arpeggio (pentatonic scale, one step up per day, so it always sounds pleasant).
- Month blips in "Your Seasons" (pitch follows the bar height, so busy months literally sound higher).

This turns the data itself into sound, which feels clever and personal.

### 16.4 Where to get sounds (checked licences)

| Source | What it's best for | Licence in short | Attribution |
|---|---|---|---|
| **Kenney – Interface Sounds** (100 files) & **UI Audio** (50 files) | All UI clicks, ticks, toggles, confirms | CC0 / public domain | Not required |
| **Pixabay** (SFX + Music) | Stingers, impacts, whooshes, ambience, music beds | Pixabay Content License: free for commercial use | Not required |
| **Mixkit** | Polished transitions, whooshes, interface sounds | Mixkit free licence: commercial + personal | Not required |
| **Freesound.org** | Niche or unusual sounds | Varies **per file** (CC0, CC-BY, CC-BY-NC…) | Depends: filter to **CC0** to keep it simple |
| **Uppbeat** | Skip for this project | Free tier aims at video creators, has download limits and needs credit | Required on free tier |

Licence pages (checked Dec 2026):
- Kenney Interface Sounds: https://kenney.nl/assets/interface-sounds (CC0, 100 files)
- Kenney UI Audio: https://www.kenney.nl/assets/ui-audio (CC0, 50 files)
- Pixabay licence: https://pixabay.com/service/license/ (free commercial use, no attribution; no selling or distributing files on a standalone basis)
- Pixabay terms: https://pixabay.com/service/terms/
- Mixkit sound effects: https://mixkit.co/free-sound-effects/ (free commercial use, no attribution; no redistribution of sounds on their own)
- Freesound: https://freesound.org (check the licence shown on each file)
- Uppbeat free plan: https://uppbeat.io/free

**What this means for Binged:**
- Using sounds *inside* your app is fine. **Don't** add a "download our sounds" feature, and don't ship the raw files as a sound pack.
- Keep a `SOUND_CREDITS.md` file with each file's name, source URL, author and licence. Even when credit is optional, it saves headaches later.
- Nice touch: add a line to the **End Credits** sequence: *"Sound design: [you]. Additional sounds: Kenney, Pixabay, Mixkit."*
- Avoid CC-BY-NC (non-commercial) files if you might ever monetize, and CC-BY-SA if you don't want share-alike obligations.
- Licences can change. Re-check each source's licence page on the day you download, and save a screenshot with your credits file.

### 16.5 Music beds: keep it simple
Use **3–4 tracks total**, not one per slide:

| Act | Slides | Mood | Pixabay Music search |
|---|---|---|---|
| Act 1: "The Setup" | Billboard → E1–E4 | Building, confident, modern | "cinematic electronic build", "upbeat trailer" |
| Act 2: "The Binge" | E5–E11 | Playful, groovy, a bit cheeky | "funky groove", "quirky upbeat" |
| Act 3: "The Reveal" | E12–Persona | Epic, emotional | "epic inspiring", "cinematic emotional rise" |
| Credits | Credits + post-credits | Bittersweet, warm | "emotional piano ending" |

- **Crossfade** acts over ~1.5s.
- **Duck** music by ~40% whenever a stinger plays, then fade back up.
- Pick tracks with a clear **BPM**. Optionally time slide auto-advance to land on a beat (e.g., every 8 bars), which makes the story feel edited, like Spotify Wrapped.

### 16.6 Captions for sound (accessibility + comedy)
Add a **CC button** to the player, like Netflix. When on, show subtitle-style sound captions in Netflix's style:
- `[ominous drumroll]`
- `[record scratch]`
- `[a single cricket chirps]`
- `[orchestra swells dramatically for no reason]`

It's accessible for deaf and hard-of-hearing users, and the captions are funny enough that people will screenshot them.

### 16.7 Haptics (mobile)
Pair key sounds with vibration on Android (`navigator.vibrate`; iOS Safari doesn't support it):
- Count-up end: one short buzz (20ms)
- #1 reveal / persona impact: double pulse (`[30, 40, 60]`)
- Cancelled stamp: one firm buzz (50ms)

### 16.8 Implementation

| Concern | Approach |
|---|---|
| Library | **Howler.js** for files (audio sprites, cross-browser, mobile unlock) + **Tone.js** for synthesized sounds |
| SFX packaging | Combine all SFX into **one audio sprite** (one file, many sounds), e.g. with the `audiosprite` CLI. One request, instant playback |
| Formats | **Opus in .webm** (small, great quality) with **.mp3** fallback |
| File budget | SFX sprite < 200 KB; each music bed < 1.5 MB; total < 6 MB |
| Loading | Preload the SFX sprite + Act 1 music when the user reaches the Billboard; lazy-load later acts during earlier ones |
| Unlock | Start the audio context on the **Play** tap. If the user picks "More Info", stay silent |
| Loudness | Normalize everything: music beds around −20 LUFS, stingers around −16 LUFS, UI sounds around −26 LUFS, so nothing jumps out |
| Tab hidden | Pause on `visibilitychange`, resume (with a fade) when the user comes back |
| Settings | 🔊 Mute toggle in the player (remembered in `localStorage`), plus a settings sheet with **Music** and **Effects** sliders |
| Mobile default | Start **muted on mobile** if the device is likely in public; show a pulsing 🔇 "Tap for sound" chip on the first slide. Desktop starts with sound after Play |
| iOS gotcha | The ringer/silent switch can mute Web Audio on iPhones. Show a hint like "No sound? Check your silent switch" if the user taps unmute |
| Reduced motion | Doesn't mean "no sound", but offer **"Calm mode"**: no impacts or risers, music beds only |
| Share cards / video | If you later export a video version of the story, use only sounds whose licence allows use in shared videos (Pixabay/Mixkit/Kenney all do) |

### 16.9 Sound checklist before launch
- [ ] Nothing plays before the user presses Play
- [ ] Intro sting is original and doesn't resemble Netflix's
- [ ] Every sound file is listed in `SOUND_CREDITS.md` with source + licence
- [ ] No CC-BY-NC / unclear-licence files
- [ ] Music ducks under stingers; no clipping on the loudest moment
- [ ] Mute state persists; CC captions work
- [ ] Tested on iPhone (silent switch), Android Chrome, desktop Safari/Chrome/Firefox
- [ ] Total audio download under budget on a slow 3G throttle

---

## 17. Animation & Motion

Motion is what makes Binged feel like a **streaming app** rather than a web page. The rule: **Netflix motion for the shell** (smooth, heavy, cinematic, nothing bouncy) and **Spotify-style energy for the content** (kinetic type, bold reveals, playful timing).

### 17.1 Motion principles
1. **Cinematic, not cartoony.** Things glide, zoom slowly and fade through black. Bounce is reserved for jokes.
2. **Every animation has a job**: guide attention, build anticipation, or reward. If it does none of those, cut it.
3. **Choreograph, don't dump.** Elements enter in a staggered order (title → number → caption → visual), never all at once.
4. **Animation and sound share one timeline**, so every impact sound lands on a visual hit (see 17.12).
5. **Only animate `transform` and `opacity`** (plus `filter` sparingly). This keeps everything at 60fps on mid-range phones.
6. **Always skippable.** A tap fast-forwards any running animation to its end state.

### 17.2 Motion tokens
Define these once (as CSS variables and JS constants) and use them everywhere so the app feels consistent.

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 100ms | Button press, toggle |
| `--dur-fast` | 200ms | Hover, small fades |
| `--dur-base` | 350ms | Modals, cards, slide content |
| `--dur-slow` | 600ms | Screen transitions |
| `--dur-cinematic` | 1200ms | Billboard, reveals, count-ups |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Things entering (default) |
| `--ease-in` | `cubic-bezier(0.7, 0, 0.84, 0)` | Things leaving |
| `--ease-cinematic` | `cubic-bezier(0.5, 0, 0.1, 1)` | Slow zooms, hero movement |
| `--ease-snap` | spring (stiffness 400, damping 30) | Taps, drags, card snaps |
| `--ease-bounce` | spring (stiffness 300, damping 12) | Comedy moments only |
| `--stagger` | 60–90ms | Gap between staggered items |

### 17.3 Loading animations (every waiting moment is a mini show)

**A. First app load (splash)**
- Black screen → a thin red light streak sweeps left to right → the **BINGED** wordmark fades up behind it with a soft glow.
- If loading finishes in under 400ms, skip the splash entirely. Never make people wait for an animation.

**B. Parsing the CSV (the star loader)**
Show the classic streaming **red spinner ring** in the center, plus three things that make it fun:
1. **A reel of real titles.** As rows are parsed, the actual show names from their file scroll past behind the spinner like a film reel or a fast departure board, blurred and fading at the edges. People see *their own shows* flying by, which is instantly exciting.
2. **A live counter** under the spinner: `Found 1,204 episodes · 87 titles…`, ticking up as the Web Worker reports progress.
3. **Phase labels with the jokes** (crossfading every ~1.2s):
   `Reading your file…` → `Counting "just one more" episodes…` → `Finding that show you'll deny watching…` → `Rolling the opening credits…`

When parsing finishes, the spinner **contracts into a single red dot**, the dot expands into a full-screen red flash, and that cuts to the profile picker. (If parsing takes under 1s, still show the loader for at least ~1.2s. A recap that loads instantly feels less "computed".)

**C. Skeleton screens (Browse Mode)**
- Rows of dark gray poster-shaped blocks with a slow diagonal **shimmer** sweep (1.6s loop), the same style streaming apps use.
- The skeleton shapes exactly match the real layout so nothing jumps when content arrives.

**D. Poster images**
- **Blur-up:** show the generated gradient poster (or a tiny blurred thumbnail) first, then crossfade to the sharp poster over 300ms once loaded.
- With TMDB enrichment loading in the background, posters **"develop"** one by one, staggered left to right along each row, instead of popping in randomly.

**E. Generating a share card**
- The card slides up from the bottom like a **poster being printed**: it reveals top-to-bottom behind a moving light bar, with a camera-shutter flash at the end (paired with the shutter sound).

**F. Gag loader**
- Right before the persona reveal, show a fake **buffering spinner stuck at 99%** for about 1 second, with the caption *"Buffering your personality…"*. Then it snaps to 100% and the reveal starts. It's a familiar streaming frustration turned into a joke.

**G. Upload button states**
- Idle: subtle breathing glow on the drop zone border.
- Drag-over: border turns red, zone scales to 1.02, the icon lifts and a "Drop it" label slides in.
- Dropped: the file icon **falls into the zone** and the zone flashes once.

### 17.4 Screen transitions

| From → To | Animation |
|---|---|
| Landing → Guide/Upload | Content fades out and slides up 24px; next screen fades in from 24px below (`--dur-slow`) |
| Upload → Profile picker | Red flash cut (from the loader), then profiles **stagger in** with scale 0.9 → 1 |
| **Profile picked → Year/Intro** | The chosen avatar **zooms to fill the screen** while the others fade out, just like picking a profile on a streaming app. The screen goes black from the avatar's center. |
| Intro sting → Billboard | Sting resolves into a white-hot glow that fades to reveal the Billboard behind it |
| Billboard → Story (Play) | The Play button's icon expands into a full-screen black circle (circular reveal from the button's position), and the first slide fades in |
| Story → Browse | The last slide **shrinks into a poster card** that flies into the top-left of the browse page's first row (shared-element transition) |
| Card → Detail modal | The poster **morphs into the modal hero** (View Transitions API, or a FLIP animation). Closing reverses it back into the exact card it came from |
| Any → Error | Quick glitch: 2–3 frames of RGB split + horizontal slice offset, then the error screen |

Use the **View Transitions API** where supported (Chrome, Edge, Safari 18+) and fall back to a simple crossfade elsewhere.

### 17.5 The intro sting (timeline)

| Time | Visual | Sound |
|---|---|---|
| 0ms | Pure black | Reverse cymbal begins |
| 200ms | A single vertical red line appears in the center, very thin | — |
| 400–1300ms | The line **splits into dozens of ribbons** of red/crimson/pink light that fan outward, with blur and glow | Riser builds |
| 1300ms | Ribbons rush back together into the center | Brief silence |
| 1400ms | **Flash**: "A [NAME] ORIGINAL" slams in (scale 1.15 → 1, letter-spacing tightens) | Sub boom hits |
| 1400–2500ms | Title holds with a slow push-in; light dust particles drift | Shimmer tail |
| 2500ms | Fade to Billboard | — |

"Skip Intro" appears at 1000ms with a slide-in from the right. Pressing it makes the ribbons **rewind** (play the timeline backwards at 4× speed with the tape-stop sound), then cut to the Billboard. The joke is that skipping is itself animated.

### 17.6 The Billboard
- **Background:** mosaic of the top 5 posters, blurred, with a slow **Ken Burns** push-in (scale 1 → 1.08 over 20s, alternating direction on loop).
- **Gradient vignette** slowly fades in over the first 800ms so text becomes readable.
- **Entrance stagger** (90ms apart): "A [NAME] ORIGINAL" → giant title (slides up 40px, fades in) → metadata line (`98% Match` counts up from 0 in green) → tagline → buttons → "Starring" row.
- **Idle behavior:** after ~5s, the title shrinks slightly and moves up, like a streaming billboard when its trailer starts. Meanwhile the background mosaic slowly **crossfades between the top shows** as a "trailer".
- **Desktop parallax:** the background moves slightly with the mouse (max 12px). **Mobile:** use the gyroscope (with permission on iOS), or skip it.

### 17.7 Story player animations

**Chrome**
- **Progress bars:** the current segment fills linearly in red with the slide's duration. Paused = the fill stops and the bar gently pulses.
- **Tap feedback:** tapping right/left shows a quick translucent ripple at that edge with a chevron (› or ‹), so people learn the controls without instructions.
- **Hold to pause:** content dims to 70% brightness and scales to 0.98. The episode label and a ⏸ icon fade in. Releasing restores it.
- **Swipe down to exit (mobile):** the whole slide follows the finger (with resistance) and shrinks/rounds its corners as it moves. Past a threshold it flies down and out; otherwise it springs back.
- **Slide change:** outgoing content fades and scales to 0.96; incoming content starts at 1.04 and settles to 1.0 (`--dur-base`). Background colors **crossfade**, so the color worlds blend into each other.
- **Next Episode card:** the current slide **shrinks to a thumbnail** in the top-left corner (like a streaming post-play screen), and the next-episode card slides in on the right with a **circular countdown ring** that drains over 5s.

**Text effects (Spotify energy)**
- **Big headlines:** word-by-word reveal. Each word slides up from a mask (clipped), staggered 60ms.
- **Key numbers:** **odometer roll**, with each digit spinning vertically and settling left to right, the leftmost digit first. Comma separators fade in at the end.
- **Highlighted words** (show names, the punchline) get a red underline that draws itself left to right after the sentence lands.
- **Punchlines** arrive last, after a 400ms beat of stillness. Comedy needs the pause.

### 17.8 Episode-by-episode choreography

| Episode | Animation idea |
|---|---|
| **E1 "Previously On…"** | Film-grain overlay + a quick **rewind effect** (scanlines, a fast backward blur) flashing through months until it stops on January 1st. A VHS-style date stamp types out in the corner. |
| **E2 "By the Numbers"** | Total hours **odometer-rolls** up. Then the comparison builds visually: e.g., tiny airplane icons **fly across the screen** one after another while the "69 flights" counter climbs. |
| **E3 "Your Top 10"** | Giant outlined numbers **slam in from the left** one at a time (10 → 2), each with a slight camera shake. Posters slide out from behind the numbers. Before #1, everything blurs and dims; then #1 **rises from below** with a light sweep across its poster. |
| **E4 "The One"** | The #1 poster expands to full-bleed with a slow Ken Burns. Stats **drop in like subtitles** at the bottom. A progress-style bar fills across all its seasons, episode tick marks lighting up one by one. |
| **E5 "Are You Still Watching?"** | The slide plays a fake "show" (an animated looping montage of their binge-day posters), then **freezes and dims**, and the familiar prompt slides up. After the tap: the dialog **shakes**, then shatters/falls away to reveal *"You were. For 11 episodes."* |
| **E6 "After Dark"** | The background fades from sunset orange to deep night as the **24-hour radial clock draws itself** clockwise, bars growing outward per hour. The peak hour **glows and pulses**. Small stars twinkle in; a moon rises behind the clock. |
| **E7 "Your Seasons"** | Month bars **grow up from the floor** in sequence (Jan → Dec), each with a pitched blip. The busiest month gets a **spotlight** cone from above; the quietest month greys out with a little "On Hiatus" sticker that tilts on. |
| **E8 "Comfort Rewatch"** | The poster appears in a warm amber glow. A **rewind icon spins** and a counter shows `×6` ticking up. Soft floating bokeh particles; the edges of the screen get a warm vignette. |
| **E9 "Cancelled"** | Posters fall in and settle **like tossed cards**, slightly rotated. Then a red **CANCELLED stamp slams** onto each one (scale 1.6 → 1 with a tiny shake and ink-splatter mask), staggered. |
| **E10 "The Streak"** | A calendar strip scrolls sideways; each day of the streak **lights up in sequence** (chain reaction, accelerating), and the counter climbs. Ends with a small **flame** icon flaring on the number. |
| **E11 "Where You Watched"** | Device icons (TV, phone, laptop) slide in; each **fills up like a liquid** to its percentage. The winning device **bounces** once (one of the allowed comedy bounces). |
| **E12 "Genre DNA"** | A **double helix rotates** in 3D (CSS 3D transforms or a light canvas), with colored segments per genre. It then unwinds into a horizontal stacked bar with labels. |
| **E13 "Movies vs Series"** | Split screen: one side a **long film strip** sliding past; the other side **episode blocks** stacking up like Tetris. The divider moves to show the ratio. |
| **E14 "Household Battle"** | Profile avatars **race** across like a horse race, then settle into a podium. A crown **drops onto** the winner with a little wobble. |
| **E15 Persona** | See 17.9. |

### 17.9 Persona reveal (the biggest moment)
1. The **buffering gag** (17.3 F).
2. Screen goes black. A single **card back** (with the BINGED pattern) fades in, floating and gently rotating.
3. Tension: the card **shakes slightly**, light leaks from its edges, and the riser builds.
4. **Flip:** the card flips (3D `rotateY`) with a flash, revealing the persona art, name and tagline. Particles burst outward in the persona's colors.
5. The card has a **holographic foil shimmer** (a gradient layer that moves with the mouse on desktop or the phone's tilt on mobile), like a rare trading card. People love tilting it.
6. Secondary traits **slide in as chips** underneath, staggered.

Build this with **Rive** (state machine: idle → shake → flip → shimmer) or CSS 3D + a small canvas particle burst.

### 17.10 End credits & post-credits
- Credits **scroll upward** at film-credit speed (about 40px/s), center-aligned, with names in bold and roles in muted gray.
- **Hold to fast-forward** (2.5× speed, with a ⏩ indicator), just like holding on a video.
- The user's top poster sits **small in the corner**, like the shrunk "now playing" window during real end credits.
- **Post-credits teaser:** after the credits, the screen stays black for 1.5s (people think it's over), then a **flicker** brings up the post-credits scene.

### 17.11 Browse Mode animations
- **Rows:** horizontal scroll with momentum. On desktop, arrow buttons fade in on row hover and move one "page" of cards per click with `--ease-cinematic`.
- **Hover card (desktop):** after a **300ms delay** (so passing over doesn't trigger it), the card scales 1 → 1.3, lifts with a shadow, and a stats panel expands below it. Cards at the row edges grow inward so they don't clip.
- **Focus (TV/keyboard):** the focused card scales to 1.1 with a white outline; the row **auto-scrolls** to keep focus in view.
- **Top 10 row:** the big numbers have a subtle **gradient sweep** every few seconds.
- **"Continue Watching" progress bars** fill from 0 when the row scrolls into view.
- **Detail modal:** shared-element morph from the card (17.4); the episode list **staggers in** row by row; the watched ✓ checkmarks **draw themselves**.
- **Rows entering view:** fade + rise 16px as they scroll into view (once only, not every time).

### 17.12 Micro-interactions
- **Buttons:** press = scale 0.96 (`--dur-instant`), release = spring back. Primary red buttons get a soft glow on hover.
- **Play ↔ Pause icon** morphs between shapes instead of swapping.
- **Mute icon:** sound waves animate out when unmuting; a slash draws across when muting.
- **Toggles** (hide titles): the knob slides with a spring; when a title is hidden, its poster **pixelates and blurs** into the "Classified" tile.
- **"Rate your year":** at the end, show thumbs down / thumbs up / **two thumbs up**, like streaming rating buttons. Tapping two thumbs up triggers a burst of small thumbs floating up. (Fun, and it gives you feedback data.)
- **Copy/Download success:** the button text crossfades to "✓ Saved" and back after 2s.
- **Profile tiles:** on hover/focus, a white outline and scale 1.05; the name text brightens.
- **Year "seasons" picker:** the selected season slides an underline beneath it (shared layout animation).

### 17.13 Easter-egg animations
- **Idle screensaver:** if Browse Mode sits untouched for 60s, the screen dims and the user's #1 poster starts **bouncing around like an old DVD logo**, changing tint at each wall. If it ever hits a corner exactly, show confetti and *"It finally happened."* Any input wakes it.
- **Keyboard code** (↑↑↓↓←→←→): all posters flip over and the UI switches to a retro CRT look (scanlines, curvature) for one viewing.
- **Long-press the BINGED logo:** the letters fall and stack like Tetris blocks, then reassemble.
- **3am visitors:** if someone opens the app between 2–5am local time, the Billboard tagline swaps to *"…and you're here at 3am. Of course you are."* with a slow-blinking cursor.

### 17.14 Error & empty states
- **Wrong or corrupted file:** a streaming-style error screen with a **glitch transition**, a big title and a code: *"Something went wrong. Error BNG-404: That file doesn't look like a viewing history."*, then a red "Try another file" button. The glitch plays once; then the screen is calm.
- **Very little data:** a gentle animation of a single lonely poster in a big empty row: *"A short season. Every great series starts somewhere."*
- **No data for a year:** a tumbleweed drifts across an empty billboard (a comedy moment, so bounce is allowed).

### 17.15 Responsive & device-aware motion

| Device | Motion level |
|---|---|
| **Phone** | Full story choreography; simplified particles (fewer, smaller); gyroscope tilt for the persona card; swipe gestures with drag physics |
| **Tablet** | Same as phone plus parallax on the Billboard; larger, slower reveals in landscape |
| **Desktop** | Full experience: mouse parallax, hover cards, foil shimmer follows the cursor, keyboard shortcuts with visual feedback |
| **TV / 10-foot** | Slower, bigger movements (×1.25 durations); strong focus animations; no hover-dependent effects; no particles (TV browsers are weak) |
| **Low-end devices** | Detect with `navigator.hardwareConcurrency <= 4` or `navigator.deviceMemory <= 2`, or measure dropped frames in the first 2 seconds. Automatically turn off blur, particles, Ken Burns and 3D, and keep fades and transforms |

### 17.16 Reduced motion
When `prefers-reduced-motion: reduce` is on (or the user picks **Calm mode** in settings):

| Normal | Reduced |
|---|---|
| Slide/zoom transitions | Simple 200ms crossfades |
| Odometer count-ups | Final number appears with a fade |
| Ken Burns, parallax, tilt | Static images |
| Shakes, slams, bounces, glitches | Removed |
| Particles, confetti | Removed |
| Auto-advancing stories | Off by default (manual tap) |
| Intro sting | Wordmark fades in, no ribbons |

The content and jokes stay the same; only the movement changes.

### 17.17 Tools for the job

| Need | Tool |
|---|---|
| UI, layout and shared-element transitions, gestures | **Framer Motion** (Motion for React) |
| Long choreographed timelines (intro sting, Top 10, credits) with sound cues | **GSAP** timelines (`tl.call()` to fire sounds at exact moments) |
| Persona card and other interactive, stateful animations | **Rive** (state machines, tiny files) |
| Illustrated one-off animations (tumbleweed, crown drop, flame) | **Lottie / dotLottie** (After Effects exports) |
| Particles, ribbons, DNA helix | Small **Canvas 2D** scripts (or `tsParticles` for bursts) |
| Page-level transitions | **View Transitions API** with a crossfade fallback |
| Count-ups | A tiny `requestAnimationFrame` loop, or Framer Motion's `animate()` |

### 17.18 Performance rules
- Animate only `transform` and `opacity`; use `filter: blur()` only on small or static elements.
- Use `will-change` only on elements that are about to animate, and remove it afterwards.
- Preload the next slide's images while the current slide plays, so nothing pops in mid-animation.
- Keep each Lottie/Rive file under ~100 KB; lazy-load animations for later episodes.
- Pause all loops (Ken Burns, shimmer, particles) when off-screen or when the tab is hidden.
- Target a steady **60fps on a mid-range Android phone**. Test with Chrome DevTools CPU throttling at 4× slowdown.
- Never block interaction on an animation: tapping during any animation jumps it to its end state.

### 17.19 Animation checklist before launch
- [ ] Every loading state has an animation (splash, parsing, skeletons, posters, share card)
- [ ] Parsing loader shows real titles and a live counter
- [ ] Profile zoom, Play circle reveal and card → modal morph all work
- [ ] Every story episode has its own choreography, and punchlines land after a pause
- [ ] Sound cues are synced to the animation timeline
- [ ] Reduced motion / Calm mode tested end to end
- [ ] Smooth on a mid-range Android phone, an iPhone, desktop and a TV browser
- [ ] Low-end detection turns off heavy effects automatically
- [ ] Any animation can be skipped with a tap

---

## 18. What Real Uploads Look Like (from the sample file)

The sample `NetflixViewingHistory.csv` is the **quick export**, which is the version most people will upload. This section records exactly what it contains and how the app must handle it. Every number below was computed from the whole sample file.

### 18.1 File shape
```
Title,Date
"Daredevil","12/3/26"
"Spider-Man: Brand New Day","11/26/26"
"Percy Jackson and the Olympians: Season 2: Episode 8","10/22/26"
"Dead-End Job: Limited Series: Last Carnival","11/2/26"
```
- **Two columns only:** `Title`, `Date`. No time, no duration, no device, no profile.
- **2,879 rows** spanning **Sep 2019 → Dec 2026** (about 7 years in one file).
- **Newest first.** Sort it yourself; don't rely on the order.
- **Dates are `M/D/YY`** (US order, 2-digit year) in this file. Other regions may export `D/M/YY` or 4-digit years, so keep the format detection from §9.2.
- Every value is quoted; titles contain commas and colons, so always use a real CSV parser.
- One profile per file. The quick export comes from a single profile's page.

### 18.2 Messy data found in the sample (must handle)

| Issue | Example from the file | How to handle |
|---|---|---|
| **Missing show name** | `" : Episode 16"` (93 rows) | Netflix sometimes drops the title. Exclude these from rankings, but count them in totals and mention them softly: *"93 plays had no title in your file."* |
| **Blank title** | `" "` | Same as above |
| **Exact duplicate rows** | same title + same date (2 rows) | Count once for "titles", but keep for "plays" (could be a genuine rewatch the same day) |
| **Many season words** | `Season 2`, `Limited Series`, `Part 3`, `Book Four`, `Volume 1`, `Collection`, `Chapter`, `Series` | Season matcher must include all of them (`Season`, `Limited Series`, `Part`, `Book`, `Volume`, `Series`, `Collection`, `Chapter`) |
| **Season with a subtitle** | `The Legend of Korra: Book Four: Balance: The Last Stand` (4–5 colon parts) | Show = text before the season part; season = season part (+ subtitle); episode = the last part |
| **No season word at all** | `Shadows of the Ten Ninja: Episode 1`, `Itaewon Class: Episode 16` | If the last part matches `Episode N`, it's a series |
| **Series that look like films** | `Taxi Driver: …`, `Sisyphus: …` (2 parts, no season word) | If the same prefix appears **3+ times**, treat it as a series |
| **Films with colons** | `Spider-Man: Brand New Day` | One appearance with 2 parts and no season/episode marker → film |
| **Spin-off sub-series** | `Terror Tuesday: Extreme: Viral Curse` | Treat the middle part as a season-like grouping under the main show |
| **Mixed capitalization** | `MINDHUNTER` | Keep as-is for display; compare names case-insensitively |

**Rewatch detection key** must be `show + season + episode`, not `show + episode`. Without the season, `Lupin` Part 1 and Part 3 "Chapter 8" look like the same episode and produce false rewatches.

### 18.3 What this sample's 2026 recap would say
Running the parsing rules on the sample's 2026 rows gives real content for the episodes:

| Episode | Result from the sample |
|---|---|
| E1 "Previously On…" | First play of 2026: **Sweet Home**, Season 3, Episode 2 on **Jan 2** |
| E2 "By the Numbers" | **357 plays · 115 titles · 285 episodes · 72 films** over **151 days** |
| E3 Top 10 | 1 Heroes (67) · 2 MINDHUNTER (19) · 3 Teach You a Lesson · 4 Trigger · 5 Riding a Unicorn · 6 Bloodhounds · 7 Dead-End Job · 8 Lupin · 9 The Gentlemen · 10 I Will Find You |
| E4 "The One" | **Heroes**: 67 episodes, **Jul 16 → Oct 4** |
| E5 "Are You Still Watching?" | **9 episodes of Heroes on Friday, Jul 24** |
| E7 "Your Seasons" | Busiest month: **July (60 plays)**. Quietest full month: Feb (15) |
| Weekend Warrior check | **Sunday dominates (104 plays)**, almost double any other day, so this person gets the *Weekend Warrior* persona |
| E9 "Cancelled" | 7 series started with one episode and never continued (e.g., Ransom Canyon, Shadow and Bone, MobLand) |
| E10 "The Streak" | **14 days in a row** |
| "Previous Seasons" | Data for **2019 → 2026**, so the year picker has 8 seasons. 2022 was the biggest year (657 plays) |

This shows the quick export alone can carry a great recap.

### 18.4 What the quick export can't do (and the fix)

| Missing | Affected episodes | Fix |
|---|---|---|
| Watch time | E2 hours, "17 days straight" comparisons | **Estimate it.** With TMDB enrichment, use real runtimes per episode/film. Without it, use averages (~45 min per episode, ~110 min per film) and always label it: *"≈ 346 hours (estimated)"*. That is what this sample works out to with those averages. |
| Time of day | E6 "After Dark", Night Owl persona | Hide E6. Replace with **"Your Week"**: a day-of-week chart (Sunday spike!) |
| Device | E11 "Where You Watched" | Hide |
| Profiles | Profile picker, E14 "Household Battle" | Skip the picker; ask for a name instead. For households, let people **upload several files** (one per profile) to unlock the Battle |
| Exact binge session length | E5 precision | Use **plays per day** (works well, as the sample shows) |

The upload screen should tell people this is fine: *"Quick file detected. You're good to go! Upload the full data export later for hours, times of day and devices."*

### 18.5 Parsing rules (reference pseudocode)
```js
const SEASON = /^(Season|Limited Series|Part|Book|Volume|Series|Collection|Chapter)\b/i;
const EPISODE = /^Episode \d+$/i;

function parseTitle(raw) {
  const t = raw.trim();
  if (!t || t.startsWith(':')) return { kind: 'unknown' };      // missing title

  const parts = t.split(': ');
  const s = parts.findIndex((p, i) => i > 0 && SEASON.test(p));
  if (s > 0) {
    return { kind: 'series', show: parts.slice(0, s).join(': '),
             season: parts[s], episode: parts.slice(s + 1).join(': ') };
  }
  if (parts.length >= 2 && EPISODE.test(parts.at(-1))) {
    return { kind: 'series', show: parts.slice(0, -1).join(': '),
             season: null, episode: parts.at(-1) };
  }
  return { kind: 'maybe', title: t };   // decided in a second pass:
  // if this prefix (text before the first ': ') appears 3+ times → series, otherwise → film
}

// Date: detect M/D vs D/M across the whole file, expand 2-digit years (26 → 2026)
```

---

## 19. Genres & Taste

The CSV contains **only titles and dates**, with no genres. Genres, posters, languages, release years, runtimes and cast all come from **enrichment**: matching each title to TMDB (The Movie Database). Everything in this section depends on that step, and the app must still work if it's off.

### 19.1 Enrichment pipeline
```
Parsed titles (unique shows + films, ~100–400 per file)
   → batch to /api/enrich  (serverless proxy, titles only, no dates)
   → proxy: cache lookup → TMDB search (TV for series, Movie for films)
            → best match → details (+ credits)  → cache
   → returns: id, poster, backdrop, genres, original language,
              origin country, first air/release year, runtime,
              episode count, networks, top cast, popularity, rating
   → stored in IndexedDB on the device
```

**Matching rules**
- Series (from §18 parsing) → search TV. Films → search Movie. If no result, try the other type.
- Prefer exact (case-insensitive) title matches; then the most popular result.
- Use the year the person watched it as a hint: a show they watched in 2022 can't have premiered in 2024.
- Store a **match confidence**. Low-confidence matches are left out of genre stats and shown with a generated poster.
- Let users **fix wrong matches** in Browse Mode ("Not this show?" → pick from the top 5 results). Small feature, big trust.

**Progressive loading**
- The story **starts immediately** with the parsed data. Enrichment runs in the background (top 50 titles first, since those appear in the story).
- Genre slides are placed **later in the story** (Act 3), giving enrichment time to finish. If it isn't ready, the slide waits briefly with a "decoding your taste…" loader, or is skipped.

**Privacy**
- Enrichment is a clear toggle on the upload screen: **"Fetch posters & genres (sends show titles only, never your dates or history)"**. On by default, easy to turn off.

**TMDB rules to respect**
- The API is free for non-commercial projects with attribution. Commercial use needs a licence from TMDB.
- Show the **TMDB logo and attribution notice** (in the footer and the credits sequence).
- Keep the key in the proxy, cache responses, and stay under their rate limits (batch, queue, back off on 429 errors). Check their current caching terms before deciding how long to keep data.

### 19.2 Genre & taste stats

| Stat | How it's calculated | Example line |
|---|---|---|
| **Top genres** | Each play counts toward its title's genres (weighted by plays, or by estimated minutes) | *"You're 38% Crime, 24% Drama, 15% Sci-Fi & Fantasy."* |
| **Genre of each month** | Top genre per month | *"July was all Sci-Fi. October went dark: Thriller."* |
| **Genre journey** | How the top genre changed through the year | *"You started the year in Romance and ended it in Horror. Are you okay?"* |
| **World map / languages** | Original language + origin country | *"52% of what you watched wasn't in English. You've visited 9 countries from your sofa."* |
| **K-drama meter** (or any top non-English language) | Share of Korean-language series | *"41% K-drama. Fluent in 'Oppa' by now."* (The sample file is full of these: Itaewon Class, Start-Up, Sweet Home, Taxi Driver, Bloodhounds…) |
| **Your decade** | Average release year of what you watched | *"Your taste lives in 2016."* |
| **Fresh vs Vintage** | Share of titles released this year vs older | *"62% brand new. You watch things the week they drop."* |
| **Day-One Viewer** | Watched within 7 days of release | *"You were there on day one for 6 shows."* |
| **Mainstream vs Hidden Gems** | TMDB popularity percentile of your titles | *"You're 70% hidden gems. Your friends have never heard of half of these."* |
| **Critic score** | Average TMDB rating of your titles | *"Your average show scores 7.6. Taste confirmed."* |
| **Co-Star of the Year** | Actor appearing across the most of your watched titles/episodes | *"You spent 49 hours with Milo Ventimiglia."* (Heroes, from the sample) |
| **Originals share** | Titles whose network is Netflix | *"80% were Netflix Originals."* |
| **Series vs film runtimes** | Average runtime of films you finish | *"You like your films long: average 2h 14m."* |
| **Animated & anime** | Animation genre + Japanese origin | *"Anime made up 12% of your year."* |

### 19.3 Genre slides

**E12 "Genre DNA"** (already in the story) becomes a mini sequence:
1. **The helix** spins and unwinds into your top 5 genres with percentages (§17.8).
2. **"Your year in genres"**: a stream graph across Jan–Dec; each genre a colored river that swells and shrinks. The journey line appears over it (*"Romance → Horror"*).
3. **"Around the World"**: a dark globe or flat world map where the countries you "visited" light up one by one in red, with a counter (*"9 countries · 6 languages"*). Tapping a country on the browse page lists those titles.
4. **"Your Decade"**: a timeline ruler sliding back through the years and stopping at your average release year, with a retro-styled title card for that era.

**Browse Mode rows from genres**
- One row per top genre: *"Your Crime Era"*, *"Your Sci-Fi Escapes"*, *"Your K-Drama Collection"*.
- *"Hidden Gems You Found"* (lowest popularity, high rating).
- *"Day One"* (watched in launch week).

### 19.4 Genre fallback (no enrichment)
- Hide genre, language, decade and co-star slides entirely. Never show empty charts.
- Story still has 10+ episodes from the CSV alone (§18.3).
- Show one small hint at the end: *"Turn on posters & genres for your Genre DNA."*

---

## 20. What Your Viewing Says About You

Spotify's most shared moments are the ones that **feel like a personality reading**. Binged gets an **insight engine**: rules that turn stats into short, funny, oddly accurate lines about the person, presented like a show's character profile.

### 20.1 The "Character Profile" slide
After the persona reveal, a new slide shows the user as if they were a **character in their own show**, styled like a cast bio page:

```
TOLU
Played by: Tolu (yourself)

Character traits:   Loyal · Patient · Dangerously curious
Strength:           Will finish 67 episodes of a 2006 show
Weakness:           Starting new shows on Sundays at 11pm
Catchphrase:        "Just one more."
Last seen:          Sunday, on the sofa, three episodes into Heroes
```

Each line is picked from a rule bank (below). People screenshot this.

### 20.2 Insight rule bank
Each insight has a **trigger**, a **confidence** (how strongly the data supports it), and a few **wording variants** so two friends don't get identical lines. Show the 4–6 strongest.

| Signal (data) | Trigger | What it says about you |
|---|---|---|
| Top show share | #1 show ≥ 20% of plays | *"Loyal. When you commit, you COMMIT."* |
| Unique titles | Many titles, small top-3 share | *"Curious. You'd rather try 10 shows than finish 1."* |
| Cancelled count | Many 1-episode starts | *"Picky. You give a show one chance, and one only."* |
| Finished old shows | Avg release year 10+ years before watching | *"Late to the party, but always shows up. You watch the classics everyone 'meant to'."* (Heroes is from 2006!) |
| Day-one releases | Many launch-week watches | *"Spoiler-proof. You watch it before the group chat can ruin it."* |
| Weekend share | ≥ 45% on Sat/Sun | *"Weekend main character. Weekdays are just the trailer."* (Sample: Sunday = 104 plays) |
| Biggest single day | ≥ 8 plays in a day | *"Capable of extreme focus, as long as it has a cliffhanger."* |
| Streak length | ≥ 10 days | *"Consistent. Your gym coach wishes."* |
| Genre: crime/thriller | Top genre | *"You trust no one. Especially the nice neighbour."* |
| Genre: romance/romcom | Top genre | *"A hopeless romantic with very high standards."* |
| Genre: sci-fi/fantasy | Top genre | *"Reality is optional for you."* |
| Genre: horror | Top genre | *"You find screaming relaxing."* |
| Genre: documentary | Top genre | *"You've become an expert in things you'll never need."* |
| Genre: comedy/animation | Top genre | *"You're here to feel good, and honestly, respect."* |
| Non-English share | ≥ 40% | *"Subtitles on, always. A true global citizen."* |
| Hidden gems | Low popularity | *"Indie at heart. You found it before it was cool."* |
| Rewatches | Many repeats | *"You find comfort in knowing how it ends."* |
| Busiest month | A single month ≥ 2× average | *"Something happened in July. We won't ask."* |
| Quiet months | Long gaps | *"You had a life for a bit. It passed."* |
| Late nights (full export only) | ≥ 40% after 11pm | *"Your best decisions are not made after midnight."* |

**Tone rules**
- Roast the **habits**, never the **person**. Playful, never mean.
- **Never infer sensitive things**: no guesses about mental health, relationships, sexuality, religion, politics, age or income, even jokingly. *"Something happened in July"* is fine; *"you were going through a breakup"* is not.
- Kids profiles get a gentle, kid-friendly rule bank.
- Every insight has a **"Not me 🙄"** dismiss button. Dismissed lines are replaced, and they never appear on share cards.

### 20.3 "Your Year in One Sentence"
The final line of the story, generated from the top signals:
> *"In 2026 you were a **loyal weekend binger** who **finally finished a 2006 classic**, **flew to Korea every other week** and **gave seven shows exactly one chance**."*

Build it from templates first (fast, private, free). An **optional AI-written version** can come later, sending only the computed stats (never the raw history) to a model through the proxy, with an explicit opt-in.

### 20.4 Taste Twins & compatibility (no backend needed)
- **Share code:** compress the person's stats (top shows, genres, persona, numbers; not the full history) into a short code or URL hash (e.g., with `lz-string`).
- A friend opens the link and uploads their own file. The app compares the two **in the browser**:
  - **Match %** (overlap in titles + genre similarity)
  - **Shows you both watched**
  - **"They'd love…"**: your top shows they haven't seen, and vice versa
  - A joint persona: *"The Binge Buddies"*, *"Opposites Attract"*, *"Same Brain, Different Sofa"*
- This becomes a **Duo share card**: two avatars, a big match %, and three shared shows.

### 20.5 "Your Taste Card"
A compact share card summing up 20.1–20.3: persona, 3 traits, top genre %, decade, languages count and the one-sentence summary. It's the "read me" card people post when they don't want to share their whole Top 10.

---

## 21. Technology & Architecture

### 21.1 Architecture overview
```
┌──────────────────────────── Browser (does almost everything) ────────────────────────────┐
│                                                                                           │
│  UI (React)  ←→  State store (Zustand)  ←→  Stats engine (pure TS functions)               │
│      │                     ↑                       ↑                                      │
│      │               IndexedDB cache        Web Worker: CSV/ZIP parse → normalize → stats │
│      │            (opt-in "remember me")                                                  │
│      ├─ Animation: Motion (Framer Motion) · GSAP · Rive · Lottie · Canvas                 │
│      ├─ Audio: Howler.js · Tone.js                                                        │
│      └─ Share: html-to-image → PNG → Web Share API / download                             │
│                                                                                           │
└───────────────────────────────┬───────────────────────────────────────────────────────────┘
                                │  titles only (optional)
                    ┌───────────▼────────────┐        ┌──────────────┐
                    │ Serverless proxy       │ ─────► │  TMDB API     │
                    │ (Cloudflare Workers)   │        └──────────────┘
                    │ + KV cache, rate limit │
                    └────────────────────────┘
Static hosting: Cloudflare Pages / Vercel / Netlify (HTML, JS, audio, Rive/Lottie files)
```
The **only** server code is the small enrichment proxy. No database, no accounts and no user data stored on a server.

### 21.2 Front-end stack

| Layer | Choice | Why |
|---|---|---|
| Language | **TypeScript** | The stats engine has lots of data shapes; types prevent silly bugs |
| Framework | **React** + **Vite** | Huge ecosystem, fast dev server, static build |
| Routing | **TanStack Router** or React Router | `/`, `/upload`, `/who`, `/story/:year`, `/browse/:year`, `/title/:id`, `/compare` |
| State | **Zustand** | Simple global store (parsed data, settings, enrichment) |
| Styling | **Tailwind CSS** + CSS variables | Design tokens (§7, §17.2) as variables; fast responsive work |
| UI primitives | **Radix UI** | Accessible dialogs, toggles, sliders, dropdowns (modals, settings, season picker) |
| Fonts | Bebas Neue / Anton + Inter (self-hosted via Fontsource) | No external font requests |
| Icons | **Lucide** | Clean, consistent icons |

### 21.3 Data & parsing

| Need | Choice |
|---|---|
| CSV parsing | **PapaParse** (`worker: true` or inside our own worker) |
| ZIP (full export) | **JSZip**, or **fflate** (smaller and faster) |
| Background work | **Web Worker** via **Comlink** (clean async calls into the worker) |
| Dates & time zones | **date-fns** + `date-fns-tz` (or the Temporal API where available) |
| Local storage | **idb-keyval** (IndexedDB) for opt-in saves and the enrichment cache |
| Share codes | **lz-string** to compress stats into URLs (Taste Twins) |
| Validation | **Zod** to validate CSV headers and enrichment responses |

**Stats engine design**
- Pure functions: `computeStats(plays, options) → Stats`. No UI code inside, so it's easy to test and runs inside the worker.
- One normalized model feeds everything:

```ts
type Play = {
  date: string;              // local ISO date
  startTime?: string;        // full export only (local time)
  durationSec?: number;      // full export only
  device?: string;           // full export only
  profile?: string;          // full export only
  raw: string;               // original title text
  kind: 'series' | 'film' | 'unknown';
  show?: string; season?: string; episode?: string;
  titleKey: string;          // normalized key for grouping
};

type Title = {
  key: string; name: string; kind: 'series' | 'film';
  plays: number; firstSeen: string; lastSeen: string;
  tmdb?: { id: number; poster?: string; genres: string[]; language: string;
           countries: string[]; year?: number; runtimeMin?: number;
           cast?: string[]; popularity?: number; rating?: number; confidence: number };
};

type Stats = { year: number; totals: {...}; topTitles: Title[]; byMonth: number[];
               byWeekday: number[]; byHour?: number[]; biggestDay: {...}; streak: {...};
               cancelled: Title[]; rewatches: [...]; genres?: [...]; persona: Persona;
               insights: Insight[]; episodes: EpisodeId[] /* which slides to show */ };
```

- The engine also decides **which story episodes to show** (based on the data available and what's interesting).

### 21.4 Visuals, motion & audio

| Need | Choice |
|---|---|
| UI animation, gestures, shared-element transitions | **Motion** (formerly Framer Motion) |
| Long choreographed timelines synced with sound | **GSAP** (now completely free, including plugins like SplitText and MorphSVG) |
| Interactive persona card, stateful animations | **Rive** |
| Illustrated one-offs | **Lottie** (`@lottiefiles/dotlottie-web`) |
| Charts (radial clock, bars, stream graph) | Hand-built **SVG** with **d3-shape** / **d3-scale** helpers (or **visx**) |
| World map | **d3-geo** + a small TopoJSON world file |
| Particles / ribbons / helix | **Canvas 2D** (or `tsParticles` for bursts) |
| Page transitions | **View Transitions API** (with crossfade fallback) |
| Audio | **Howler.js** (files, sprites) + **Tone.js** (synthesized sounds) |
| Share images | **html-to-image** or **modern-screenshot**, rendered from hidden fixed-size card components |

### 21.5 Enrichment proxy (the only backend)
- **Cloudflare Workers** (generous free tier, runs close to users, including in Africa), or Vercel/Netlify Functions.
- Endpoint: `POST /api/enrich` with `{ titles: [{ name, kind, watchedYear }] }` (max ~50 per request).
- Inside: check **Workers KV** cache → if missing, call TMDB search + details (using `append_to_response=credits` to save calls) → store in cache → return trimmed fields.
- **Rate limiting** per IP (so nobody can use your key as a free TMDB mirror) and a request queue that respects TMDB's limits.
- Posters load directly from TMDB's image CDN (no proxy needed for images).
- No logging of titles beyond what's needed for the cache.

### 21.6 Quality, testing & ops

| Need | Choice |
|---|---|
| Unit tests (parser, stats, insights) | **Vitest**, with fixture CSVs (the sample file, a full export, broken files, D/M dates, empty titles) |
| Component tests | **Testing Library** |
| End-to-end + visual checks | **Playwright** (upload → story → share on phone, tablet and desktop sizes) |
| Accessibility checks | **axe-core** in Playwright tests |
| Linting/formatting | ESLint + Prettier (or **Biome**) |
| Errors in production | **Sentry** (with all data scrubbing on; never send CSV contents) |
| Analytics | **Plausible** or **Umami** (privacy-friendly, cookie-free, events only) |
| CI/CD | **GitHub Actions** → test → build → deploy to Cloudflare Pages/Vercel; preview URL per pull request |
| Performance budget | Lighthouse CI: first load JS < 200 KB gzipped; animations, audio and Rive files lazy-loaded |

### 21.7 App platform features
- **PWA** via `vite-plugin-pwa`: installable on phones/desktops, works offline after first load (parsing is local anyway).
- **Share target** (Android PWA): users can "Share" the CSV file straight into the installed app.
- **i18n** with `i18next` from day one (English first; French, Spanish, Portuguese, Korean later), since jokes and date formats need translating.
- **Feature flags** (simple JSON config) to turn experimental slides on/off without redeploying.

### 21.8 Suggested folder structure
```
binged/
├─ apps/web/                 # Vite + React app
│  ├─ src/
│  │  ├─ routes/             # landing, upload, who, story, browse, compare
│  │  ├─ story/episodes/     # one component per episode (E1…E15)
│  │  ├─ browse/             # rows, cards, detail modal
│  │  ├─ share/              # share card templates
│  │  ├─ motion/             # tokens, GSAP timelines, Rive/Lottie wrappers
│  │  ├─ audio/              # Howler sprite map, Tone.js synths
│  │  ├─ store/              # Zustand stores
│  │  └─ workers/            # parse.worker.ts (Comlink)
│  └─ public/                # audio sprite, .riv, .lottie, fonts
├─ packages/engine/          # parser, stats, personas, insights (pure TS + tests)
│  └─ fixtures/              # sample CSVs incl. NetflixViewingHistory.csv
├─ workers/enrich/           # Cloudflare Worker (TMDB proxy)
└─ SOUND_CREDITS.md
```
Keeping the **engine as its own package** means it can be tested on its own and reused later (e.g., a mobile app or a CLI).

### 21.9 Updated build phases
- **v1:** engine (parser + stats for quick export), story E1–E10 + persona, summary share card, sound + core animations, phone + desktop.
- **v2:** Browse Mode, full-export support (hours, times, devices, profiles), end credits, all share formats, insight engine + Character Profile.
- **v3:** TMDB enrichment, Genre DNA, world map, co-star, Taste Twins, year picker, PWA, TV mode, i18n.

---

## 22. Posters & Artwork (making it look really, really nice)

Good artwork is what makes Binged look like a real streaming app. The plan uses **four kinds of images** from TMDB, picked carefully, loaded fast, and used to color the UI.

### 22.1 The four image types

| Image | What it is | Where it's used |
|---|---|---|
| **Poster** (2:3, portrait) | The key art | Rows, Top 10, Cancelled stamps, share cards, poster mosaic |
| **Backdrop** (16:9, landscape, usually no text) | A still or wide key art | Billboard hero, "The One" slide, detail modal hero, desktop story backgrounds |
| **Logo** (transparent title treatment, PNG/SVG) | The show's stylized title | **On top of backdrops instead of plain text**, exactly how streaming billboards look. This one detail makes the biggest difference. |
| **Episode still** (16:9) | A frame from a specific episode | Detail modal episode list ("you watched this on Jul 24"), Biggest Binge slide (a strip of the 9 episode stills) |

### 22.2 How to fetch them
1. **Match** the title (§19.1) to get a TMDB id and type (tv/movie).
2. **One details call with images appended**, through the proxy:
   ```
   GET /3/tv/{id}?append_to_response=images,credits
       &include_image_language=en,null
   ```
   - `include_image_language=en,null` returns English artwork **plus textless** images (`null` = no language). Textless backdrops are what you want behind your own UI text.
   - For a non-English show (e.g. a K-drama), also include its original language (`en,ko,null`) so you can pick its original logo if there's no English one.
3. **Episode stills** (only when the detail modal opens, never upfront):
   ```
   GET /3/tv/{id}/season/{n}
   ```
   Each episode in the response includes a `still_path`.
4. **Build image URLs** from TMDB's image CDN:
   ```
   https://image.tmdb.org/t/p/{size}{file_path}
   e.g. https://image.tmdb.org/t/p/w500/abc123.jpg
   ```
   Get the base URL and the list of valid sizes from TMDB's `/configuration` endpoint once (cache it) instead of hard-coding them.

### 22.3 Picking the best artwork (not just the first one)
The `/images` response returns many options per title. The proxy picks the best with simple scoring:

| Type | Pick rule |
|---|---|
| Poster | Prefer the user's language (or `en`) → highest `vote_average` → most votes → correct 2:3 ratio |
| Backdrop | **Textless (`null` language) first** → highest votes → width ≥ 1280 |
| Logo | User language/`en` first → then original language → prefer **SVG or wide PNG** (aspect ratio > 2) → check it's light-colored enough to read on dark (see 22.5) |
| Still | The specific episode's `still_path`; if missing, fall back to the show backdrop |

Return only the chosen paths (plus one or two alternates for the "Change artwork" option) to keep responses small.

### 22.4 Right size for each spot (fast + sharp)

| Spot | Phone | Tablet | Desktop / TV |
|---|---|---|---|
| Row poster | w185 | w342 | w342 (w500 on hover card) |
| Top 10 poster | w342 | w342 | w500 |
| Billboard / hero backdrop | w780 | w1280 | w1280 (`original` on 4K TVs) |
| Logo over hero | w300 | w500 | w500 (or SVG) |
| Episode still | w300 | w300 | w300 |
| Share card images | w500 posters / w1280 backdrops (cards are 1080px wide) | | |

Use `srcset` + `sizes` so the browser picks automatically:
```html
<img
  src="https://image.tmdb.org/t/p/w342/PATH.jpg"
  srcset="https://image.tmdb.org/t/p/w185/PATH.jpg 185w,
          https://image.tmdb.org/t/p/w342/PATH.jpg 342w,
          https://image.tmdb.org/t/p/w500/PATH.jpg 500w"
  sizes="(max-width: 600px) 40vw, (max-width: 1024px) 22vw, 16vw"
  loading="lazy" decoding="async" alt="Heroes poster">
```

### 22.5 Make the UI take its colors from the art
This is the trick that makes it look premium, like Spotify's color-matched backgrounds:
- Extract the **dominant and accent colors** from each poster/backdrop in the browser (**fast-average-color** or **node-vibrant**), using the small w92 version for speed.
- Use them for:
  - The background gradient behind "The One" and the detail modal (poster colors bleed into the dark background).
  - The glow around a hovered/focused card.
  - Each Top 10 number's outline tint.
  - Share card backgrounds, so every card looks custom.
- **Logo legibility check:** if a logo's average color is too dark against the backdrop, add a soft drop shadow, or fall back to the text title in the display font.

### 22.6 Loading it beautifully
- **Placeholder first:** generate a tiny **ThumbHash/BlurHash** from the w92 image (or use the extracted color), show it blurred instantly, then fade in the real image (§17.3 D).
- **Priority order:** Billboard backdrop + logo → Top 10 posters → the next story slide's images → everything else when the browser is idle.
- **Preload** the next slide's artwork while the current slide plays (`<link rel="preload" as="image">` or `new Image()`).
- **Cache** image responses with the service worker (PWA) so revisits are instant and work offline.
- **Fade + Ken Burns** for backdrops; posters "develop" left to right in rows.

### 22.7 Gorgeous fallbacks (when there's no image)
Some titles won't match or won't have art. Never show a broken image or a gray box.
- **Generated poster:** gradient from a color derived from the title (a hash, so it's always the same color for the same show) + film-grain texture + the title in the display font + a small "B" monogram. It should look like a deliberate minimalist poster.
- **Generated backdrop:** the generated poster colors as a blurred wide gradient with subtle animated noise.
- **No logo:** the title in the big condensed display font with tight letter-spacing and a soft glow, which still looks like a title treatment.
- **Secondary source for TV posters:** **TVmaze** (no key needed; data licensed CC BY-SA, so credit it) can fill gaps for series TMDB couldn't match.

### 22.8 Showcase moments for the artwork
- **Poster wall intro:** before the Billboard, a full-screen grid of *every poster from the year* drifts slowly, then zooms into the #1 show. Instantly impressive.
- **"Your year in one frame":** a downloadable mosaic of every poster you watched, arranged by month (also a great desktop/phone wallpaper, §12).
- **Biggest Binge filmstrip:** the 9 episode stills from Jul 24 in a scrolling filmstrip with timestamps.
- **Detail modal:** backdrop + logo hero with color bleed, then the episode list with stills and your watch dates.
- **Share cards:** real posters + extracted colors, so every card looks custom-designed.

### 22.9 Share-card export gotcha (CORS)
Turning a card into a PNG (html-to-image / canvas) needs the images to allow cross-origin use. If images from the CDN show up blank in the exported PNG:
- Load share-card images with `crossOrigin="anonymous"`, **or**
- Fetch them through the proxy (`/api/img?path=…&size=w500`), which returns them with the right CORS headers and caches them.
Test this early. It's the most common reason share cards come out with empty boxes.

### 22.10 Rules for artwork
- Posters, backdrops and logos belong to the studios and are served under TMDB's terms. Show **TMDB attribution** (logo + notice), don't strip watermarks, and don't let users download raw artwork files on their own (mosaics and share cards are fine since they're new compositions).
- Fan project = non-commercial use. If Binged ever earns money (ads, paid features), get TMDB's commercial licence first.
- Don't use any artwork with Netflix's own logo as your app's branding.

---

## 23. Modern Clean Design (Art Direction)

**Inspiration:** a cinematic film-microsite style. Pure black pages, one strong red, huge condensed uppercase titles, red serif body text with a drop cap, tiny corner navigation, hairline rules and full-bleed photography with thin black gutters. It feels like a **film studio's editorial site**: confident, minimal, expensive.

**The Binged blend:** Netflix's *structure* (billboard, rows, player, episodes) + this *editorial look* + Spotify's *energy* inside the story. Less app chrome, more cinema poster.

> Use the inspiration for its principles only. Don't copy that site's layout one-to-one, its film photography or any of its branding.

### 23.1 Design principles
1. **Two colors per screen, max.** Black + red (or black + white). Color comes from the artwork, not the UI.
2. **Type is the hero.** Giant condensed headlines do the work that boxes, cards and icons usually do.
3. **Hairlines, not boxes.** 1px red rules separate things. No shadows, no rounded corners, no gradients (except dark scrims over images for legibility).
4. **Images go full-bleed** with thin, even black gutters (12–16px). Square corners always.
5. **Generous emptiness.** Big black areas are intentional. They make the moments feel cinematic.
6. **Small things stay tiny.** Navigation and labels are small uppercase text in the corners, so they never compete with content.
7. **No emojis in the UI.** Use thin line icons (Lucide at 1.5px stroke) or words. Emojis stay in share captions only.

### 23.2 Color system

| Token | Value | Use |
|---|---|---|
| `--black` | `#000000` | All backgrounds (pure black, not gray) |
| `--red` | `#D10A11` | Headlines, body text in "Red" mode, rules, active states |
| `--white` | `#F5F2EB` | Warm off-white text in "White" mode, inactive labels |
| `--muted` | `rgba(245,242,235,0.45)` | Inactive nav items, captions |
| `--rule` | `rgba(209,10,17,0.6)` | 1px hairlines |
| `--scrim` | `linear-gradient(to top, rgba(0,0,0,.85), transparent 60%)` | Only behind text that sits on images |

**RED / WHITE theme switch** (top-right, like the inspiration): two tiny labels; the active one is underlined. It swaps the **text color of the whole site** between red and off-white. Same layout, two moods. Store the choice in `localStorage`, and let share cards follow it.

Spotify-style color worlds (§7.2) now appear only **inside story slides**, as full-bleed color fields behind the type. The shell stays black and red.

### 23.3 Typography

| Role | Style | Free fonts that fit |
|---|---|---|
| **Display** (titles, numbers, menu items) | Heavy condensed sans, ALL CAPS, line-height 0.85–0.9, tight tracking | **Anton**, **League Gothic**, **Big Shoulders Display (Black)**, **Oswald (Bold)** |
| **Wordmark spread** | Same display font, **wide letter-spacing** that justifies across the full width: `B   I   N   G   E   D` | Same |
| **Body / editorial** | Classic serif, ~18–20px, comfortable line height (1.5), red or off-white | **Newsreader**, **Source Serif 4**, **Libre Caslon Text**, **PT Serif** |
| **Drop cap** | Display font, 3–4 lines tall, opening editorial paragraphs | Display font |
| **Micro labels** (nav, "CHAPTER ONE", captions) | Display or condensed sans, 11–13px, uppercase, slight tracking | Same display font at small size |

**Type scale** (fluid with `clamp()`):
- Mega (wordmark/hero): `clamp(64px, 16vw, 280px)`
- XL (slide headlines): `clamp(48px, 9vw, 160px)`
- L (menu items, section titles): `clamp(36px, 5vw, 72px)`
- Body: `clamp(16px, 1.2vw, 20px)`
- Micro: `12px`

For the full-width wordmark, use a **fit-to-width** technique (measure the text and scale it, or SVG `textLength`) so it always spans edge to edge exactly, on every screen size.

### 23.4 Layout grid
- **12-column grid**, outer margin 16px (phone) / 24px (tablet) / 32px (desktop), gutters 12–16px.
- **Corner navigation bar** (fixed, no background, `mix-blend-mode` if it sits over images):
  ```
  BINGED      YOUR 2026                                   RED  WHITE      [MENU]
  ```
  - Left: wordmark + current context (year/profile).
  - Right: theme switch + **MENU** in a 1px red outlined box (the only boxed element on the page).
- **Editorial text blocks** max ~68 characters per line; two columns on desktop, one on mobile.

### 23.5 Key screens in this style

**A. Landing (the "chapters" layout)**
```
BINGED   GET STARTED                                       RED  WHITE   [MENU]
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│ poster/  │ │ poster/  │ │ poster/  │ │ poster/  │   ← 4 tall full-height image
│ backdrop │ │ backdrop │ │ backdrop │ │ backdrop │     panels (thin black gutters)
└──────────┘ └──────────┘ └──────────┘ └──────────┘
CHAPTER ONE  CHAPTER TWO   CHAPTER THREE        VIEW
UPLOAD       PRESS PLAY    MEET YOURSELF     SAMPLE
B       I       N       G       E       D          ← giant letter-spaced wordmark, full width
```
- The panels use generic, licence-free cinematic imagery (or blurred popular posters from TMDB, credited) until the user uploads; after upload, **their own top 4 shows** fill the panels.
- Hovering a panel: the image slowly zooms (1 → 1.04), the others dim to 50%, and its chapter label slides up slightly.

**B. Full-screen menu (split screen)**
```
┌───────────────────────────┬──────────────────────────────────┐
│                           │                      RED WHITE CLOSE │
│   [#1 show backdrop,       │                                  │
│    full height]            │ ──────────────────────────────── │
│                           │ YOUR STORY                        │
│    H  E  R  O  E  S        │ ──────────────────────────────── │
│    YOUR #1 OF 2026         │ YOUR TOP 10                       │
│                           │ ──────────────────────────────── │
│                           │ BROWSE YOUR YEAR                  │
│                           │ ──────────────────────────────── │
│                           │ YOUR PERSONA                      │
│                           │ ──────────────────────────────── │
│                           │ SHARE                             │
│                           │                                  │
│                           │ A BINGED RECAP · DATA FROM TMDB    │
└───────────────────────────┴──────────────────────────────────┘
```
- Menu items are huge red condensed caps separated by full-width 1px red rules.
- Hover: the item's letters **spread apart** slightly (letter-spacing animates), and the left image crossfades to the matching artwork (e.g., hovering "YOUR PERSONA" shows the persona art).
- Mobile: the image becomes a short band at the top, with the menu below.

**C. Editorial slides (Character Profile, Year in One Sentence, insights)**
```
                 T H E   B I N G E R
                 TOLU'S 2026              ← XL red condensed, centered

  A  s a weekend main character, you      finished a 2006 classic most people
  ▀  spent your Sundays with Heroes,      only "meant to" watch, and flew to
  sixty-seven episodes of it, and...      Korea every other week…
                                          ← two columns of red serif text, drop cap
──────────────────────────────────────────────────────────────────────
[full-bleed backdrop of the #1 show, thin black margins]
```
- This turns the "What your viewing says about you" section (§20) into a beautifully typeset magazine page that scrolls into a full-bleed image.

**D. Story slides**
- Same player chrome, restyled: progress segments are **1px hairlines**, the episode label is a micro label (`CHAPTER TWO · E5`), and controls are text (`PAUSE`, `MUTE`, `CLOSE`) instead of icon buttons on desktop.
- Numbers are **mega-sized** condensed figures. A stat like `412` can fill most of the screen with a micro label beneath it: `HOURS WATCHED`.
- Images are full-bleed or in tall panels; text never sits in boxes.
- Acts become **chapters**: *Chapter One: The Setup*, *Chapter Two: The Binge*, *Chapter Three: The Reveal*, *Credits*. Each chapter opens with a title card: black, micro label, giant red title.

**E. Browse Mode**
- Still Netflix-structured (rows), but cleaner: **square posters**, no rounded corners, no shadows, row titles in L condensed caps with a hairline rule underneath, poster info in micro labels below each image (not overlaid).
- Hover card: the poster grows, and a **red 1px outline** draws around it instead of a shadow.
- The Top 10 numbers become **outlined red condensed numerals** (stroke only) behind the posters.

**F. Share cards**
- Black background, poster panels with thin gutters, giant condensed title, micro-label stats and a hairline-ruled list. They read like a **film poster or a festival programme**, which looks premium on Instagram next to everyone else's colorful cards.
- Same RED / WHITE theme as the site.

### 23.6 Image treatment
- **Square corners, thin black gutters**, mostly tall vertical crops (4:5, 2:3) or full-width bands.
- A subtle **warm cinematic grade** across all artwork (slight contrast boost, lifted blacks, warm highlights) using a CSS `filter` or SVG filter, so posters from different shows feel like one set.
- Optional **film grain** overlay at 4–6% opacity (an animated noise texture) across the whole site.
- Text over images only with the bottom scrim, and only in micro or display type.

### 23.7 Motion in this style (refines §17)
- **Slower, quieter, more confident.** Long eases (`--ease-cinematic`), fewer bounces; comedy moments keep their playful motion, but the shell is calm.
- **Text reveals from masks:** headlines and menu items slide up from behind a clipping line, staggered.
- **Letter-spacing animations:** the wordmark starts tight and **spreads out to full width** on load. Menu items spread slightly on hover.
- **Vertical wipes:** image panels reveal top-to-bottom like curtains, 80ms apart.
- **Hairlines draw** left to right when a section enters.
- **Menu open:** the right half slides in from the right while the left image fades up. Closing reverses it.
- **Theme switch:** a quick 300ms color crossfade across all text.

### 23.8 Responsive behavior in this style

| Element | Phone | Tablet | Desktop |
|---|---|---|---|
| Corner nav | Wordmark left, MENU right (theme switch moves into the menu) | Full corner nav | Full corner nav |
| Landing chapters | 4 panels become a **horizontal swipe** of tall cards (85% width), wordmark at the bottom still fits the full width | 2×2 or 4 narrow panels | 4 panels in a row |
| Menu | Image band on top, menu list below | Split 40/60 | Split 50/50 |
| Editorial text | One column, drop cap kept | Two columns in landscape | Two columns |
| Mega numbers | Fill the width (fit-to-width) | Same | Same, with micro labels beside them |
| Rows | Square posters, swipe | Same | Hover + red outline |

### 23.9 Do's and don'ts
**Do**
- Leave lots of black space.
- Let one huge word carry a screen.
- Use hairlines to create order.
- Let the artwork bring the extra color.

**Don't**
- Use rounded corners, drop shadows, glassmorphism or gradient buttons.
- Put more than one red element competing for attention near the top of a screen.
- Mix more than two typefaces (display + serif).
- Center everything. Mix centered titles with left-aligned editorial text, as the inspiration does.
- Use emojis or chunky filled icons in the interface.
