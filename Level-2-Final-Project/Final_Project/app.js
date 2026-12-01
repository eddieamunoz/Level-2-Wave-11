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
  "&scope=" + encodeURIComponent("user-read-private user-read-email user-top-read user-read-recently-played") +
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

// A round green ▶ button. Clicking it sends this song/album/artist to the embedded player.
function createPlayButton(uri, title) {
  const button = document.createElement("button");
  button.type = "button";
  button.classList.add("play-btn");
  button.textContent = "▶";
  button.setAttribute("aria-label", "Play " + title);
  button.addEventListener("click", () => playInEmbed(uri));
  return button;
}

// One card layout shared by tracks, artists and albums: rank badge, image + play button, title, subtitle.
// uri is Spotify's ID for the item, e.g. "spotify:track:4uLU6hMCjMI75M1A2tKUQC"
function createMediaCard(rank, imageUrl, title, subtitle, uri) {
  const li = document.createElement("li");
  li.classList.add("media-card");

  // .card-art holds the image, the rank badge and the play button on top of each other
  const art = document.createElement("div");
  art.classList.add("card-art");

  if (imageUrl) {
    art.appendChild(createImageCard(imageUrl, title));
  } else {
    const placeholder = document.createElement("div");
    placeholder.classList.add("card-img", "card-img-empty");
    art.appendChild(placeholder);
  }

  const rankBadge = document.createElement("span");
  rankBadge.classList.add("rank");
  rankBadge.textContent = rank;
  art.appendChild(rankBadge);

  if (uri) {
    art.appendChild(createPlayButton(uri, title));
  }
  li.appendChild(art);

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
  return createMediaCard(index + 1, imageUrl, track.name, track.artists[0].name, track.uri);
}

function createArtistCard(artist, index) {
  let imageUrl = null;
  if (artist.images && artist.images[0]) {
    imageUrl = artist.images[0].url;
  }

  const card = createMediaCard(index + 1, imageUrl, artist.name, "Artist", artist.uri);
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

// Spotify has no "top albums" endpoint, so we work it out from the top 50 tracks:
// every album gets a count of how many of your top tracks are on it.
// Most tracks wins. If two albums tie, the one with the higher-ranked track comes first.
function getTopAlbums(tracks, howMany) {
  const albums = {}; // { albumId: { album, count, bestRank } }

  tracks.forEach((track, index) => {
    const id = track.album.id;
    if (albums[id]) {
      albums[id].count = albums[id].count + 1;
    } else {
      albums[id] = { album: track.album, count: 1, bestRank: index };
    }
  });

  const sorted = Object.values(albums).sort((a, b) => {
    if (b.count !== a.count) {
      return b.count - a.count;   // more tracks first
    }
    return a.bestRank - b.bestRank; // tie: higher-ranked track first
  });

  return sorted.slice(0, howMany);
}

function createAlbumCard(entry, index) {
  const album = entry.album;
  let imageUrl = null;
  if (album.images && album.images[0]) {
    imageUrl = album.images[0].url;
  }

  let subtitle = entry.count === 1 ? "1 top track" : entry.count + " top tracks";
  if (album.artists && album.artists[0]) {
    subtitle = album.artists[0].name + " · " + subtitle;
  }

  return createMediaCard(index + 1, imageUrl, album.name, subtitle, album.uri);
}

// Fetches 50 tracks: the first 10 fill Top Tracks, all 50 are used to rank Top Albums.
async function loadTracks(range = "medium_term") {
  showSkeletons("tracks-list", 6);
  showSkeletons("albums-list", 6);
  try {
    const token = getToken();
    if (token === null) {
      return;
    }
    const tracks = await fetchTop(token, "tracks", range, 50);
    loadList(tracks.slice(0, 10), "tracks-list", createTrackCard);
    if (tracks[0]) {
      setStartingSong(tracks[0].uri, "top");
    }
    loadList(getTopAlbums(tracks, 10), "albums-list", createAlbumCard);
  } catch (error) {
    handleApiError(error, "Couldn't load tracks, try again!");
  }
}

async function loadArtists(range = "medium_term") {
  showSkeletons("artists-list", 6);
  try {
    const token = getToken();
    if (token === null) {
      return;
    }
    const artists = await fetchTop(token, "artists", range, 10);
    loadList(artists, "artists-list", createArtistCard);
  } catch (error) {
    handleApiError(error, "Unable to load artists, try again!");
  }
}

// Dashboard: Recently Played --------------------------------------------------------------------------
// GET /me/player/recently-played returns { items: [ { track, played_at }, ... ] }
// It needs the "user-read-recently-played" permission (added to handleLogin's scope list).

async function fetchRecentlyPlayed(token) {
  const res = await axios.get("https://api.spotify.com/v1/me/player/recently-played?limit=20",
    {headers: {Authorization: `Bearer ${token}`}});
  return res.data.items;
}

// Turns a date like "2026-12-01T18:04:00Z" into "12 min ago" / "3 hr ago" / "2 days ago"
function timeAgo(dateString) {
  const minutes = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000);
  if (minutes < 1) {
    return "just now";
  } else if (minutes < 60) {
    return minutes + " min ago";
  } else if (minutes < 60 * 24) {
    return Math.floor(minutes / 60) + " hr ago";
  } else {
    const days = Math.floor(minutes / (60 * 24));
    return days === 1 ? "1 day ago" : days + " days ago";
  }
}

function createRecentItem(item) {
  const track = item.track;
  const li = document.createElement("li");
  li.classList.add("recent-item");

  if (track.album.images[0]) {
    // the last image in the list is the smallest one - perfect for a small row
    const images = track.album.images;
    li.appendChild(createImageCard(images[images.length - 1].url, track.album.name));
  } else {
    const placeholder = document.createElement("div");
    placeholder.classList.add("card-img", "card-img-empty");
    li.appendChild(placeholder);
  }

  const text = document.createElement("div");
  text.classList.add("recent-text");

  const title = document.createElement("p");
  title.classList.add("card-title");
  title.textContent = track.name;
  title.title = track.name;

  const subtitle = document.createElement("p");
  subtitle.classList.add("card-subtitle");
  subtitle.textContent = track.artists[0].name + " · " + timeAgo(item.played_at);

  text.appendChild(title);
  text.appendChild(subtitle);
  li.appendChild(text);
  li.appendChild(createPlayButton(track.uri, track.name));
  return li;
}

function showRecentMessage(message) {
  const list = document.getElementById("recent-list");
  list.textContent = "";
  const li = document.createElement("li");
  li.classList.add("recent-message");
  li.textContent = message;
  list.appendChild(li);
}

async function loadRecentlyPlayed() {
  const list = document.getElementById("recent-list");
  showRecentMessage("Loading your recent streams...");
  try {
    const token = getToken();
    if (token === null) {
      return;
    }
    const items = await fetchRecentlyPlayed(token);

    if (items.length === 0) {
      showRecentMessage("No recent streams yet. Go play something on Spotify!");
      return;
    }

    list.textContent = "";
    items.forEach((item) => {
      list.appendChild(createRecentItem(item));
    });

    // The most recent stream is the player's starting song
    setStartingSong(items[0].track.uri, "recent");
  } catch (error) {
    // 403 = this login doesn't have the new "recently played" permission yet
    if (error.response && error.response.status === 403) {
      console.log(error);
      showRecentMessage("Log out and log back in to see your recent streams.");
      return;
    }
    showRecentMessage("Couldn't load your recent streams.");
    handleApiError(error, "Couldn't load recent streams, try again!");
  }
}

// Dashboard: Embedded Spotify player ------------------------------------------------------------------
// Uses Spotify's iFrame API (https://developer.spotify.com/documentation/embeds/references/iframe-api).
// Two things have to be ready before the player can be created:
//   1. Spotify's script has loaded (it calls window.onSpotifyIframeApiReady)
//   2. we know which song to start on (from Recently Played, or Top Tracks as a backup)
// Whichever finishes second calls startPlayer().

let spotifyIFrameAPI = null;   // Spotify's API object, once its script loads
let embedController = null;    // the player itself, once it's created
let startingUri = null;        // the song the player starts on
let startingSource = null;     // "recent" or "top" - recent always wins

function setStartingSong(uri, source) {
  if (embedController) {
    return; // the player already exists, don't change the song on the user
  }
  if (startingSource === "recent" && source === "top") {
    return; // a recent stream is a better starting song than a top track
  }
  startingUri = uri;
  startingSource = source;
  startPlayer();
}

function startPlayer() {
  if (!spotifyIFrameAPI || !startingUri || embedController) {
    return; // not ready yet, or already started
  }
  const element = document.getElementById("embed-player");
  const options = { uri: startingUri, width: "100%", height: 352 };
  spotifyIFrameAPI.createController(element, options, (controller) => {
    embedController = controller;
  });
}

// Called by every ▶ button
function playInEmbed(uri) {
  if (embedController) {
    embedController.loadUri(uri);
    embedController.play();
  } else {
    // player isn't created yet - start it on this song instead
    startingUri = uri;
    startingSource = "recent";
    startPlayer();
  }
  // bring the player into view (useful on phones, where it's above the panels)
  document.querySelector(".player-panel").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// Spotify's script calls this function by name when it's ready.
// We define the function FIRST, then add the script, so the function is guaranteed to exist.
function loadSpotifyEmbedScript() {
  window.onSpotifyIframeApiReady = (IFrameAPI) => {
    spotifyIFrameAPI = IFrameAPI;
    startPlayer();
  };
  const script = document.createElement("script");
  script.src = "https://open.spotify.com/embed/iframe-api/v1";
  script.async = true;
  document.body.appendChild(script);
}

// Dashboard: controls --------------------------------------------------------------------------------

// One time-range switch for the whole page. Clicking a range reloads tracks, albums and artists.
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
    loadSpotifyEmbedScript();
    loadProfile();
    loadRecentlyPlayed();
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
