
(() => {
  const page = location.pathname.split("/").pop() || "index.html";
  const here = page + location.search;
  const PROTECTED = ["seats.html", "cart.html", "my-tickets.html", "checkout.html", "confirmation.html"];
  const AUTH = ["login.html", "register.html"];

  const isGuest = () => !localStorage.getItem("currentUser");
  const loginUrl = next => `login.html?next=${encodeURIComponent(next)}`;

  // only pages inside the project are allowed as "next"
  window.getNext = () => {
    const next = new URLSearchParams(location.search).get("next") || "";
    return /^[\w-]+\.html([?#].*)?$/.test(next) && !AUTH.includes(next.split(/[?#]/)[0])
      ? next : "index.html";
  };

  // 1) a guest opened a protected page directly
  if (isGuest() && PROTECTED.includes(page)) location.replace(loginUrl(here));

  // 2) a guest clicked a booking button or a protected link
  document.addEventListener("click", e => {
    if (!isGuest()) return;
    let next;

    if (e.target.closest(".book-tickets, #continue-booking")) {
      next = here; // stay on the same movie
    } else {
      const link = e.target.closest("a[href]");
      if (!link) return;
      const url = new URL(link.href, location.href);
      const target = url.pathname.split("/").pop();
      if (!PROTECTED.includes(target)) return;

      const movieId = url.searchParams.get("movieId");
      next = target === "seats.html" && movieId
        ? `movie-details.html?id=${movieId}` // Book Now -> back to the movie page
        : target + url.search;
    }

    e.preventDefault();
    e.stopImmediatePropagation();
    location.href = loginUrl(next);
  }, true);

  document.addEventListener("DOMContentLoaded", () => {
    // 3) keep "next" while moving between login and register
    if (AUTH.includes(page)) {
      document.querySelectorAll('a[href$="login.html"], a[href$="register.html"]').forEach(a => {
        a.href = `${a.getAttribute("href")}?next=${encodeURIComponent(getNext())}`;
      });
      return;
    }

    // 4) Sign In returns to the current page, and becomes Logout after login
    document.querySelectorAll('.sign-in, .nav-links a[href$="login.html"]').forEach(a => {
      if (isGuest()) { a.href = loginUrl(here); return; }
      const label = a.querySelector("span");
      if (label) label.textContent = "Logout";
      else a.lastChild.textContent = " Logout";
      a.href = "index.html";
      a.addEventListener("click", () => localStorage.removeItem("currentUser"));
    });
  });
})();