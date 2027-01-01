
//Preparations

function make(tag, className, text = "") {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}
// Time
function formatTime(minutes) {
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

// 
const menu = document.getElementById("nav-menu");
const searchWrap = document.getElementById("search-wrap");
const input = document.getElementById("movie-search");
const results = document.getElementById("search-results");

// ===== Dark mode =====
function setTheme(dark) {
  document.body.classList.toggle("dark-mode", dark);
  localStorage.setItem("theme", dark ? "dark" : "light");
}
setTheme(localStorage.getItem("theme") === "dark");
document.getElementById("theme-toggle").addEventListener("click", () => {
  setTheme(!document.body.classList.contains("dark-mode"));
});

// ===== Menue & seach toggle=====
document.getElementById("menu-toggle").addEventListener("click", () => {
  searchWrap.classList.remove("open");
  menu.classList.toggle("open");
});
document.getElementById("search-toggle").addEventListener("click", () => {
  menu.classList.remove("open");
  searchWrap.classList.toggle("open");
  input.focus();
});

// ===== Search =====
let searchTimer;

function showMessage(text) {
  results.innerHTML = "";
  results.append(make("li", "message", text));
}

function showResults(list, text) {
  results.innerHTML = "";
  if (list.length === 0) return showMessage("No movies found");

  list.forEach((movie) => {
    const li = make("li", "");
    const link = make("a", "");
    // ⚠️ 
    link.href = `../HTML/movie-details.html?id=${movie.id}`;

    let poster = make("div", "no-poster");
    if (movie.posterUrl) {
      poster = make("img", "");
      poster.src = movie.posterUrl;
      poster.alt = "";
    }

    const info = make("div", "movie-info");
    const meta = make("div", "movie-meta");
    // 
    if (movie.durationMinutes) meta.append(make("span", "", formatTime(movie.durationMinutes)));
    meta.append(make("span", "", `★ ${movie.rating ?? "New"}`));
    info.append(make("span", "movie-title", movie.title), meta);

    link.append(poster, info, make("i", "fa-solid fa-chevron-right"));
    li.append(link);
    results.append(li);
  });

  // ⚠️ 
  const li = make("li", "");
  const all = make("a", "see-all", `See all results for "${text}" →`);
  all.href = `../HTML/movies.html?search=${encodeURIComponent(text)}`;
  li.append(all);
  results.append(li);
}

//1
input.addEventListener("input", () => {
  clearTimeout(searchTimer);
  results.innerHTML = "";
  const text = input.value.trim();
  if (text.length < 1) return;

  searchTimer = setTimeout(async () => {
    try {
      
      const answer = await getMovies({ search: text, limit: 5 });
      if (text !== input.value.trim()) return;
      showResults(answer.data, text);
    } catch (error) {
      console.log(error);
      showMessage("Something went wrong");
    }
  }, 300);
});

// ===== outside nav=====
document.addEventListener("click", (event) => {
  if (!event.target.closest(".navbar")) {
    menu.classList.remove("open");
    searchWrap.classList.remove("open");
    results.innerHTML = "";
  }
});
