// Login/API authorization page-------------------------------------------------------------


function generateCodeVerifier(length) {
  const possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let text = "";
  for (let i = 0; i < length; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}

async function generateCodeChallenge(codeVerifier) {
  const data = new TextEncoder().encode(codeVerifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

const redirectUri = window.location.origin + "/callback.html"

async function handleLogin() {
    const verifier = generateCodeVerifier(64);
    localStorage.setItem("code-verifier", verifier);
    const challenge = await generateCodeChallenge(verifier);

    const url = "https://accounts.spotify.com/authorize" +
  "?client_id=" + "de8f112a225c42a38af653787a649cb3" +
  "&redirect_uri=" + encodeURIComponent("https://spotistatss.netlify.app/callback.html") +
  "&response_type=code" +
  "&scope=" + encodeURIComponent("user-read-private user-read-email user-top-read") +
  "&code_challenge_method=S256" +
  "&code_challenge=" + challenge;

  window.location.href = url

}
// The landing page has TWO login buttons (nav bar + hero), so we use a class
// instead of an id and attach the same click handler to each one.
// On pages with no login buttons, querySelectorAll returns an empty list and nothing happens.
const loginButtons = document.querySelectorAll(".login-btn");
loginButtons.forEach((btn) => {
  btn.addEventListener("click", handleLogin);
});

// Objects for API Usage ----------------------------------------------------------------

// const tracks = {
//   id: "abc123",
//   name: "Song Title",
//   artist: "Artist Name",
//   albumArt: "https://...",
//   spotifyUrl: "https://open.spotify.com/tracks"
// }

// const artist = {
//   id: "xyz789",
//   name: "Artist Name",
//   image: "https://",
//   genres: ["indie pop", "bedroom pop"]
// }

// const album = {
//     id: "fghjk",
//     albumName: "ALbum Name",
//     albumArt: "https://"
// }
// Callback page functions ----------------------------------------------------

async function handleCallback() {
  try {
    const code = new URLSearchParams(window.location.search).get("code");
    const verifier = localStorage.getItem("code-verifier");
    const newParams = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: "https://spotistatss.netlify.app/callback.html",
      client_id: "de8f112a225c42a38af653787a649cb3",
      code_verifier: verifier
    });

    const res = await axios.post("https://accounts.spotify.com/api/token", newParams,
      {headers: {"Content-Type": "application/x-www-form-urlencoded"}}
    );
    console.log(res.data);
    const accessToken = res.data.access_token;
    localStorage.setItem("access-token", accessToken);

    window.location.href = "dashboard.html";
  }
    catch (error) {
      const status = document.querySelector("p");
      status.textContent = "error loading page."
      console.log(error);
  }
} 


const callbackCode = new URLSearchParams(window.location.search).get("code");
if (callbackCode) {
  handleCallback();
}






// const mockProfile = {
//   display_name: "Test User",
//   id: "testuser123",
//   email: "test@example.com",
//   images: [{ url: "https://placehold.co/200x200" }],
//   external_urls: { spotify: "https://open.spotify.com/user/testuser123" },
// };

// Dashboard: profile, login status and errors -------------------------------------------------------

function createAvatar(imageUrl) {
  const image = document.createElement("img");
  image.alt = "Profile Picture";
  image.src = imageUrl;
  image.classList.add("avatar");

  return image;

}

function populateProfile(profile) {
  document.getElementById("displayName").textContent = profile.display_name;
  document.getElementById("email").textContent = profile.email;

  if (profile.images && profile.images[0]) {
    const avatarSlot = document.getElementById("avatar");
    avatarSlot.textContent = "";
    avatarSlot.appendChild(createAvatar(profile.images[0].url));
  }
}

function getToken() {
  const token = localStorage.getItem("access-token");
  if (token === null) {
    window.location.href = "index.html";
    return null;
  } else {
    return token;
  }
}

function logout() {
  localStorage.removeItem("access-token");
  localStorage.removeItem("code-verifier");
  window.location.href = "index.html";
}

function showStatus(message) {
  document.getElementById("status").textContent = message;
}

// Every API call's catch block sends its error here.
// axios puts the HTTP status code on error.response.status:
//   401 = the token is expired or invalid -> clear it and send the user back to log in
//   429 = too many requests (Spotify rate limiting)
function handleApiError(error, message) {
  console.log(error);

  if (error.response && error.response.status === 401) {
    localStorage.removeItem("access-token");
    window.location.href = "index.html?expired=true";
    return;
  }

  if (error.response && error.response.status === 429) {
    showStatus("Spotify says we're making too many requests. Wait a bit and refresh.");
    return;
  }

  showStatus(message);
}

async function fetchProfile(token) {
  const res = await axios.get("https://api.spotify.com/v1/me", {headers: {Authorization: `Bearer ${token}`}});
  return res.data;
}

async function loadProfile() {
  try {
    const token = getToken();
    if (token === null) {
      return;
    }
    const profile = await fetchProfile(token);
    populateProfile(profile);
  } catch (error) {
    handleApiError(error, "Error loading Profile... Try again!");
  }
}

// limit = how many items to ask Spotify for (max 50)
async function fetchTop(token, type, range = "medium_term", limit = 10) {
  const res = await axios.get(`https://api.spotify.com/v1/me/top/${type}?limit=${limit}&time_range=${range}`,
    {headers: {Authorization: `Bearer ${token}`}});

  return res.data.items;
}

// Dashboard: cards for the scrolling rows ------------------------------------------------------------

function createImageCard(imageUrl, altText) {
  const image = document.createElement("img");
  image.src = imageUrl;
  image.alt = altText;
  image.classList.add("card-img");

  return image;
}

// One card layout shared by tracks and artists: rank badge, image, title, subtitle
function createMediaCard(rank, imageUrl, title, subtitle) {
  const li = document.createElement("li");
  li.classList.add("media-card");

  const rankBadge = document.createElement("span");
  rankBadge.classList.add("rank");
  rankBadge.textContent = rank;
  li.appendChild(rankBadge);

  if (imageUrl) {
    li.appendChild(createImageCard(imageUrl, title));
  } else {
    const placeholder = document.createElement("div");
    placeholder.classList.add("card-img", "card-img-empty");
    li.appendChild(placeholder);
  }

  const titleText = document.createElement("p");
  titleText.classList.add("card-title");
  titleText.textContent = title;
  titleText.title = title; // full name shows on hover if it gets cut off with "..."

  const subtitleText = document.createElement("p");
  subtitleText.classList.add("card-subtitle");
  subtitleText.textContent = subtitle;

  li.appendChild(titleText);
  li.appendChild(subtitleText);
  return li;
}

function createTrackCard(track, index) {
  let imageUrl = null;
  if (track.album.images[0]) {
    imageUrl = track.album.images[0].url;
  }
  return createMediaCard(index + 1, imageUrl, track.name, track.artists[0].name);
}

function createArtistCard(artist, index) {
  let imageUrl = null;
  if (artist.images && artist.images[0]) {
    imageUrl = artist.images[0].url;
  }

  let subtitle = "Artist";
  if (artist.genres && artist.genres.length > 0) {
    subtitle = artist.genres[0];
  }

  const card = createMediaCard(index + 1, imageUrl, artist.name, subtitle);
  card.classList.add("artist-card"); // CSS makes artist photos round
  return card;
}

// Same as before, but now also passes the index so cards can show their rank (#1, #2...)
function loadList(items, containerId, createCard) {
  const container = document.getElementById(containerId);
  container.textContent = "";

  items.forEach((item, index) => {
    container.appendChild(createCard(item, index));
  });
}

// Grey pulsing placeholder cards shown while data loads.
// innerHTML is safe here because the HTML is a fixed string - no data from Spotify or the user.
function showSkeletons(containerId, count) {
  const container = document.getElementById(containerId);
  container.textContent = "";

  for (let i = 0; i < count; i++) {
    const li = document.createElement("li");
    li.classList.add("media-card", "skeleton");
    li.setAttribute("aria-hidden", "true");
    li.innerHTML = '<div class="skeleton-img"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div>';
    container.appendChild(li);
  }
}

async function loadTracks(range = "medium_term") {
  showSkeletons("tracks-list", 6);
  try {
    const token = getToken();
    if (token === null) {
      return;
    }
    const tracks = await fetchTop(token, "tracks", range, 10);
    loadList(tracks, "tracks-list", createTrackCard);
  } catch (error) {
    handleApiError(error, "Couldn't load tracks, try again!");
  }
}

// Fetches 50 artists: all 50 feed the Vibe chart, the first 10 fill the Top Artists row.
async function loadArtists(range = "medium_term") {
  showSkeletons("artists-list", 6);
  showVibeLoading();
  try {
    const token = getToken();
    if (token === null) {
      return;
    }
    const artists = await fetchTop(token, "artists", range, 50);
    console.log(artists);

    loadList(artists.slice(0, 10), "artists-list", createArtistCard);
    renderVibe(artists);
  } catch (error) {
    showVibeError();
    handleApiError(error, "Unable to load artists, try again!");
  }
}

// Dashboard: VIBE ---------------------------------------------------------------------------------
// How it works:
//   1. Count every genre across the user's top 50 artists      -> countGenres()
//   2. Each genre is matched to a vibe by keywords              -> findVibeForGenre()
//   3. The vibe with the most matching genres wins              -> pickVibe()
//   4. The top 5 genres (+ "Other") are drawn as a donut chart  -> drawGenreChart()
//
// ORDER MATTERS: a genre goes to the FIRST vibe whose keyword it contains.
// "pop" is last because it appears inside lots of genre names ("pop punk", "indie pop", "k-pop"),
// so the more specific vibes get a chance to match first. Indie comes before Headbanger so
// "indie rock" counts as indie, not rock.

const VIBES = [
  {
    name: "Latin Heat",
    keywords: ["reggaeton", "latin", "salsa", "bachata", "cumbia", "corrido", "mexican", "urbano"],
    description: "Your playlist has rhythm in its bones. You're the reason the party starts dancing.",
  },
  {
    name: "Country Roads",
    keywords: ["country", "americana", "bluegrass"],
    description: "Windows down, boots on. You like songs that tell a real story.",
  },
  {
    name: "Indie Dreamer",
    keywords: ["indie", "bedroom", "shoegaze", "dream"],
    description: "You found them before they were famous. Moody, creative, and a little nostalgic.",
  },
  {
    name: "Headbanger",
    keywords: ["metal", "punk", "rock", "grunge", "hardcore", "emo", "screamo"],
    description: "Loud guitars, big drums, and zero apologies. Your music hits hard.",
  },
  {
    name: "Hype Mode",
    keywords: ["hip hop", "rap", "trap", "drill", "grime"],
    description: "Bars on bars. You listen to music that makes you feel unstoppable.",
  },
  {
    name: "Smooth Operator",
    keywords: ["r&b", "soul", "funk", "jazz", "motown"],
    description: "Silky vocals and late-night grooves. Your taste is effortlessly smooth.",
  },
  {
    name: "Night Owl",
    keywords: ["edm", "house", "techno", "electronic", "dubstep", "drum and bass", "trance", "electro"],
    description: "Built for the dance floor at 2am. You live for the drop.",
  },
  {
    name: "Chill Mode",
    keywords: ["lo-fi", "lofi", "ambient", "acoustic", "chill", "folk", "singer-songwriter"],
    description: "Calm, cozy, and focused. Your music is a deep breath.",
  },
  {
    name: "Main Character",
    keywords: ["pop", "dance"],
    description: "Big hooks and bigger feelings. Every song is the soundtrack to your movie.",
  },
];

// Used when genres exist but none match a keyword above
const FALLBACK_VIBE = {
  name: "Genre Explorer",
  description: "Your taste doesn't fit in a box. You listen to a little bit of everything.",
};

// Returns an object like { "indie pop": 7, "bedroom pop": 3, ... }
function countGenres(artists) {
  const counts = {};
  artists.forEach((artist) => {
    const genres = artist.genres || [];
    genres.forEach((genre) => {
      if (counts[genre]) {
        counts[genre] = counts[genre] + 1;
      } else {
        counts[genre] = 1;
      }
    });
  });
  return counts;
}

// .find() returns the first vibe where .some() keyword is inside the genre name (or undefined)
function findVibeForGenre(genre) {
  return VIBES.find((vibe) => {
    return vibe.keywords.some((keyword) => genre.includes(keyword));
  });
}

function pickVibe(genreCounts) {
  const scores = {};

  Object.keys(genreCounts).forEach((genre) => {
    const vibe = findVibeForGenre(genre);
    if (vibe) {
      scores[vibe.name] = (scores[vibe.name] || 0) + genreCounts[genre];
    }
  });

  let bestVibe = FALLBACK_VIBE;
  let bestScore = 0;
  VIBES.forEach((vibe) => {
    if (scores[vibe.name] > bestScore) {
      bestVibe = vibe;
      bestScore = scores[vibe.name];
    }
  });
  return bestVibe;
}

// Turns the counts into chart slices: top `howMany` genres + one "Other" slice for the rest
function getTopGenres(genreCounts, howMany) {
  const sorted = Object.keys(genreCounts).sort((a, b) => genreCounts[b] - genreCounts[a]);

  const slices = sorted.slice(0, howMany).map((genre) => {
    return { label: genre, count: genreCounts[genre] };
  });

  let otherCount = 0;
  sorted.slice(howMany).forEach((genre) => {
    otherCount = otherCount + genreCounts[genre];
  });
  if (otherCount > 0) {
    slices.push({ label: "Other", count: otherCount });
  }
  return slices;
}

function getSliceColor(slice, index) {
  if (slice.label === "Other") {
    return "var(--series-other)";
  }
  return `var(--series-${index + 1})`; // --series-1 ... --series-5 are defined in style.css
}

// The donut is ONE div with a conic-gradient background: colors laid out around a circle.
// Each slice gets a start% and end%. A thin strip of the card color between slices makes the gaps.
function drawGenreChart(slices) {
  const chart = document.getElementById("genre-chart");
  const total = slices.reduce((sum, slice) => sum + slice.count, 0);
  const gap = slices.length > 1 ? 0.6 : 0;

  let start = 0;
  const stops = [];
  slices.forEach((slice, index) => {
    const end = start + (slice.count / total) * 100;
    stops.push(`${getSliceColor(slice, index)} ${start}% ${end - gap}%`);
    stops.push(`var(--card) ${end - gap}% ${end}%`);
    start = end;
  });

  chart.style.background = `conic-gradient(${stops.join(", ")})`;

  // Screen readers can't "see" a gradient, so describe the chart in words
  const description = slices.map((slice) => `${slice.label} ${Math.round((slice.count / total) * 100)}%`);
  chart.setAttribute("aria-label", "Top genres: " + description.join(", "));
}

function drawGenreLegend(slices) {
  const legend = document.getElementById("genre-legend");
  legend.textContent = "";
  const total = slices.reduce((sum, slice) => sum + slice.count, 0);

  slices.forEach((slice, index) => {
    const li = document.createElement("li");

    const swatch = document.createElement("span");
    swatch.classList.add("legend-swatch");
    swatch.style.background = getSliceColor(slice, index);

    const label = document.createElement("span");
    label.classList.add("legend-label");
    label.textContent = slice.label;
    label.title = slice.label;

    const value = document.createElement("span");
    value.classList.add("legend-value");
    value.textContent = Math.round((slice.count / total) * 100) + "%";

    li.appendChild(swatch);
    li.appendChild(label);
    li.appendChild(value);
    legend.appendChild(li);
  });
}

function showVibeLoading() {
  document.getElementById("genre-chart").classList.add("loading");
  document.getElementById("genre-chart").style.background = "";
  document.getElementById("genre-legend").textContent = "";
  document.getElementById("genre-total").textContent = "–";
  document.getElementById("vibe-name").textContent = "Reading your vibe...";
  document.getElementById("vibe-description").textContent = "";
}

function showVibeError() {
  document.getElementById("genre-chart").classList.remove("loading");
  document.getElementById("vibe-name").textContent = "Vibe unavailable";
  document.getElementById("vibe-description").textContent = "We couldn't load your artists. Try refreshing the page.";
}

function renderVibe(artists) {
  const genreCounts = countGenres(artists);
  const genreTotal = Object.keys(genreCounts).length;

  document.getElementById("genre-chart").classList.remove("loading");
  document.getElementById("genre-total").textContent = genreTotal;

  // Spotify sometimes sends artists with empty genre lists
  if (genreTotal === 0) {
    document.getElementById("vibe-name").textContent = "Vibe unavailable";
    document.getElementById("vibe-description").textContent =
      "Spotify didn't send any genre info for your top artists, so we can't read your vibe yet.";
    return;
  }

  const slices = getTopGenres(genreCounts, 5);
  drawGenreChart(slices);
  drawGenreLegend(slices);

  const vibe = pickVibe(genreCounts);
  document.getElementById("vibe-name").textContent = vibe.name;
  document.getElementById("vibe-description").textContent = vibe.description;
}

// Dashboard: controls --------------------------------------------------------------------------------

// One time-range switch for the whole page. Clicking a range reloads tracks, artists and the vibe.
function setUpRangeToggle() {
  const rangeButtons = document.querySelectorAll(".range-btn");

  rangeButtons.forEach((rangeBtn) => {
    rangeBtn.addEventListener("click", () => {
      const range = rangeBtn.dataset.range;
      loadTracks(range);
      loadArtists(range);

      // highlight only the button that was clicked
      rangeButtons.forEach((btn) => {
        btn.classList.toggle("active", btn === rangeBtn);
      });
    });
  });
}

// The ‹ › buttons scroll their row by 80% of its visible width.
// data-target says which row, data-direction is -1 (left) or 1 (right).
function setUpScrollArrows() {
  document.querySelectorAll(".arrow-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = document.getElementById(btn.dataset.target);
      const direction = Number(btn.dataset.direction);
      row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: "smooth" });
    });
  });
}

function intializeDashboard() {
  if (document.querySelector(".dashboard")) {
    loadProfile();
    loadTracks();
    loadArtists();
    setUpRangeToggle();
    setUpScrollArrows();
    document.getElementById("logout-btn").addEventListener("click", logout);
  }
}

// Contact Form functions -----------------------------------------------------------------------------------------
function getMesaages() {
  const saved = localStorage.getItem("contact-messages")
  if (saved === null) {
    return [];
  } else {
    return JSON.parse(saved);
  }
}

function saveMessages(message) {
  const messages = getMesaages();
  messages.push(message);
  localStorage.setItem("contact-messages", JSON.stringify(messages));
}

function validateMessage(name, email, text) {
  if (name === "") {
    return "Please enter your name";

  } else if (email === "") {

    return "Please enter your email";

  } else if (text === "") {

    return "Please write a message";

  } else if (!email.includes("@")) { 
    return "Please enter a valid email";

  } else {
    return "";
  }
  
}


function contactSubmit(event){
  event.preventDefault();

  const name = document.getElementById("contact-name").value.trim();
  const email = document.getElementById("contact-email").value.trim();
  const message = document.getElementById("contact-message").value.trim();

  const error = validateMessage(name, email, message);
  const feedback = document.getElementById("contact-feedback");
  if (error !== "") {
    feedback.textContent = error;
  } else {
    saveMessages({name,email,message, date: new Date().toLocaleString() })
    feedback.textContent = "Successfully Submitted feedback!";
    event.target.reset();
  }

}

function setUpContactForm() {
  document.getElementById("contact-form").addEventListener("submit", contactSubmit)
}

// Light / Dark mode toggle -------------------------------------------------------------------------
// theme.js already picked the starting theme. These functions handle clicks on the toggle.

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;   // <html data-theme="light"> or "dark"
  localStorage.setItem("theme", theme);            // remember it for next visit / other pages

  const toggle = document.querySelector(".theme-toggle");
  // aria-checked="true" means dark mode is ON. The CSS slides the knob based on this attribute.
  toggle.setAttribute("aria-checked", theme === "dark");
}

function setUpThemeToggle() {
  const toggle = document.querySelector(".theme-toggle");
  if (!toggle) {
    return; // this page has no toggle (e.g. callback.html)
  }

  // Make the knob match the theme theme.js picked on load
  toggle.setAttribute("aria-checked", document.documentElement.dataset.theme === "dark");

  toggle.addEventListener("click", () => {
    const current = document.documentElement.dataset.theme;
    if (current === "dark") {
      setTheme("light");
    } else {
      setTheme("dark");
    }
  });
}

// Feedback pop-up (landing page AND dashboard) -------------------------------------------------------
// The pop-up is a <dialog> element. showModal() opens it on top of the page, close() hides it.
// The form inside reuses setUpContactForm/contactSubmit/validateMessage/saveMessages from above.

function setUpFeedbackDialog() {
  const dialog = document.getElementById("feedback-dialog");

  document.getElementById("feedback-btn").addEventListener("click", () => {
    document.getElementById("contact-feedback").textContent = ""; // clear old success/error message
    dialog.showModal();
  });

  document.getElementById("close-feedback").addEventListener("click", () => {
    dialog.close();
  });

  // Clicking the dark area outside the pop-up closes it.
  // When you click the backdrop, the event target is the <dialog> itself, not something inside it.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
}

function initializeFeedback() {
  if (document.getElementById("feedback-dialog")) {
    setUpFeedbackDialog();
    setUpContactForm();
  }
}

// Landing page: if the dashboard sent us here because the login expired (?expired=true), say so.
function showExpiredMessage() {
  const message = document.getElementById("session-message");
  const expired = new URLSearchParams(window.location.search).get("expired");
  if (message && expired === "true") {
    message.textContent = "Your Spotify session expired. Log in again to see your stats.";
  }
}

setUpThemeToggle();
initializeFeedback();
showExpiredMessage();
intializeDashboard();
