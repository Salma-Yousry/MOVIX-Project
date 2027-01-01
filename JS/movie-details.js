async function getdata() {

    let result = await fetch(
 "../Data/movix_db.json"    );

    let dataa = await result.json();
    // الافلام
     let data=dataa.movies
// ال date
    let showtimes = dataa.showtimes;
    console.log(dataa);


    // اسم الفيلم الي هشتغل عليه

let params = new URLSearchParams(window.location.search);

// هاتلي قيمة الباراميتر اللي اسمه id من اللينك. 
let movieId = params.get("id");

let movie = data.find(function(film) {

    return film.id == movieId;

});
//  film.id  : id الي موجود في object
// movieId : id الي كان في االلينك

// let movie=data[17];
// title of film

let title  =document.getElementById("movie-title")
title.textContent=movie.title
// poster
let poster=document.getElementById("movie-poster")
    poster.src = movie.posterUrl;

let background=document.getElementById("back-ground-poster");

 background.src=movie.backdropUrl

// about film
let overview = document.querySelector(".movie-description");
overview.textContent = movie.overview;


// descriotion of film
let meta = document.getElementById("movie-meta");

meta.textContent = `${movie.genres.join("  ,  ")} · ${movie.durationMinutes} min · ${movie.year} · ${movie.language}`;



let actor1 = document.getElementById("first-actor")
if (movie.cast[0]) actor1.textContent = movie.cast[0].name

let actor2 = document.getElementById("second-actor")
if (movie.cast[1]) actor2.textContent = movie.cast[1].name

let actor3 = document.getElementById("third-actor")
if (movie.cast[2] !== undefined) {
    actor3.textContent = movie.cast[2].name;
}

// تاريخ العرض الي هنشتغل عليها
// هاتيلي عروض الفيلم ده، اللي لسه ميعادها مجاش أو النهارده
let today = new Date().toLocaleDateString("en-CA");

let movieShowtimes = showtimes.filter(function(show) {
    return show.movieId == movie.id && show.date >= today;
});


    console.log(movieShowtimes);

// رتبي العروض من الأقرب للأبعد
movieShowtimes.sort((a, b) =>
    a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
);

let dates = document.querySelectorAll('input[name="date"]');
let times = document.querySelectorAll('input[name="time"]');

for (let i = 0; i < 3; i++) {
    let show = movieShowtimes[i];
    let dateBox = document.getElementById("date" + (i + 1));
    let timeBox = document.getElementById("time" + (i + 1));
    let ticketBox = document.getElementById("tickt" + (i + 1));

    if (show) {
        dateBox.textContent = show.date;
        timeBox.textContent = show.time;
        ticketBox.textContent = `${show.format} - $${show.price}`;
    } else {
        dateBox.textContent = "no available date";
        timeBox.textContent = "-";
        ticketBox.textContent = "-";
        dates[i].disabled = true;   // مايتختارش
        times[i].disabled = true;
        dates[i].checked = false;
        times[i].checked = false;
    }
}


let trailerModal = document.getElementById("trailer-modal");
let trailerVideo = document.getElementById("trailer-video");

document.querySelector(".watch-trailer").onclick = function () {

    if (movie.trailerUrl)
     {
        trailerVideo.src = movie.trailerUrl.replace("watch?v=", "embed/");
        trailerModal.showModal();
    } 

else {  alert("Trailer not available");  }

};

document.getElementById("close-trailer").onclick = function ()
 { trailerModal.close();};


trailerModal.onclose = function () {
    trailerVideo.src = "";
};



// // save in local storage

// كل تاريخ مربوط بالميعاد اللي في نفس ترتيبه
for (let i = 0; i < 3; i++) {
    dates[i].onchange = function () { times[i].checked = true; };
    times[i].onchange = function () { dates[i].checked = true; };
}

// حفظ العرض المختار في local storage
document.getElementById("continue-booking").onclick = function () {

    for (let i = 0; i < 3; i++) {

        if (times[i].checked && movieShowtimes[i]) {

            const selectedShow = movieShowtimes[i];

            // Send real movie ID and showtime ID
            const url = `seats.html?movieId=${encodeURIComponent(movie.id)}&showtimeId=${encodeURIComponent(selectedShow.id)}`;

            window.location.href = url;

            return;
        }
    }

showToast("Choose your date");

};


} // قفلة فانكشن getdata

getdata();



// dark mode



// boock ticket button
document.querySelector(".book-tickets").onclick = function () 
{
    document.querySelector(".Select-Cinema").scrollIntoView
({ behavior: "smooth"});

};
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}