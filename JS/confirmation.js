(async () => {
  const page = document.querySelector('.confirm-page');

  try {
    const db = await getDB();
    if (!currentUser()) { page.textContent = 'Please sign in to see your tickets.'; return; }

    const all = await getMyBookings();
    const ref = new URLSearchParams(location.search).get('ref');
    const bookings = ref
      ? all.filter(b => ref.split(',').includes(b.reference))
      : all.slice(-1);
    if (!bookings.length) { page.textContent = 'Booking not found.'; return; }

    const template = page.querySelector('.ticket');
    const actions = page.querySelector('.confirm-actions');
    const money = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: db.settings.currency }).format(n);

    for (const booking of bookings) {
      const movie = await getMovie(booking.movieId);
      const hall = db.halls.find(h => h.id === booking.hallId);
      const branch = db.branches.find(b => b.id === booking.branchId);
      const at = new Date(`${booking.date}T${booking.time}`);

      const ticket = template.cloneNode(true);
      const q = id => ticket.querySelector('#' + id);
      const set = (id, text) => { q(id).textContent = text; };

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

      const qr = qrcode(0, 'M');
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