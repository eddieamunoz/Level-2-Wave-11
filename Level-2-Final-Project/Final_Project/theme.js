// Theme loader --------------------------------------------------------------
// This file is loaded in the <head> of every page, BEFORE the page is drawn.
// It picks the theme right away so the page never "flashes" the wrong colors.
//
// Order of priority:
//   1. A theme the user picked before (saved in localStorage)
//   2. Otherwise, the computer's own light/dark setting

const savedTheme = localStorage.getItem("theme");
const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;

if (savedTheme === "light" || savedTheme === "dark") {
  document.documentElement.dataset.theme = savedTheme;
} else if (prefersLight) {
  document.documentElement.dataset.theme = "light";
} else {
  document.documentElement.dataset.theme = "dark";
}
// document.documentElement is the <html> tag, so this sets <html data-theme="dark">.
// style.css uses that attribute to choose which set of colors to use.
