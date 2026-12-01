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
