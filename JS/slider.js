//helpers to access html elements by their id
const el = (id) => document.getElementById(id);

//stores all sliders , current slide index , autoplay timer
let slides = [];   
let current = 0;   
let slideTimer;    

// prepare function to : (write text in html) & hide it when no text
function setText(id, text) {
  el(id).textContent = text || "";
  el(id).hidden = !text;
}

//  prepare function to (show) : (Showsslide Function (show slide with all its content)
// take the current index to calc the next index to sure we are in loop
//get the banners&movies data for the current slide
// get the img form banner or use movie img 
//(? means to skip it when is is no data but not to get an errir)
//show img if availible ,otherwise hide it
function showSlide(index) {
  current = (index + slides.length) % slides.length;
  
  const { banner, movie } = slides[current];
  const image = banner.imageUrl || movie?.backdrop;
  el("hero-image").hidden = !image;
  if (image) el("hero-image").src = image;
  el("hero-image").alt = banner.title || "";

  
   //show badge
  //show meta (genres 2 only,duration but using formate,rating & use template literal to add (/10))
  //use filter boolean to check if all ture get all if one false ignore it
  //join(" & ") or join(" . ").. convert the obj to string and split with (& or .)
  setText("hero-badge", banner.badge);
  setText("hero-meta", [
    movie?.genres?.slice(0, 2).join(" & "),
    movie?.durationMinutes && formatTime(movie.durationMinutes),
    movie?.rating && `${movie.rating}/10`
  ].filter(Boolean).join(" · "));
  
   //show title from banner ir movies
   //show descri from banner ir movies
  setText("hero-title", banner.title || movie?.title);
  setText("hero-description", banner.description || movie?.overview);

  // Connect the booking & details btn to their pages using movie id
  //⚠️ agree with asel & alaa
  el("hero-book").href = `../HTML/seats.html?movieId=${banner.movieId}`;
  el("hero-details").href = `../HTML/movie-details.html?id=${banner.movieId}`;

// 1. we accessed ids childrens&... this converedted it into array
//2 loop in that array using ( dot & i)
//3. orders : toggel ( lwdescri i = current index give it the class active)
  [...el("hero-indicators").children].forEach((dot, i) => {
    dot.classList.toggle("active", i === current);
  });
}

//  prepare function to : (autoplay)
function restartTimer() {
  clearInterval(slideTimer);
  if (slides.length > 1) slideTimer = setInterval(() => showSlide(current + 1), 5000);
}

// prepare function to : (move)
function goTo(index) {
  showSlide(index);
  restartTimer();
}
// prepare function to : ( data async)
async function startHero() {
  try {
    const banners = await getBanners();
    if (banners.length === 0) throw new Error("No banners");

   
    slides = await Promise.all(banners.map(async (banner) => ({
      banner,
      movie: await getMovie(banner.movieId)
    })));

     //  prepare moves btn
    slides.forEach((slide, i) => {
      const dot = make("button", "");
      dot.type = "button";
      dot.ariaLabel = `Slide ${i + 1}`;
      dot.addEventListener("click", () => goTo(i));
      el("hero-indicators").append(dot);
    });

     //  show btn 
    el("hero-buttons").hidden = false;
    el("hero-controls").hidden = slides.length < 2;
    
    //start execution
    goTo(0);
  } catch (error) {
    console.log(error);
    setText("hero-title", "Movies are not available right now");
    el("hero-image").hidden = true;
  }
}

el("hero-prev").addEventListener("click", () => goTo(current - 1));
el("hero-next").addEventListener("click", () => goTo(current + 1));
startHero();
