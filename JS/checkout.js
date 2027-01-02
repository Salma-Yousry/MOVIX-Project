(async () => {
  const $ = id => document.getElementById(id);
  const button = document.querySelector(".confirm-booking");
  const cardDetails = $("card-details");

  document.querySelectorAll('[name="payment"]').forEach(p => {
    p.onchange = () => { cardDetails.style.display = p.value === "card" ? "block" : "none"; };
  });

  const user = currentUser();
  if (!user) return; // auth.js already redirects

  const cart = getCart();
  if (!cart.length) { location.replace("cart.html"); return; }

  $("full-name").value = user.fullName;
  $("email").value = user.email;

  const { settings, halls } = await getDB();
  const code = localStorage.getItem("promo") || "";
  const totals = await getTotals(code);
  const money = n => new Intl.NumberFormat("en-US", { style: "currency", currency: settings.currency }).format(n);
  const movies = await Promise.all(cart.map(c => getMovie(c.movieId)));
  const count = cart.reduce((t, c) => t + c.seats.length, 0);

  $("booking-poster").src = movies[0].posterUrl;
  $("booking-title").textContent = movies.map(m => m.title).join(" + ");
  $("booking-showtime").textContent = cart.map(c =>
    `${c.date} · ${c.time} · ${halls.find(h => h.id === c.hallId).name}`).join(" | ");
  $("booking-seats").textContent = "Seats: " + cart.map(c => c.seats.join(", ")).join(" | ");
  $("ticket-count").textContent = `${count} × Tickets`;
  $("ticket-price").textContent = money(totals.subtotal);
  $("booking-fee").textContent = money(totals.bookingFee);
  if (totals.discount) {
    document.querySelector(".booking-price").insertAdjacentHTML("beforeend",
      `<div class="price-row"><p>Discount</p><span>−${money(totals.discount)}</span></div>`);
  }
  $("total-price").textContent = money(totals.total);
  button.textContent = `Confirm Booking · ${money(totals.total)}`;

  button.onclick = async () => {
    const fields = [$("full-name"), $("email"), $("phone")];
    if (!fields.every(f => f.value.trim() && f.reportValidity())) {
      fields.find(f => !f.value.trim())?.focus();
      return;
    }
    button.disabled = true;
    try {
      const customer = { fullName: $("full-name").value.trim(), email: $("email").value.trim(), phone: $("phone").value.trim() };
      const method = document.querySelector('[name="payment"]:checked').value;
      const created = await checkout(customer, method, code);
      localStorage.removeItem("promo");
      location.href = "confirmation.html?ref=" + created.map(b => b.reference).join(",");
    } catch (error) {
      alert(error.message);
      button.disabled = false;
    }
  };
})();