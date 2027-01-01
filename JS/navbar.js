// =====================================
// MOVIX - SHARED NAVBAR & THEME
// =====================================

// Create HTML elements
function make(tag, className, text = "") {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

// Format movie duration
function formatTime(minutes) {
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}


// =====================================
// GLOBAL THEME
// =====================================

function setTheme(dark) {

    // Apply theme to all supported page styles
    document.body.classList.toggle("dark-mode", dark);
    document.body.classList.toggle("dark", dark);
    document.body.classList.toggle("light-mode", !dark);

    document.documentElement.setAttribute(
        "data-theme",
        dark ? "dark" : "light"
    );

    // Save theme
    localStorage.setItem("theme", dark ? "dark" : "light");

    // Update theme button
    const themeButton = document.getElementById("theme-toggle");
    const moonIcon = document.getElementById("theme-icon");
    const sunIcon = document.getElementById("sun-icon");

    if (themeButton) {
        themeButton.setAttribute("aria-pressed", dark);
    }

    if (moonIcon) {
        moonIcon.style.display = dark ? "none" : "";
    }

    if (sunIcon) {
        sunIcon.style.display = dark ? "block" : "none";
    }
}


// Load saved theme
const savedTheme = localStorage.getItem("theme");
setTheme(savedTheme === "dark");


// Theme button
const themeButton = document.getElementById("theme-toggle");

if (themeButton) {
    themeButton.addEventListener("click", () => {

        const isDark = document.documentElement
            .getAttribute("data-theme") === "dark";

        setTheme(!isDark);
    });
}


// Sync theme if another tab changes it
window.addEventListener("storage", (event) => {

    if (event.key === "theme") {
        setTheme(event.newValue === "dark");
    }
});


// =====================================
// NAVBAR MENU
// =====================================

const menu = document.getElementById("nav-menu");
const menuToggle = document.getElementById("menu-toggle");

const searchWrap = document.getElementById("search-wrap");
const searchToggle = document.getElementById("search-toggle");

const input = document.getElementById("movie-search");
const results = document.getElementById("search-results");


// Open / Close menu
if (menuToggle && menu) {

    menuToggle.addEventListener("click", () => {

        if (searchWrap) {
            searchWrap.classList.remove("open");
        }

        menu.classList.toggle("open");
    });
}


// Open / Close search
if (searchToggle && searchWrap && input && menu) {

    searchToggle.addEventListener("click", () => {

        menu.classList.remove("open");
        searchWrap.classList.toggle("open");

        input.focus();
    });
}


// =====================================
// MOVIE SEARCH
// =====================================

let searchTimer;

function showMessage(message) {

    if (!results) return;

    results.innerHTML = "";

    results.append(
        make("li", "message", message)
    );
}


function showResults(list, searchText) {

    if (!results) return;

    results.innerHTML = "";

    if (!list || list.length === 0) {
        return showMessage("No movies found");
    }

    list.forEach((movie) => {

        const li = make("li", "");
        const link = make("a", "");

        link.href = `../HTML/movie-details.html?id=${movie.id}`;

        let poster = make("div", "no-poster");

        if (movie.posterUrl) {

            poster = make("img", "");
            poster.src = movie.posterUrl;
            poster.alt = movie.title || "Movie poster";
        }

        const info = make("div", "movie-info");
        const meta = make("div", "movie-meta");

        if (movie.durationMinutes) {
            meta.append(
                make("span", "", formatTime(movie.durationMinutes))
            );
        }

        meta.append(
            make("span", "", `★ ${movie.rating ?? "New"}`)
        );

        info.append(
            make("span", "movie-title", movie.title),
            meta
        );

        link.append(
            poster,
            info,
            make("i", "fa-solid fa-chevron-right")
        );

        li.append(link);
        results.append(li);
    });


    const li = make("li", "");

    const all = make(
        "a",
        "see-all",
        `See all results for "${searchText}" →`
    );

    all.href =
        `../HTML/movies.html?search=${encodeURIComponent(searchText)}`;

    li.append(all);
    results.append(li);
}


// Search input
if (input && results) {

    input.addEventListener("input", () => {

        clearTimeout(searchTimer);
        results.innerHTML = "";

        const searchText = input.value.trim();

        if (searchText.length < 1) return;

        searchTimer = setTimeout(async () => {

            try {

                const answer = await getMovies({
                    search: searchText,
                    limit: 5
                });

                if (searchText !== input.value.trim()) return;

                showResults(answer.data, searchText);

            } catch (error) {

                console.error("Search error:", error);
                showMessage("Something went wrong");

            }

        }, 300);
    });
}


// =====================================
// CLOSE MENU / SEARCH OUTSIDE NAVBAR
// =====================================

document.addEventListener("click", (event) => {

    if (!event.target.closest(".navbar")) {

        if (menu) {
            menu.classList.remove("open");
        }

        if (searchWrap) {
            searchWrap.classList.remove("open");
        }

        if (results) {
            results.innerHTML = "";
        }
    }
});

// =====================================
// CART COUNT
// =====================================

function updateCartCount() {

    const cartCount = document.getElementById("cart-count");

    if (!cartCount) return;

    const cart = getCart();

    const totalTickets = cart.reduce((total, item) => {
        return total + item.seats.length;
    }, 0);

    cartCount.textContent = totalTickets;

    cartCount.hidden = totalTickets === 0;
}

// Update cart count when page loads
updateCartCount();