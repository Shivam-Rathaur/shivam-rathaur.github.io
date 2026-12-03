const menu = document.querySelector("#menu-toggle");
const nav = document.querySelector("#site-nav");

function setMenuOpen(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.dataset.open = String(open);
}

setMenuOpen(false);
document.documentElement.classList.add("js");

menu.addEventListener("click", () => {
  setMenuOpen(menu.getAttribute("aria-expanded") === "false");
});

nav.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link || menu.getAttribute("aria-expanded") === "false") return;

  setMenuOpen(false);
  const section = document.querySelector(link.hash);
  if (section) {
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || menu.getAttribute("aria-expanded") === "false") return;

  setMenuOpen(false);
  menu.focus();
});
