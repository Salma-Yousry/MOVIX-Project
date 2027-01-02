const DB_URL = "../Data/movix_db.json";
let db;

const load = (key, fallback) => JSON.parse(localStorage.getItem(key)) ?? fallback;
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const day = (date = new Date()) => date.toLocaleDateString("en-CA"); // YYYY-MM-DD

async function getDB() {
  if (db) return db;
  const res = await fetch(DB_URL);
  if (!res.ok) throw new Error("Could not load data");
  const data = await res.json();
  // move showtime dates so the first day is always today
  const first = data.showtimes.map(s => s.date).sort()[0];
  const shift = Math.round((Date.parse(day()) - Date.parse(first)) / 86400000);
  data.showtimes.forEach(s => {
    s.date = new Date(Date.parse(s.date) + shift * 86400000).toISOString().slice(0, 10);
  });
  data.movies.forEach(m => { m.poster = m.posterUrl; m.backdrop = m.backdropUrl; });
  db = data;
  return db;
}

// ---------- Home & Movies ----------
// category: "All Films", a genre, a format or a language
async function getMovies({ search = "", category = "All Films", language, minRating = 0,
  status, sort = "popularity", page = 1, limit = 6 } = {}) {
  const list = (await getDB()).movies.filter(m =>
    (m.title.toLowerCase().includes(search.toLowerCase()) || (m.titleAr || "").includes(search)) &&
    (category === "All Films" || m.genres.includes(category) ||
      m.format === category || m.language === category) &&
    (!language || m.language === language) &&
    (!status || m.status === status) &&
    (m.rating || 0) >= minRating);
  const key = sort === "newest" ? "releaseDate" : sort; // popularity | rating | newest
  list.sort((a, b) => (b[key] > a[key]) - (b[key] < a[key]));
  return { total: list.length, pages: Math.ceil(list.length / limit),
    data: list.slice((page - 1) * limit, page * limit) };
}
const getMovie = async id => (await getDB()).movies.find(m => m.id === String(id));
const getBanners = async () => (await getDB()).banners;
const getCategories = async () => (await getDB()).categories;
const getOffers = async () => (await getDB()).offers.filter(o => o.active);
const getBranches = async () => (await getDB()).branches;

// ---------- Showtimes & Seats ----------
async function getShowtimes(movieId, { branchId, date } = {}) {
  return (await getDB()).showtimes.filter(s => s.movieId === String(movieId) &&
    (!branchId || s.branchId === String(branchId)) && (!date || s.date === date))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

async function findShow(showtimeId) {
  return (await getDB()).showtimes.find(s => s.id === String(showtimeId));
}

function allBookings() {
  const cancelled = load("cancelled", []);

  return [...db.bookings, ...load("bookings", [])].map(b => {
    const show = db.showtimes.find(s => s.id === b.showtimeId);

    const full = {
      date: show?.date ?? b.date,
      time: show?.time ?? b.time,
      movieId: show?.movieId ?? b.movieId,
      branchId: show?.branchId ?? b.branchId,
      hallId: show?.hallId ?? b.hallId,
      ...b
    };

    if (cancelled.includes(b.id)) {
      full.status = "cancelled";
    } else if (full.date < day()) {
      full.status = "completed";
    }

    return full;
  });
}
async function getSeats(showtimeId) {
  const show = await findShow(showtimeId);

  if (!show) {
    throw new Error("Showtime not found");
  }

  const hall = db.halls.find(h => h.id === show.hallId);

  if (!hall) {
    throw new Error("Hall not found");
  }

  const seatMap = db.seatMaps.find(
    x => x.showtimeId === show.id
  );

  const occupiedSeats = seatMap?.occupied ?? [];

  const bookedSeats = allBookings()
    .filter(b =>
      b.showtimeId === show.id &&
      b.status !== "cancelled"
    )
    .flatMap(b => b.seats || []);

  const taken = new Set([
    ...occupiedSeats,
    ...bookedSeats
  ]);

  return hall.rows.flatMap(row =>
    Array.from(
      { length: hall.seatsPerRow },
      (_, i) => {
        const id = row + (i + 1);

        return {
          id,
          row,
          number: i + 1,
          price: show.price,
          status: taken.has(id)
            ? "occupied"
            : "available"
        };
      }
    )
  );
}

// ---------- Cart ----------
// every account has its own cart, guests have none
const cartKey = () => {
    const user = load("currentUser", null);
    return user ? `cart_${user.id}` : null;
};
const getCart = () => cartKey() ? load(cartKey(), []).filter(c => c.date >= day()) : [];

const removeFromCart = index => {
    save(cartKey(), getCart().filter((_, i) => i !== index));
    updateCartCount();
};

const clearCart = () => {
    save(cartKey(), []);
    updateCartCount();
};

// adding the same showtime again replaces its seats
async function addToCart(showtimeId, seats) {
  if (!seats || !seats.length) {
    throw new Error("Choose at least one seat");
  }

  const show = await findShow(showtimeId);

  if (!show) {
    throw new Error("Showtime not found");
  }

  // Remove duplicate seat IDs
  const uniqueSeats = [...new Set(seats)];

  // Check seat availability
  const free = (await getSeats(showtimeId))
    .filter(s => s.status === "available")
    .map(s => s.id);

  const unavailable = uniqueSeats.filter(seat => !free.includes(seat));

  if (unavailable.length) {
    throw new Error(`These seats are not available: ${unavailable.join(", ")}`);
  }

  // Replace the old seats for the same showtime
  const cart = getCart().filter(
    c => !(c.showtimeId === show.id && c.date === show.date)
  );

  cart.push({
    showtimeId: show.id,
    movieId: show.movieId,
    branchId: show.branchId,
    hallId: show.hallId,
    date: show.date,
    time: show.time,
    format: show.format,
    price: show.price,
    seats: uniqueSeats
  });

  if (!cartKey()) throw new Error("Please sign in first");
  save(cartKey(), cart);
  updateCartCount()
}

function updateCartCount() {

    const badge = document.getElementById("cart-count");

    if (!badge) return;

    // one booking = one showtime, whatever the number of seats
    const total = getCart().length;

    badge.textContent = total;

    badge.hidden = total === 0;
}

// Update cart count when page loads
updateCartCount();


async function getTotals(code = "") {
  const { offers, settings } = await getDB();
  const cart = getCart();
  const sum = items => items.reduce((t, c) => t + c.price * c.seats.length, 0);
  const subtotal = sum(cart);
  const offer = offers.find(o => o.code === code.trim().toUpperCase() && o.active &&
    o.startDate <= day() && o.endDate >= day());
  const eligible = !offer ? [] : cart.filter(c =>
    c.seats.length >= offer.minSeats &&
    (!offer.formats.length || offer.formats.includes(c.format)) &&
    (!offer.eveningOnly || c.time >= settings.eveningStartsAt));
  const discount = offer ? Math.round(sum(eligible) * offer.discountPercent) / 100 : 0;
  const bookingFee = cart.length ? settings.bookingFee : 0;
  return { subtotal, discount, bookingFee, total: subtotal - discount + bookingFee,
    promoError: code && !discount ? "Code is invalid or does not apply" : "" };
}

// ---------- Auth (demo only) ----------
const allUsers = async () => [...(await getDB()).users, ...load("users", [])];
const currentUser = () => load("currentUser", null);
const logout = () => localStorage.removeItem("currentUser");

async function register(fullName, email, password) {
  email = email.trim().toLowerCase();
  if (!fullName.trim() || !email.includes("@") || password.length < 6)
    throw new Error("Please check your information");
  if ((await allUsers()).some(u => u.email === email)) throw new Error("Email already exists");
  const user = { id: String(Date.now()), fullName, email, password };
  save("users", [...load("users", []), user]);
  return user;
}

async function login(email, password) {
  const user = (await allUsers()).find(u =>
    u.email === email.trim().toLowerCase() && u.password === password);
  if (!user) throw new Error("Wrong email or password");
  save("currentUser", { id: user.id, fullName: user.fullName, email: user.email });
  return user;
}

// ---------- Checkout & My Tickets ----------
// paymentMethod: "card" or "cash". Never save card details.
async function checkout(customer, paymentMethod, code = "") {
  const user = currentUser();
  if (!user) throw new Error("Please sign in first");
  const cart = getCart();
  if (!cart.length) throw new Error("Cart is empty");
  for (const item of cart) {
    const seats = await getSeats(item.showtimeId);
    if (seats.some(s => item.seats.includes(s.id) && s.status === "occupied"))
      throw new Error("A seat was already booked");
  }
  const totals = await getTotals(code);
  const created = cart.map((item, i) => {
    const reference = "MVX-" + String(Date.now() + i).slice(-6);
    // discount and fee go on the first booking
    const extra = i === 0 ? totals.bookingFee - totals.discount : 0;
    return { ...item, id: reference, reference, qrCode: reference, userId: user.id,
      customer, paymentMethod, status: "upcoming",
      total: item.price * item.seats.length + extra, createdAt: new Date().toISOString() };
  });
  save("bookings", [...load("bookings", []), ...created]);
  clearCart();
  return created;
}

async function getMyBookings() {
  await getDB();
  const user = currentUser();
  return user ? allBookings().filter(b => b.userId === user.id) : [];
}
const getBooking = async id => (await getMyBookings()).find(b => b.id === String(id));
const cancelBooking = id => save("cancelled", [...load("cancelled", []), String(id)]);

// ---------- Favorites & Newsletter ----------
function toggleFavorite(movieId) {
  const list = load("favorites", []);
  const id = String(movieId);
  save("favorites", list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
}
function subscribe(email) {
  const list = load("subscribers", []);
  if (!email.includes("@")) throw new Error("Invalid email");
  if (list.includes(email)) throw new Error("Already subscribed");
  save("subscribers", [...list, email]);
}

const authBtn = document.getElementById("authBtn");

if (authBtn) {
  if (currentUser()) {
    authBtn.textContent = "Logout";
    authBtn.href = "#";
    authBtn.onclick = e => {
      e.preventDefault();
      logout();
      location.reload();
    };
  } else {
    const page = location.pathname.split("/").pop() + location.search;
    authBtn.href = `login.html?next=${encodeURIComponent(page)}`;
  }
}


window.addEventListener("storage", () => location.reload());
window.addEventListener("pageshow", e => {
  if (e.persisted) location.reload();
});