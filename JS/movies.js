async function getmovies() {

    let response = await fetch("../Data/movix_db.json");

    let ress = await response.json();

    let movies = ress.movies;


    // مسك العناصر من HTML

    let genreSelect = document.getElementById("genre");

    let languageSelect = document.getElementById("language");

    let sortSelect = document.getElementById("sort");

    let searchInput = document.querySelector(".title-search input");
// الكاردات بتاعت الصور
    let moviesContainer = document.getElementById("movies-container");

    let pagination = document.getElementById("pagination");


    // All Genres
    let genres = [...new Set(movies.flatMap(movie => movie.genres))];

    genres.forEach(function(genre) {

   genreSelect.innerHTML += `<option value="${genre}">${genre}</option>`;

    });


    // All Languages

    let languages = [...new Set(movies.map(movie => movie.language))];

    languages.forEach(function(language) {

        languageSelect.innerHTML += `<option value="${language}">${language}</option>`;

    });


    // Pagination Variables

    let currentPage = 1;

    let moviesPerPage = 6;

    let filteredMovies = [...movies];


    // Search + Filter + Sort
// خزنا اختيارات المستخدم 
    function filterMovies() {

        let selectedGenre = genreSelect.value;

        let selectedLanguage = languageSelect.value;

        let selectedSort = sortSelect.value;

        let searchValue = searchInput.value.toLowerCase().trim();


        // Filter

        filteredMovies = movies.filter(function(movie) {

            return (

                movie.title.toLowerCase().includes(searchValue)

                &&

                (selectedGenre === "all" ||
                movie.genres.includes(selectedGenre))

                &&

                (selectedLanguage === "all" ||
                movie.language === selectedLanguage)

            );

        });


        // Sort

        if (selectedSort === "popularity") {

            filteredMovies.sort((a, b) => b.popularity - a.popularity);

        } else if (selectedSort === "rating") {

            filteredMovies.sort((a, b) => b.rating - a.rating);

        } else if (selectedSort === "newest") {

            filteredMovies.sort((a, b) =>
                new Date(b.releaseDate) - new Date(a.releaseDate)
            );

        }


        currentPage = 1;

        displayMovies();

        displayPagination();

    }


    // Display Movies
// هيتعرض 6 بس في الصفحة الواحدة
    function displayMovies() {

        moviesContainer.innerHTML = "";

        let start = (currentPage - 1) * moviesPerPage;

        let end = start + moviesPerPage;

        let pageMovies = filteredMovies.slice(start, end);

// هل الـ Array اللي هعرض منها الأفلام فاضية
        if (pageMovies.length === 0) 
 { moviesContainer.innerHTML = ` <p class="text-center">No movies found</p> `; return;}


        pageMovies.forEach(function(movie) {

            moviesContainer.innerHTML += `

            <div class="col-12 col-md-6 col-lg-4">

                <div class="movie-card">
                    <div class="movie-image">

               <img src="${movie.posterUrl}" alt="${movie.title}" loading="lazy">
                        <span class="movie-rating">
                            ${movie.rating} ★
                        </span>

                        <span class="movie-format">
                            ${movie.format}
                        </span>

                    </div>

                    <div class="movie-info">

                        <h5>${movie.title}</h5>

                        <p>
                            ${movie.genres[0]} ·
                            ${movie.language} ·
                            ${movie.durationMinutes} min ·
                            ${movie.year}
                        </p>

                        <div class="movie-buttons">

                            <a class="movie-book-btn"
                               href="seats.html?id=${movie.id}">
                                Book Now
                            </a>

                            <a class="movie-details-btn"
                               href="movie-details.html?id=${movie.id}">
                                Details
                            </a>

                        </div>

                    </div>

                </div>

            </div>

            `;

        });

    }


    // Display Pagination

    function displayPagination() {

        pagination.innerHTML = "";

        let totalPages = Math.ceil(
            filteredMovies.length / moviesPerPage);


        for (let i = 1; i <= totalPages; i++) {

            let li = document.createElement("li");

            li.className = "page-item";

            if (i === currentPage) {

                li.classList.add("active");

            }

            let button = document.createElement("button");

            button.className = "page-link";

            button.textContent = i;

            button.onclick = function() {

                currentPage = i;

                displayMovies();

                displayPagination();

            };

            li.appendChild(button);

            pagination.appendChild(li);

        }

    }


    // Events

    genreSelect.addEventListener("change", filterMovies);

    languageSelect.addEventListener("change", filterMovies);

    sortSelect.addEventListener("change", filterMovies);

    searchInput.addEventListener("input", filterMovies);


    // First Display

    filterMovies();

}

getmovies();
// light mode

let darkLight = document.querySelector(".dark-light");

if (localStorage.getItem("theme") === "dark") {
    document.body.classList.remove("light-mode");
} else {
    document.body.classList.add("light-mode");
}

darkLight.addEventListener("click", function() {

    document.body.classList.toggle("light-mode");

    if (document.body.classList.contains("light-mode")) {
        localStorage.setItem("theme", "light");
    } else {
        localStorage.setItem("theme", "dark");
    }

});