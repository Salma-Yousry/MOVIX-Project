// =====================================
// MOVIX - Seats Booking
// =====================================

// 1. Get HTML elements
const branchSelect = document.getElementById("branch");
const dateSelect = document.getElementById("date");
const timeSelect = document.getElementById("time");

const seatsContainer = document.getElementById("seats");
const countElement = document.getElementById("count");

const minusButton = document.getElementById("minus");
const plusButton = document.getElementById("plus");
const continueButton = document.getElementById("continue");

const posterElement = document.getElementById("poster");
const titleElement = document.getElementById("title");
const infoElement = document.getElementById("info");
const screenNameElement = document.getElementById("screenName");

const chosenElement = document.getElementById("chosen");
const priceLineElement = document.getElementById("priceLine");
const totalElement = document.getElementById("total");


// 2. Get information from URL
const params = new URLSearchParams(window.location.search);

let movieId = params.get("movieId");
const initialShowtimeId = params.get("showtimeId");


// 3. Variables
let movie;
let showtimes = [];
let currentShow = null;

let selectedSeats = [];
let ticketCount = 2;

// Temporary testing
let testShowtimeId = null;

// 4. Format price
function formatPrice(price) {
  return "$" + Number(price).toFixed(2);
}


// 5. Format date
function formatDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}


// 6. Display movie information
function displayMovie() {
  titleElement.textContent = movie.title;

  posterElement.src = movie.poster;
  posterElement.alt = movie.title;

  infoElement.textContent =
    `${formatDate(currentShow.date)} - ${currentShow.time} - ${currentShow.format}`;

  screenNameElement.textContent =
    currentShow.format.toUpperCase() + " SCREEN";
}


// 7. Load branches
async function loadBranches() {
  const branches = await getBranches();

  branchSelect.innerHTML = "";

  branches.forEach(branch => {
    const option = document.createElement("option");

    option.value = branch.id;
    option.textContent = branch.name;

    branchSelect.appendChild(option);
  });
}


// 8. Load showtimes for selected branch
async function loadDates() {
  const branchId = branchSelect.value;

  showtimes = await getShowtimes(movieId, { branchId });

  dateSelect.innerHTML = "";

  const dates = [...new Set(showtimes.map(show => show.date))];

  dates.forEach(date => {
    const option = document.createElement("option");

    option.value = date;
    option.textContent = formatDate(date);

    dateSelect.appendChild(option);
  });

  if (!dates.length) {
    timeSelect.innerHTML = "";
    currentShow = null;
    seatsContainer.innerHTML = "No showtimes available.";
    chosenElement.textContent = "-";
    totalElement.textContent = "$0.00";
    return;
  }

  const preferredId = initialShowtimeId || testShowtimeId;

const preferredShow = preferredId
  ? showtimes.find(show => show.id === preferredId)
  : null;

  dateSelect.value = preferredShow
    ? preferredShow.date
    : dates[0];

  await loadTimes(preferredShow?.id);
}


// 9. Load showtimes for selected date
async function loadTimes(preferredShowId = null) {
  const selectedDate = dateSelect.value;

  const filteredShows = showtimes.filter(show =>
    show.date === selectedDate
  );

  timeSelect.innerHTML = "";

  filteredShows.forEach(show => {
    const option = document.createElement("option");

    option.value = show.id;
    option.textContent = `${show.time} (${show.format})`;

    timeSelect.appendChild(option);
  });

  if (!filteredShows.length) return;

  const preferredShow = filteredShows.find(show =>
    show.id === preferredShowId
  );

  timeSelect.value = preferredShow
    ? preferredShow.id
    : filteredShows[0].id;

  await loadSeats();
}


// 10. Load selected show and seats
async function loadSeats() {
  const showtimeId = timeSelect.value;

  currentShow = await findShow(showtimeId);

  if (!currentShow) return;

  selectedSeats = [];

  displayMovie();

  const seats = await getSeats(showtimeId);

  renderSeats(seats);

  updateSummary();
}


// 11. Draw seats
function renderSeats(seats) {
  seatsContainer.innerHTML = "";

  const rows = {};

  seats.forEach(seat => {
    if (!rows[seat.row]) {
      rows[seat.row] = [];
    }

    rows[seat.row].push(seat);
  });

  Object.keys(rows).forEach(rowName => {
    const rowElement = document.createElement("div");
    rowElement.className = "row";

    // Row letter
    const label = document.createElement("b");
    label.textContent = rowName;

    rowElement.appendChild(label);

    rows[rowName].forEach(seat => {
      const button = document.createElement("button");

      button.type = "button";
      button.textContent = seat.number;
      button.className = "seat";

      button.title = seat.id;

      if (seat.status === "occupied") {
        button.classList.add("occupied");
        button.disabled = true;
      } else {
        button.addEventListener("click", () => {
          toggleSeat(seat.id, button);
        });
      }

      // Add aisle after seat number 5
      if (seat.number === 5) {
        button.classList.add("aisle");
      }

      rowElement.appendChild(button);
    });

    seatsContainer.appendChild(rowElement);
  });
}


// 12. Select / unselect seats
function toggleSeat(seatId, button) {
  if (selectedSeats.includes(seatId)) {
    selectedSeats = selectedSeats.filter(id => id !== seatId);

    button.classList.remove("selected");
  } else {
   if (selectedSeats.length >= ticketCount) {
  showToast(
    `You can select only ${ticketCount} seats.`,
    "warning"
  );
  return;
}

    selectedSeats.push(seatId);

    button.classList.add("selected");
  }

  updateSummary();
}


// 13. Update booking summary
function updateSummary() {
  chosenElement.textContent =
    selectedSeats.length ? selectedSeats.join(", ") : "-";

  const price = currentShow ? currentShow.price : 0;

  const subtotal = price * selectedSeats.length;

  priceLineElement.textContent =
    `Ticket Price (${selectedSeats.length} x ${formatPrice(price)})`;

  totalElement.textContent = formatPrice(subtotal);

  countElement.textContent = ticketCount;
}


// 14. Change ticket count
function changeTicketCount(value) {
  ticketCount = Math.max(1, Math.min(10, value));

  // Keep selected seats within the new ticket count
  if (selectedSeats.length > ticketCount) {
    selectedSeats = selectedSeats.slice(0, ticketCount);
    renderCurrentSeats();
  }

  updateSummary();
}


// Re-render seats after changing ticket count
async function renderCurrentSeats() {
  if (!currentShow) return;

  const seats = await getSeats(currentShow.id);
  renderSeats(seats);

  // Restore selected seats
  document.querySelectorAll(".seat").forEach(button => {
    if (selectedSeats.includes(button.title)) {
      button.classList.add("selected");
    }
  });
}


// 15. Buttons events
plusButton.addEventListener("click", () => {
  changeTicketCount(ticketCount + 1);
});

minusButton.addEventListener("click", () => {
  changeTicketCount(ticketCount - 1);
});


// 16. Filters events
branchSelect.addEventListener("change", async () => {
  selectedSeats = [];
  await loadDates();
});

dateSelect.addEventListener("change", async () => {
  selectedSeats = [];
  await loadTimes();
});

timeSelect.addEventListener("change", async () => {
  await loadSeats();
});


// 17. Continue to Cart
continueButton.addEventListener("click", async () => {
  try {

    if (!currentShow) {
      throw new Error("Please select a showtime.");
    }

    if (selectedSeats.length !== ticketCount) {
      throw new Error(`Please select ${ticketCount} seats.`);
    }

    // Save booking data
    await addToCart(currentShow.id, selectedSeats);

    console.log("my cartdata",getCart());
    
    // Show success message and wait 3 seconds
    await showToast(
      "Success! Your seats have been added to cart",
      "success",
      2000
    );

    // Navigate to Cart page
    window.location.href = "../HTML/cart.html";

  } catch (error) {

    showToast(error.message, "error");

  }
});


// 18. Initialize page
async function initSeatsPage() {
  try {

    // Temporary movie selection for testing
    if (!movieId && !initialShowtimeId) {

      const data = await getDB();

      const firstShow = data.showtimes[0];

      if (!firstShow) {
        throw new Error("No showtimes found.");
      }

      movieId = firstShow.movieId;
      testShowtimeId = firstShow.id;
    }

    // Get movie ID from showtime if needed
    if (!movieId && initialShowtimeId) {

      const show = await findShow(initialShowtimeId);

      if (show) {
        movieId = show.movieId;
      }
    }

    if (!movieId) {
      throw new Error("Movie ID is missing.");
    }

    movie = await getMovie(movieId);

    if (!movie) {
      throw new Error("Movie not found.");
    }

    await loadBranches();

    // Select the branch of our test show
    if (testShowtimeId) {
      const testShow = await findShow(testShowtimeId);
      branchSelect.value = testShow.branchId;
    }

    await loadDates();

    changeTicketCount(2);

  } catch (error) {

    console.error(error);
    alert(error.message);

  }
}


// Start the application
initSeatsPage();


function showToast(message, type = "success", duration = 3000) {

  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.className = `toast show ${type}`;

  return new Promise(resolve => {
    setTimeout(() => {
      toast.className = "toast";
      resolve();
    }, duration);
  });
}
const themeButton = document.getElementById("themeToggle");

// Load saved theme
let savedTheme = localStorage.getItem("movixTheme") || "light";

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);

  themeButton.textContent =
    theme === "dark" ? "☀️" : "🌙";

  localStorage.setItem("movixTheme", theme);
}

// Apply theme when page loads
applyTheme(savedTheme);

// Toggle theme
themeButton.addEventListener("click", () => {
  const currentTheme =
    document.documentElement.getAttribute("data-theme");

  const newTheme =
    currentTheme === "dark" ? "light" : "dark";

  applyTheme(newTheme);
});