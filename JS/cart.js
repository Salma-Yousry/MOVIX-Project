(async () => {
  var layout = document.querySelector('.cart-layout');
  var template = layout.querySelector('.cart-item');
  var $ = id => document.getElementById(id);

 

  var db;
  try { db = await getDB(); }
  catch (err) {
    console.error(err);
    layout.textContent = `${err.name}: ${err.message} | ${typeof DB_URL === 'undefined' ? 'api.js not loaded' : DB_URL}`;
    return;
  }

  // wrapper so several bookings stay in the first column
  var list = document.createElement('div');
  list.style.cssText = 'display:grid;gap:16px;align-content:start';
  template.replaceWith(list);

  var code = localStorage.getItem('promo') || '';
  $('promo').value = code;

  var money = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: db.settings.currency }).format(n);
  var when = c => {
    var d = new Date(`${c.date}T${c.time}`);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) +
      ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };
  var say = text => { $('promo-msg').textContent = text; };

  async function makeCard(item) {
    var movie = await getMovie(item.movieId);
    var hall = db.halls.find(h => h.id === item.hallId);
    var branch = db.branches.find(b => b.id === item.branchId);
    var free = (await getSeats(item.showtimeId))
      .filter(s => s.status === 'available' && !item.seats.includes(s.id));
    var lastRow = item.seats.at(-1)[0];
    var lastNum = Number(item.seats.at(-1).slice(1));
var next = free
  .filter(s => s.row === lastRow)
  .sort((a, b) => Math.abs(a.number - lastNum) - Math.abs(b.number - lastNum))[0] ?? free[0];

    var card = template.cloneNode(true);
    var q = id => card.querySelector('#' + id);

    q('poster').src = movie.posterUrl;
    q('poster').alt = movie.title + ' poster';
    q('title').textContent = `${movie.title} (${item.format})`;
    q('venue').innerText = `${branch.name} · ${hall.name}\n${when(item)}`;
    q('seats').textContent = 'Seats: ' + item.seats.join(', ');
    q('qty').textContent = item.seats.length;
    q('price').textContent = money(item.price * item.seats.length);
    q('minus').disabled = item.seats.length <= 1;
    q('plus').disabled = !next;

  var changeSeats = async seats => {
  try {
    await addToCart(item.showtimeId, seats);

    updateCartCount();

    await render();

  } catch (err) {
    say(err.message);
  }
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
    var cart = getCart().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    if (!cart.length) { layout.textContent = 'Your cart is empty.'; return; }

    list.replaceChildren(...await Promise.all(cart.map(makeCard)));

    var t = await getTotals(code);
    $('subtotal').textContent = money(t.subtotal);
    $('fee').textContent = money(t.bookingFee);
    $('discount').textContent = '−' + money(t.discount);
    $('total').textContent = money(t.total);
    say(code ? t.promoError || 'Code applied.' : '');
  }

  $('apply').onclick = async () => {
    code = $('promo').value.trim().toUpperCase();
  localStorage.setItem('promo', code);
    await render();
  };
var busy = false;

$('checkout').addEventListener('click', async function(e) {

    e.preventDefault();

    var user = currentUser();

    // لو اليوزر مش عامل Login
    if (!user) {

        window.location.href =
            'register.html?next=cart.html';

        return;
    }

    // لو عامل Login
    if (busy) return;

    busy = true;

    try {

        var created = await checkout(
            {
                fullName: user.fullName,
                email: user.email
            },
            'card',
            code
        );

        localStorage.removeItem('promo');

        window.location.href =
            'confirmation.html?ref=' +
            created.map(b => b.reference).join(',');

    } catch (err) {

        say(err.message);
        busy = false;

    }

});
  await render();
})();