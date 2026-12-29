(async () => {
  const layout = document.querySelector('.cart-layout');
  const template = layout.querySelector('.cart-item');
  const $ = id => document.getElementById(id);

  let db;
  try { db = await getDB(); }
  catch (err) {
    console.error(err);
    layout.textContent = `${err.name}: ${err.message} | ${typeof DB_URL === 'undefined' ? 'api.js not loaded' : DB_URL}`;
    return;
  }

  // wrapper so several bookings stay in the first column
  const list = document.createElement('div');
  list.style.cssText = 'display:grid;gap:16px;align-content:start';
  template.replaceWith(list);

  let code = sessionStorage.getItem('promo') || '';
  $('promo').value = code;

  const money = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: db.settings.currency }).format(n);
  const when = c => {
    const d = new Date(`${c.date}T${c.time}`);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) +
      ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };
  const say = text => { $('promo-msg').textContent = text; };

  async function makeCard(item) {
    const movie = await getMovie(item.movieId);
    const hall = db.halls.find(h => h.id === item.hallId);
    const branch = db.branches.find(b => b.id === item.branchId);
    const free = (await getSeats(item.showtimeId))
      .filter(s => s.status === 'available' && !item.seats.includes(s.id));
    const lastRow = item.seats.at(-1)[0];
    const next = free.find(s => s.row === lastRow) ?? free[0];

    const card = template.cloneNode(true);
    const q = id => card.querySelector('#' + id);

    q('poster').src = movie.posterUrl;
    q('poster').alt = movie.title + ' poster';
    q('title').textContent = `${movie.title} (${item.format})`;
    q('venue').innerText = `${branch.name} · ${hall.name}\n${when(item)}`;
    q('seats').textContent = 'Seats: ' + item.seats.join(', ');
    q('qty').textContent = item.seats.length;
    q('price').textContent = money(item.price * item.seats.length);
    q('minus').disabled = item.seats.length <= 1;
    q('plus').disabled = !next;

    const changeSeats = async seats => {
      try {
        await addToCart(item.showtimeId, seats);
        await render();
      } catch (err) { say(err.message); }
    };
    q('minus').onclick = () => changeSeats(item.seats.slice(0, -1));
    q('plus').onclick = () => changeSeats([...item.seats, next.id]);
    q('remove').onclick = async () => {
      removeFromCart(getCart().findIndex(c => c.showtimeId === item.showtimeId));
      await render();
    };

    card.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    return card;
  }

  async function render() {
    const cart = getCart().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    if (!cart.length) { layout.textContent = 'Your cart is empty.'; return; }

    list.replaceChildren(...await Promise.all(cart.map(makeCard)));

    const t = await getTotals(code);
    $('subtotal').textContent = money(t.subtotal);
    $('fee').textContent = money(t.bookingFee);
    $('discount').textContent = '−' + money(t.discount);
    $('total').textContent = money(t.total);
    say(code ? t.promoError || 'Code applied.' : '');
  }

  $('apply').onclick = async () => {
    code = $('promo').value.trim().toUpperCase();
    sessionStorage.setItem('promo', code);
    await render();
  };

  let busy = false;
  $('checkout').onclick = async e => {
    e.preventDefault();
    if (busy) return;
    busy = true;
    try {
      const user = currentUser();
      const created = await checkout(
        { fullName: user?.fullName, email: user?.email }, 'card', code);
      sessionStorage.removeItem('promo');
      location.href = 'confirmation.html?ref=' + created.map(b => b.reference).join(',');
    } catch (err) {
      say(err.message);
      busy = false;
    }
  };

  await render();
})();