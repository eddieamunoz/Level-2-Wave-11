# SpotiStats Change Log

Every change made to the project, with what changed, why, and how to explain it.

---

## 2026-12-01: Landing page redesign, light/dark mode, feedback pop-up

### Files touched
| File | Status |
|---|---|
| `index.html` | Rewritten |
| `style.css` | Rewritten (all old dashboard rules kept) |
| `app.js` | Edited (login buttons, theme toggle, feedback pop-up) |
| `dashboard.html` | Edited (theme script, toggle, `.container` wrapper) |
| `callback.html` | Edited (theme script, `.container` wrapper) |
| `theme.js` | **New** |
| `assets/logo-placeholder.svg` | **New** |

---

### 1. New nav bar (`index.html`, `style.css`)
**What:** A bar across the top of the page. Left side: logo and Feedback button. Right side: light/dark toggle and Login button. It sticks to the top when you scroll and has a "frosted glass" blur.

**How it works:** `.site-header` uses `display: flex` with `justify-content: space-between`. That pushes the `.header-left` group to the left edge and the `.header-right` group to the right edge. `position: sticky; top: 0` keeps it pinned to the top.

**How to explain it:** "The header is a flex container with two groups, and space-between pushes them to opposite sides."

---

### 2. Hero section (`index.html`, `style.css`)
**What:** The big first screen of the landing page, with the dashboard screenshot on the left and the headline "See your Spotify stats and story" on the right. Under the headline are a tagline, three feature "pills" and a large login button.

**What a hero section is:** the large banner area at the top of a homepage, the first thing a visitor sees before scrolling. Its job is to say what the site is and get the visitor to take the main action (here, logging in). That main action is called the call to action, or CTA.

**How it works:**
- `.hero` uses CSS Grid with `grid-template-columns: 1.2fr 1fr`, which makes two columns with the screenshot slightly wider than the text.
- The headline size uses `clamp(min, preferred, max)` so it scales with the screen width.
- **Screenshot cropping:** the screenshot includes Chrome's address bar. Instead of editing the image, the CSS puts it in a frame (`overflow: hidden`) and zooms it 12% anchored to the bottom (`transform: scale(1.12); transform-origin: 50% 100%`). That pushes the address bar out of the frame. A cleaner screenshot without the browser bar would let you remove this trick.

**How to explain it:** "The hero is a two-column grid. On small screens it becomes one column, and `order: -1` moves the text above the image."

---

### 3. Yellow gradient background (`style.css`)
**What:** A soft gold glow from the top-right corner and a faint green glow from the bottom-left, on top of the existing black (`#121212`).

**How it works:** `background` accepts several layers separated by commas, and the first one listed is drawn on top. Each glow is a `radial-gradient(...)` that fades to `transparent`, and the last layer is the solid color. The glow colors are variables (`--glow-yellow`, `--glow-green`), so light mode can make them stronger.

**Why not a full yellow background:** bright yellow next to Spotify green makes text hard to read. A glow adds warmth without hurting readability.

---

### 4. Light / dark mode with a sliding toggle (`theme.js`, `app.js`, `style.css`)
**What:** A switch in the nav bar (and on the dashboard). The green knob slides right for dark mode and left for light mode. The choice is saved and stays the same across pages and visits.

**How it works, in 3 parts:**
1. **CSS variables.** Every color in `style.css` comes from variables like `--bg` and `--text`. The block `:root[data-theme="light"] { ... }` overrides those variables when `<html data-theme="light">` is set. Changing that one attribute recolors the whole site.
2. **`theme.js` (new file)** is loaded in the `<head>`, before the page is drawn. It checks `localStorage.getItem("theme")`. If nothing is saved, it uses the computer's setting through `window.matchMedia("(prefers-color-scheme: light)")`. Running it early prevents a "flash" of the wrong colors.
3. **`setUpThemeToggle()` / `setTheme()` in `app.js`** handle clicks: they flip the `data-theme` attribute, save the choice to localStorage, and update `aria-checked` on the button.

**The slide animation:** the knob is `position: absolute` inside the button. When the button has `aria-checked="true"`, the CSS applies `transform: translateX(28px)`, and `transition: transform 0.25s` animates the movement.

**Why `role="switch"` and `aria-checked`:** they tell screen readers "this is an on/off switch, and it's currently on." The CSS also uses the same attribute to position the knob, so the visual state and the accessible state can't get out of sync.

**Light mode detail:** bright Spotify green is hard to read as *text* on white, so there's a second variable, `--accent-text`, which is a darker green (`#0f7a35`) in light mode. Buttons still use the bright `--accent`.

---

### 5. Feedback pop-up (`index.html`, `app.js`, `style.css`)
**What:** Clicking "Feedback" opens a pop-up with the same contact form as the dashboard. You can close it with the ×, the Escape key, or by clicking outside it.

**How it works:**
- Uses the built-in HTML `<dialog>` element. `dialog.showModal()` opens it on top of the page and dims everything behind it. That dim layer is styled with `::backdrop`. `dialog.close()` hides it. Escape-to-close comes free with `<dialog>`.
- **Reuses your existing functions.** The form inside the pop-up uses the same IDs as the dashboard form (`contact-form`, `contact-name`, ...). Because of that, `setUpContactForm()`, `contactSubmit()`, `validateMessage()` and `saveMessages()` work on both pages without any changes. Messages from both pages go into the same `contact-messages` array in localStorage.
- **Click outside to close:** when you click the dimmed backdrop, `event.target` is the `<dialog>` itself. When you click inside the box, it's some element inside. The content is wrapped in `.dialog-body`, which holds the padding, so clicks inside the box never count as clicks on the dialog.
- `initializeLanding()` only runs this setup when `#feedback-dialog` exists, the same pattern `intializeDashboard()` uses with `#profile`.

---

### 6. Login button: `id` → `class` (`index.html`, `app.js`, `style.css`)
**What:** The landing page now has **two** login buttons (nav bar and hero), but an `id` must be unique on a page. The buttons now use `class="login-btn"`, and `app.js` uses `querySelectorAll(".login-btn").forEach(...)` to attach `handleLogin` to each one.

---

### 7. Layout fix: `.container` (`style.css`, `dashboard.html`, `callback.html`)
**What:** `max-width: 800px` moved from `body` to a new `.container` class. The dashboard and callback content is now wrapped in `<div class="container">`.

**Why:** with the width limit on `body`, the landing page nav bar couldn't stretch across the full screen. The dashboard looks the same as before.

---

### 8. Logo placeholder (`assets/logo-placeholder.svg`)
A simple SVG: a green circle with three equalizer bars, one of them yellow to match the gradient. **To swap in your Canva logo:** export it from Canva as PNG or SVG, put it in `Final_Project/assets/`, and change the `src` in `index.html` (search for `logo-placeholder`).

---

### 9. Smaller cleanups (`style.css`)
- Hardcoded colors `#2a2a2a` (card hover) and `#444` (input border) became variables (`--card-hover`, `--input-border`) so they change in light mode.
- Added `margin-top` on form buttons so "Send" isn't stuck to the textarea.
- Phone layout: the nav bar's login button hides under 600px (the hero has a big one), and the hero stacks into one column under 860px.

### Not changed yet
- The range-toggle bug in `setUpRangeToggle()` (from before this redesign) is still there.
- `.range-btn` has no CSS yet, so the 4 Weeks / 6 Months / All Time buttons use the browser's default style.

---

## 2026-12-01 (part 2): Dashboard redesign, Vibe feature, log out, expired logins, loading placeholders

### Files touched
| File | Status |
|---|---|
| `dashboard.html` | Rewritten |
| `app.js` | Dashboard section rewritten (login, callback, contact form and theme code unchanged) |
| `style.css` | Dashboard section replaced, chart colors added, phone/tablet rules updated |
| `index.html` | Added the "session expired" message |

### New dashboard layout
From top to bottom, everything on one page:
1. **Nav bar**: same as the landing page (logo, Feedback, theme toggle) plus **Log out**.
2. **Profile bar**: avatar, "Hey there, name!", email, and **one time-range switch** (4 Weeks / 6 Months / All Time) that updates the whole page.
3. **Vibe card**: the biggest thing on the page. Genre donut chart on the left, your vibe on the right.
4. **Top Tracks** row and **Top Artists** row, scrolling left to right.

**How it works:** `.dashboard` is a CSS Grid with `gap: 32px`, so every section is evenly spaced. The Vibe card is its own 2-column grid (`grid-template-columns: 1fr 1fr`) that becomes 1 column on tablets and phones.

**Removed:**
- The Profile / Tracks / Artists / Contact **tabs**, along with `showSection()`, `setUpNav()` and the `.nav-btn` styles. Everything is on one page now.
- **Contact** moved into the same Feedback pop-up as the landing page. It's the same `<dialog>` and the same form functions.
- **User ID and profile image URL** were removed from the profile; they weren't useful to a visitor.

---

### The Vibe feature (`app.js`, Vibe section)
**What:** reads the genres of your top 50 artists, draws the top 5 genres as a donut chart, and gives you a "vibe" name and description.

**How it works, step by step:**
1. `loadArtists()` now asks Spotify for **50** artists instead of 10, which gives the genre count more data. The first 10 (`artists.slice(0, 10)`) still fill the Top Artists row.
2. **`countGenres(artists)`** loops over every artist's `genres` array and counts them into an object: `{ "indie pop": 7, "emo": 3, ... }`.
3. **`findVibeForGenre(genre)`** checks the genre against the `VIBES` list. Each vibe has `keywords`; `.find()` returns the **first** vibe where `.some()` keyword appears inside the genre name.
   - **Order matters.** `"pop"` is in so many genre names ("pop punk", "indie pop", "k-pop") that Main Character is checked **last**. Indie Dreamer comes before Headbanger so "indie rock" counts as indie.
4. **`pickVibe(genreCounts)`** adds up a score per vibe, and the highest score wins. If no genre matches any keyword, you get the fallback vibe, **Genre Explorer**.
5. **`getTopGenres(counts, 5)`** sorts the genres by count, keeps the top 5, and combines the rest into one **"Other"** slice.

**The donut chart, with no chart library:**
- `drawGenreChart()` builds a CSS **`conic-gradient`**, which lays out colors around a circle like pizza slices. Each genre gets a start % and end %, based on its share of the total.
- A thin strip of the card color between slices makes the gaps.
- The "hole" is a smaller circle in the middle (`.genre-chart-hole`) that shows how many different genres you have.

**The colors:**
- The slice colors are CSS variables (`--series-1` to `--series-5`), with separate light and dark values.
- They were run through a colorblind-safety checker (it compares how different each pair of neighboring colors looks to people with color blindness).
- The legend shows each genre's **name and %**, so nobody has to rely on color alone. The chart's `aria-label` reads the same info to screen readers.

**What the % means:** it's the share of all genre *tags*, not of artists. An artist with 3 genres adds 3 tags.

**If Spotify sends no genres:** it shows "Vibe unavailable" with an explanation, so the page doesn't break.

**How to explain it:** "I count every genre from your top 50 artists, match each genre to a vibe by keywords, and the vibe with the most matches wins. The chart is one div with a conic-gradient background built in JavaScript."

---

### Scrolling rows (`dashboard.html`, `style.css`, `setUpScrollArrows()`)
**What:** Top Tracks and Top Artists cards sit side by side in one row that scrolls left and right. Each card has a rank badge (#1, #2...), the image, a title and a subtitle. Artist photos are round, and an artist's subtitle is their first genre.

**How it works:**
- `.scroll-row` is `display: flex` with `overflow-x: auto`, so the cards stay in one line and the row scrolls.
- `scroll-snap-type: x mandatory` and `scroll-snap-align: start` make the row stop neatly on a card edge.
- Each card is `flex: 0 0 180px`, meaning it never grows or shrinks.
- The **‹ ›** buttons call `row.scrollBy({ left: ±80% of the row width, behavior: "smooth" })`. Their `data-target` says which row to move, and `data-direction` is -1 or 1. They're hidden on phones, where you swipe instead.
- `createTrackCard` and `createArtistCard` now both use one shared **`createMediaCard(rank, imageUrl, title, subtitle)`**, so the card layout is written once.
- `loadList` now also passes each item's `index` so the cards can show their rank.

---

### One time-range switch (`setUpRangeToggle()`), and the old bug
Clicking a range reloads tracks, artists **and** the vibe for that range, and moves the green highlight.

**The old bug, for your explanation:** the old version had these lines inside the click handler:
```js
rangeButtons.parentElement.querySelectorAll(".range-btn").forEach((btn) => {
  btn.classList.toggle("active", btn === rangeButtons);
```
`rangeButtons` is the **NodeList of all buttons**, not the one clicked (that's `rangeBtn`).
- A NodeList has no `parentElement`, so it's `undefined`, and calling `.querySelectorAll` on it throws a **TypeError**.
- The data still reloaded (that code ran first), but the highlight never moved.
- Even without the crash, `btn === rangeButtons` is never true, because a button is never equal to the whole list.

**The fix** compares each button with `rangeBtn`, the one that was clicked: `btn.classList.toggle("active", btn === rangeBtn)`.

---

### Log out (`logout()`)
Removes `access-token` and `code-verifier` from localStorage and sends the user to `index.html`.

### Expired login handling (`handleApiError()`)
Every catch block on the dashboard now calls `handleApiError(error, message)`:
- **401** (token expired or invalid): clears the token and redirects to `index.html?expired=true`. The landing page reads that URL parameter in `showExpiredMessage()` and shows "Your Spotify session expired..."
- **429** (rate limited, which is what blocked you for 24 hours): shows a "too many requests, wait a bit" message.
- Anything else shows the normal error message.

**How it works:** when a request fails, axios puts the HTTP status code on `error.response.status`.

### Loading placeholders (skeletons)
- `showSkeletons(containerId, count)` fills a row with grey placeholder cards while data loads.
- The donut gets a `.loading` class while it waits.
- Both pulse with a CSS `@keyframes` animation. The animation turns off for users who chose "reduce motion" in their system settings (`prefers-reduced-motion`).
- `innerHTML` is OK here because the HTML is a fixed string, with no data from Spotify or the user.

### Tested
- Ran in a simulated browser (jsdom) with fake Spotify data in three cases: normal data, artists with no genres, and an expired token. Each case behaved as described above.
- Still needs a real check with your Spotify account. In particular, check whether Spotify sends genres for your artists. `console.log(artists)` is still in `loadArtists()` so you can check.

---

## 2026-12-01 (part 3): Layout fixes, uniform cards, Top Albums

### Files touched
| File | Status |
|---|---|
| `style.css` | Grid overflow fix, panel styling, smaller uniform cards |
| `dashboard.html` | Rows wrapped as panels, new Top Albums panel |
| `app.js` | `getTopAlbums()`, `createAlbumCard()`, `loadTracks()` now fetches 50 |

### Bug: the whole page scrolled sideways
**Cause:** not a missing media query. It was a CSS Grid default. A grid column's minimum width is `auto`, meaning "at least as wide as my widest content." The scrolling row of cards is very wide (10 cards × 196px), so the grid column stretched to fit it. That made the whole page, including the Vibe card, wider than the screen.

**Fix:** `.dashboard { grid-template-columns: minmax(0, 1fr); }` lets the column shrink to the screen width, and `min-width: 0` on `.row-section` does the same for each panel. Now the panel fits the page and only the row *inside* it scrolls. The Vibe card's two columns got the same `minmax(0, 1fr)` fix.

**How to explain it:** "Grid and flex items won't shrink smaller than their content by default. `minmax(0, 1fr)` / `min-width: 0` tells them they're allowed to, so the overflow happens inside the row instead of on the page."

**Why media queries didn't help:** a media query only *switches styles* at a screen width. This problem happened at every width, so the fix had to be in how the grid sizes its column.

### Cards: smaller, all the same size
- Cards went from 180px to **140px** wide (120px on phones), with less padding and smaller text.
- **Why they can't differ in size now:**
  - every card has a fixed width (`flex: 0 0 140px; width: 140px`)
  - the image box is always square (`aspect-ratio: 1 / 1`) and `object-fit: cover` crops any non-square artist photo instead of stretching the card
  - the title and subtitle are always a single line (`white-space: nowrap` + `text-overflow: ellipsis`)
- Each list (Tracks, Artists, Albums) now sits in its own rounded **panel** (`.row-section`), and the cards inside use the page color so they stand out.

### New: Top Albums
Spotify has no "top albums" endpoint, so it's worked out from your top tracks:
1. `loadTracks()` now fetches **50** tracks. The first 10 still fill Top Tracks.
2. **`getTopAlbums(tracks, 10)`** groups the tracks by `track.album.id` and counts how many of your top 50 are on each album. The album with the most tracks ranks highest. If two albums tie, the one with the higher-ranked track wins (`bestRank`).
3. **`createAlbumCard()`** shows the album art, name, and "Artist · 3 top tracks".

**How to explain it:** "I group the top 50 tracks by album and count them. The album with the most of your favorite songs is your #1 album."

### Notes
- **`[Violation] Permissions policy violation: unload is not allowed`:** this doesn't come from SpotiStats; there's no `unload` anywhere in our code. Chrome prints it when *some other* script (usually a browser extension, sometimes a third-party script) tries to use the old `unload` event on a page that doesn't allow it. It's harmless. To confirm, open the site in an Incognito window with extensions off; it should disappear.
- **Vibe and genres:** see the next entry, once the data source is decided.

---

## 2026-12-01 (part 4): Vibe removed; Recently Played + embedded player; ▶ on every card

### Files touched
| File | Status |
|---|---|
| `dashboard.html` | Vibe card removed; new listening card + range bar |
| `app.js` | Vibe code removed; recently played, embedded player, play buttons, new login permission |
| `style.css` | Vibe/chart styles and chart colors removed; listening card, play button, range bar added |

### Why Vibe was removed
Spotify's February 2026 Web API changes for **Development Mode** apps:
- The [Top Items reference](https://developer.spotify.com/documentation/web-api/reference/get-users-top-artists-and-tracks) marks the artist `genres` field as **Deprecated**.
- Developers report that it no longer comes back at all for Development Mode apps.
- Without genres there's nothing to count, so we removed the feature rather than show an empty card.

**Removed:**
- `countGenres`, `findVibeForGenre`, `pickVibe`, `getTopGenres`, the chart/legend functions and the `VIBES` list
- the Vibe HTML and CSS, and the `--series-*` chart colors
- `loadArtists()` went back to fetching 10 artists (50 were only needed for the genre count)
- the artist card subtitle is now just "Artist"
- the debug `console.log(artists)` line

### New layout (top to bottom)
1. Profile ("Hey there, name!")
2. **Listening card (the biggest card):** Recently Played on the left, Spotify's player on the right. On tablets and phones the player moves on top.
3. **Range bar:** "Your Top Stats" + the 4 Weeks / 6 Months / All Time switch. It moved down here because it only affects the three panels below; recent streams don't have a time range.
4. Top Tracks, Top Artists and Top Albums panels

### Recently Played (`loadRecentlyPlayed()`)
- Calls `GET /me/player/recently-played?limit=20`, which returns `{ items: [ { track, played_at } ] }`.
- Each row shows small album art, the song, the artist, **how long ago** you played it (`timeAgo()` turns the timestamp into "12 min ago", "3 hr ago" or "2 days ago"), and a ▶ button.
- The list is as tall as the player (352px) and scrolls up and down inside itself.
- **New permission:** this endpoint needs the `user-read-recently-played` scope, which was added to the scope list in `handleLogin()`. Logins from before this change don't have it, so Spotify answers **403 Forbidden**, and the card says "Log out and log back in to see your recent streams." Logging in again makes Spotify ask the user to approve the new permission.

### The embedded player (Spotify iFrame API)
**What:** Spotify's official player, embedded on the page. No extra permissions or Premium checks in our code; Spotify handles playback. Listeners who are logged in to Spotify in the same browser hear full songs. Spotify's docs don't say what logged-out listeners get, so they may only hear previews.

**How it works:**
1. `loadSpotifyEmbedScript()` first defines `window.onSpotifyIframeApiReady`, **then** adds Spotify's `<script>`. When the script loads, it calls that function by name. Defining it first guarantees it exists. If we put the script tag in the HTML, it could load before `app.js` and find no function to call.
2. **Two things must both be ready** before the player can be created: Spotify's script, and a song to start on. Whichever finishes second calls `startPlayer()`, which checks both and runs `IFrameAPI.createController(element, { uri, width, height }, callback)`. Spotify replaces the `#embed-player` div with its player and hands us a **controller**.
3. **Starting song:** your most recent stream. If there isn't one, your #1 top track. `setStartingSong()` gives the recent stream priority. If the player has already started on your top track by the time the recent list arrives, it keeps playing that track instead of switching on you.
4. **Every ▶ button** calls `playInEmbed(uri)`, which runs `controller.loadUri(uri)` then `controller.play()`. A **URI** is Spotify's ID for anything: `spotify:track:...`, `spotify:album:...` or `spotify:artist:...`. That's why the same ▶ works for tracks, albums (plays the album) and artists (plays their top songs).

**How to explain it:** "Each card has its Spotify URI. Pressing ▶ hands that URI to Spotify's embedded player through its iFrame API controller."

**Options we didn't pick:**
- **Web Playback SDK** (the browser itself becomes the player): Premium only, needs a new streaming permission, much more complex.
- **Player API remote control** (tells the Spotify app on your phone or computer to play): Premium only, and needs Spotify open on another device.

### Play buttons on cards
- `createMediaCard()` now takes a `uri`. It wraps the image in `.card-art`, which holds the image, the rank badge (top-left) and a round green ▶ (`createPlayButton()`, bottom-right) on top of each other with `position: absolute`.
- Each ▶ has an `aria-label` like "Play Album Name" so screen readers know what it plays.

### Tested
- Ran in the simulated browser (jsdom) with a fake Spotify player script in four cases: normal; no recent streams (player starts on top track #1); old login without the new permission (403 → "log out and back in" message); and Spotify's script loading late.
- ▶ on tracks, albums and artists loads the right URI and plays.
- Still needs a real check: actual audio playback can only be tested in your browser.

---

## 2026-12-01 (part 5): New demo screenshot + cleanup before sharing

### Files touched
| File | Status |
|---|---|
| `index.html` | New screenshot, page description, tab icon |
| `dashboard.html`, `callback.html` | Tab icon, pinned axios version |
| `app.js` | Login settings in one place, token no longer logged, dead code and typos removed |
| `style.css` | Screenshot crop removed, dark scrollbars, unused rule removed |

Also in this commit: your own edits to `index.html` (new tagline, "Top Albums" pill, "Get Started" button, and the removed "never sees your password" note).

### Screenshot
- The hero now shows `Screenshots/Spotistats_Demo2.png`.
- That screenshot has no browser address bar, so the old zoom-and-crop trick (`transform: scale(1.12)`, fixed `4 / 3` frame) was removed. The image now shows at its natural shape (`width: 100%; height: auto`).

### Dark scrollbars
- **The problem:** the scrolling rows had bright white scrollbars on the dark theme.
- **The fix:**
  - `color-scheme: dark` (and `light` in light mode) tells the browser to draw its own scrollbars and form controls in matching colors.
  - `scrollbar-width: thin` and `scrollbar-color` make the row scrollbars slim and gray.

### Page description and tab icon
- Added a `<meta name="description">` (the summary search engines show) and a tab icon (`<link rel="icon">`) using the logo.

### Code cleanup (`app.js`)
- **Security: removed `console.log(res.data)` in `handleCallback()`.** It printed the user's access token in the browser console.
- `code-verifier` is now deleted from localStorage right after the login exchange, since it's only needed once.
- **Login settings in one place:**
  - The client ID and the redirect URI were each typed out twice, and the redirect was hardcoded to the Netlify address.
  - They're now constants at the top (`CLIENT_ID`, `REDIRECT_URI`, `SCOPES`).
  - `REDIRECT_URI` uses `window.location.origin`. On Netlify it's the same address as before. On Live Server it becomes `http://127.0.0.1:5500/callback.html`, so local testing works too, as long as that address is also listed in the Spotify Developer Dashboard.
  - This replaced the old `redirectUri` variable, which was never used.
- Removed the commented-out example objects (`tracks`, `artist`, `album`, `mockProfile`).
- Fixed typos in function names: `intializeDashboard` → `initializeDashboard`, `getMesaages` → `getMessages`.

### Other
- **Pinned axios** to `axios@1.7.9` in the CDN link. Without a version, the link always loads the newest axios, and a future major release could break the site without any change on your side.
- Removed the unused `.hero-note` CSS. It became unused when you removed that note from `index.html`.
