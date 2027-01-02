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

    // 4) Sign In returns to the current page, and becomes a profile menu after login
    const links = document.querySelectorAll('.sign-in, .nav-links a[href$="login.html"]');
    if (isGuest()) {
      links.forEach(a => a.href = loginUrl(here));
      return;
    }
    links.forEach(a => a.classList.contains("sign-in") ? addProfile(a) : a.remove());
  });

  function addProfile(signInLink) {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "../CSS/profile.css";
    document.head.append(css);

    const user = JSON.parse(localStorage.getItem("currentUser"));

    const box = document.createElement("div");
    box.className = "profile";
    box.innerHTML = `
      <button type="button" class="profile-btn" aria-label="Profile" aria-expanded="false">
        <span class="profile-avatar"></span>
        <i class="fa-solid fa-chevron-down"></i>
      </button>
      <div class="profile-menu" hidden>
        <strong></strong>
        <small></small>
        <button type="button" class="profile-logout"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
      </div>`;

    // textContent keeps the user's data from being read as HTML
    const btn = box.querySelector(".profile-btn");
    const menu = box.querySelector(".profile-menu");
    box.querySelector(".profile-avatar").textContent = user.fullName.trim().charAt(0).toUpperCase();
    box.querySelector("strong").textContent = user.fullName;
    box.querySelector("small").textContent = user.email;

    const show = open => {
      menu.hidden = !open;
      btn.setAttribute("aria-expanded", open);
    };
    btn.addEventListener("click", () => show(menu.hidden));
    document.addEventListener("click", e => { if (!box.contains(e.target)) show(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") show(false); });

    box.querySelector(".profile-logout").addEventListener("click", () => {
      localStorage.removeItem("currentUser");
      location.href = "index.html";
    });

    signInLink.replaceWith(box);
  }
})();