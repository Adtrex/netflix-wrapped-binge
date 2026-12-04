# Sound credits

All audio in Binge Tape is real recorded sound, stored in `public/sounds/` and listed in `public/sounds/manifest.json`. A small Web Audio synth in `src/audio/sound.ts` is only a fallback, used if a file is missing or fails to load.

## Music

| File | Track | Artist | Licence | Used for |
| --- | --- | --- | --- | --- |
| `music-setup.mp3` | ["Drill Strings" (Cinematic Trap Drill)](https://www.youtube.com/watch?v=Q8vfpVPTD40) (first 96 seconds) | Infraction | Infraction "No Copyright Music" (credit required; confirm the licence covers use in a web app) | Chapter one |
| `music-binge.mp3` | "Funkee Monkeee" | [Mixkit](https://mixkit.co/free-stock-music/) | Mixkit Stock Music Free License | Chapter two |
| `music-reveal.mp3` | "Phoenix" (section from 3:15) | [Scott Buckley](https://www.scottbuckley.com.au) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (attribution required) | Chapter three (reveals) |
| `music-credits.mp3` | ["Slow Pop"](https://mixkit.co/free-stock-music/instrument/acoustic-guitar/) (Mixkit #351) | Arulo, via [Mixkit](https://mixkit.co/free-stock-music/) | Mixkit Stock Music Free License (attribution not required, credited anyway) | End credits, post-credits scene and finale |

Each track is trimmed to about 96 seconds with fades and loudness-normalised. The Infraction and Scott Buckley credits (both required) and the Arulo credit are also shown in the site footer. Keep them there.

## Genre scores

Chapter One always plays "Drill Strings". Chapters Two and Three are scored with the viewer's top two genres (Chapter Two = #1 genre, Chapter Three = #2), worked out in `src/audio/genreMusic.ts`. If there is no genre data (posters & genres switched off, or no TMDB key), or a viewer has fewer than two genres, those chapters use the default tracks above. All genre tracks are from [Mixkit](https://mixkit.co/free-stock-music/) under the Mixkit Stock Music Free License (no attribution required), trimmed to 96 seconds and loudness-normalised.

| File | Genres | Mixkit track |
| --- | --- | --- |
| `genre-thriller.mp3` | Crime, Thriller, Mystery | "Greed" (#404) |
| `genre-horror.mp3` | Horror | "Dark Shadows" (#64) |
| `genre-comedy.mp3` | Comedy, Animation, Family, Kids | "Kidding Around" (#9) |
| `genre-drama.mp3` | Drama, Romance, Soap, History, Music | "One More Dance" (#288), from 0:10 |
| `genre-scifi.mp3` | Sci-Fi & Fantasy, Science Fiction, Fantasy | "Sci-Fi Score" (#464) |
| `genre-action.mp3` | Action & Adventure, Action, Adventure, War, Western | "Epical Drums 01" (#676) |
| `genre-docs.mp3` | Documentary, News | "Discover" (#587, from 0:14) |
| `genre-reality.mp3` | Reality, Talk | "Uplifting" (#670) |

## Genre intros

The intro now plays a short synthesised sound (a tape click and one low bloom, `logo` in `src/audio/sound.ts`), so `sting.mp3` is no longer used there. These genre stings are kept in `public/sounds/` but are not used at the moment. Each is a Mixkit sound effect (free licence, no attribution), trimmed so its peak lands on the intro's flash at 1.4 seconds, the same moment as the orchestra hit.

| File | Mixkit sound |
| --- | --- |
| `sting-thriller.mp3` | "Cinematic transition swoosh heartbeat trailer" (#488) |
| `sting-horror.mp3` | "Cinematic horror trailer long sweep" (#561) |
| `sting-comedy.mp3` | "Cartoon string suspense" (#675) |
| `sting-drama.mp3` | "Rising harp music" (#691) |
| `sting-scifi.mp3` | "Futuristic space intro" (#2523) |
| `sting-action.mp3` | "Epic movie trailer whoosh impact" (#2918) |
| `sting-docs.mp3` | "Uplifting flute" (#2314) |
| `sting-reality.mp3` | "Pulsating bass transition" (#2295) |

## Sound effects

All effects are from [Mixkit](https://mixkit.co/free-sound-effects/) under the Mixkit Sound Effects Free License, which is free for commercial and personal projects with no attribution required. Mixkit's licence does not allow redistributing the files as a standalone sound library. Each file was trimmed and peak-normalised.

| File | Mixkit sound |
| --- | --- |
| `sting.mp3` | Fallback intro: "Explainer video foley projector" (#3012) mixed with "Epic orchestra transition" (#2290) |
| `impact.mp3` | "Drum deep impact" (#563) |
| `whoosh.mp3`, `whoosh2.mp3` | "Cinematic whoosh fast transition" (#1492), "Fast whoosh transition" (#1490) |
| `click.mp3` | "Select click" (#1109) |
| `tick.mp3` | "Typewriter soft click" (#1125) |
| `drop.mp3` | "Short bass hit" (#2299) |
| `confirm.mp3` | "Confirmation tone" (#2867) |
| `ding.mp3` | "Bell notification" (#933) |
| `pop.mp3` | "Message pop alert" (#2354) |
| `tom.mp3` | "Hand tribal drum" (#562) |
| `sparkle.mp3` | "Fairy magic sparkle" (#871) |
| `rimshot.mp3` | "Drum joke accent" (#579) |
| `stamp.mp3` | "Stapling paper" (#2995) |
| `blip.mp3` | "Digital quick tone" (#2866) |
| `arp.mp3` | "Light button" (#2580) |
| `buzz.mp3` | "Click error" (#1110) |
| `shutter.mp3` | "Camera shutter click" (#1133) |
| `riser.mp3` | "Cinematic trailer riser" (#790) |
| `mystery.mp3` | "Cinematic mystery trailer drum hit" (#546) |
| `crickets.mp3` | "Cricket chirp" (#1927) |
| `tapestop.mp3` | "Tape rewind cinematic transition" (#1088) |

The intro sting is deliberately not the Netflix "ta-dum", which is a registered sound trademark.

## Swapping a sound

Drop a file in `public/sounds/`, point its name to the file in `manifest.json`, and adjust its volume under `"gain"`. A list of files (`["a.mp3", "b.mp3"]`) picks one at random each time. Record each new file's source and licence in this document.
