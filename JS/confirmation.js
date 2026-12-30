(async () => {
  var page = document.querySelector('.confirm-page');

  try {
    var db = await getDB();
    if (!currentUser()) { page.textContent = 'Please sign in to see your tickets.'; return; }

    var all = await getMyBookings();
    var ref = new URLSearchParams(location.search).get('ref');
    var bookings = ref
      ? all.filter(b => ref.split(',').includes(b.reference))
      : all.slice(-1);
    if (!bookings.length) { page.textContent = 'Booking not found.'; return; }

    var template = page.querySelector('.ticket');
    var actions = page.querySelector('.confirm-actions');
    var money = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: db.settings.currency }).format(n);

    for (var booking of bookings) {
      var movie = await getMovie(booking.movieId);
      var hall = db.halls.find(h => h.id === booking.hallId);
      var branch = db.branches.find(b => b.id === booking.branchId);
      var at = new Date(`${booking.date}T${booking.time}`);

      var ticket = template.cloneNode(true);
      var q = id => ticket.querySelector('#' + id);
      var set = (id, text) => { q(id).textContent = text; };

      q('poster').src = movie.posterUrl;
      q('poster').alt = movie.title + ' poster';
      set('tag', `ADMIT ${booking.seats.length} · ${hall.screen.toUpperCase()}`);
      set('title', movie.title);
      set('branch', branch.name);
      set('date', at.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
      set('time', at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
      set('hall', `${hall.name} (${hall.screen})`);
      set('seats', booking.seats.join(', '));
      set('total', money(booking.total));
      set('code', `${booking.reference}-${booking.seats.join('')}`);
      set('gate', `Scan at ${hall.name} Gate`);

      var qr = qrcode(0, 'M');
      qr.addData(`MOVIX|${booking.reference}|${booking.showtimeId}|${booking.seats.join(',')}`);
      qr.make();
      q('qr').outerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
      ticket.querySelector('.ticket-qr svg').setAttribute('aria-label', 'Ticket QR code');

      ticket.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      actions.before(ticket);
    }

    template.remove();
    document.getElementById('booking-id').textContent =
      'Booking ID: ' + bookings.map(b => b.reference).join(', ');
  } catch (err) {
    console.error(err);
    page.textContent = `${err.name}: ${err.message} | ${typeof DB_URL === 'undefined' ? 'api.js not loaded' : DB_URL}`;
  }
})();