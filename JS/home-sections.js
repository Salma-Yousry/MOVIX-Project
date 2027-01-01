//=====Now Showing=========//
// all what we need from html
const cards = document.querySelectorAll(".movie-card");

async function showMovies () {
  try{ 
    const answer = await getMovies({status:"now_showing",sort:"rating",limit:"8"});
    
    for (let i = 0; i < answer.data.length; i++) {
    
        const movie = answer.data[i];  
        const card = cards[i];          

  // 1) img
       const image = card.querySelector(".movie-image img");
             image.src = movie.posterUrl;
             image.alt = movie.title;

  // 2) title & rating
       card.querySelector(".movie-rating").textContent = movie.rating + " ★";
       card.querySelector(".movie-details h3").textContent = movie.title;

  // 3) movie genres.duration.format

     let info = movie.genres[0] + " · " + movie.format;
     
     if (movie.durationMinutes) {
         info = movie.genres[0] + " · " + formatTime(movie.durationMinutes) + " · " + movie.format;
}

     card.querySelector(".movie-details span").textContent = info;

  // 5) Booking Btn //⚠️
     card.querySelector(".book-now").href = "../HTML/seats.html?movieId=" + movie.id;
}

    }catch(error){
        console.log(error)
    };
}
showMovies ();

//arrows 
const row = document.getElementById("movies-row");     // الصف اللي بيتسحب
const prev = document.getElementById("movies-prev");   // سهم الشمال
const next = document.getElementById("movies-next");   // سهم اليمين

next.addEventListener("click", function () {
  row.scrollBy({ left: row.clientWidth });
});


prev.addEventListener("click", function () {
  row.scrollBy({ left: -row.clientWidth });
});

// ========== Copy code ==========
const codeSpan = document.getElementById("offer-code");
const msg = document.getElementById("copied-msg");

codeSpan.addEventListener("click", function () {
  navigator.clipboard.writeText(codeSpan.textContent);   
  msg.hidden = false;                                   
  setTimeout(function () {
    msg.hidden = true;                                   
  }, 1500);                                              
});

// ========== Coming Soon ==========
// 1. 4 cards
const upcoming = document.querySelectorAll(".coming-card");

async function showUpcoming() {
  try {
  //get newest movies
    const answer = await getMovies({ status: "coming_soon", sort: "newest", limit: 4 });

    // arrange the newst dates from the nearst
    answer.data.reverse();

    // 
    for (let i = 0; i < answer.data.length; i++) {
      const movie = answer.data[i];   // movie
      const card = upcoming[i];       // its card

      // 5. imgs
      const image = card.querySelector("img");
      image.src = movie.posterUrl;
      image.alt = movie.title;

      // 6.date & 7wlo 
      const date = new Date(movie.releaseDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
      card.querySelector(".coming-info span").textContent = "Releasing · " + date;

      // title
      card.querySelector("h3").textContent = movie.title;

      // genres & time & director .. if any
      let info = movie.genres[0] + " · Directed by " + movie.director;
      if (movie.durationMinutes) {
        info = movie.genres[0] + " · " + formatTime(movie.durationMinutes) + " · Directed by " + movie.director;
      }
      card.querySelector("p").textContent = info;

      // link //⚠️
      card.querySelector(".preview-btn").href = "../HTML/movie-details.html?id=" + movie.id;
    }
  } catch (error) { console.log(error); }
}
showUpcoming();

// ========== Subscribe ==========
const emailForm = document.getElementById("subscribe-form");
const emailInput = document.getElementById("subscribe-email");
const emailNote = document.getElementById("subscribe-msg");

emailForm.addEventListener("submit", function (event) {
  event.preventDefault();                    // امنع الـ refresh

  try {
    subscribe(emailInput.value);       //from api.js      
    emailNote.textContent = "Thanks for subscribing!";
    emailInput.value = "";                   // فضي الخانة
  } catch (error) {
    emailNote.textContent = error.message;   //from api.js 
  }
});