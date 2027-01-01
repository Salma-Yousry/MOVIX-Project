(async () => {
  const list = document.getElementById('list');
  const message = document.getElementById('message');
  const tabs = document.querySelectorAll('.tab');
  const template = document.getElementById('card-template');

  const showMessage = text => {
    message.textContent = text;
    message.hidden = !text;
  };

  try {
    const db = await getDB();
    if (!currentUser()) {
      showMessage('Please sign in to see your tickets.');
      return;
    }

    const bookings = await getMyBookings();
    const stamp = b => `${b.date}T${b.time}`;
    const isPrevious = b => b.status === 'completed' || b.status === 'cancelled';

    const groups = {
      // nearest show first
      upcoming: bookings.filter(b => !isPrevious(b))
        .sort((a, b) => stamp(a).localeCompare(stamp(b))),
      // latest show first
      previous: bookings.filter(isPrevious)
        .sort((a, b) => stamp(b).localeCompare(stamp(a)))
    };

    const createCard = async booking => {
      const movie = await getMovie(booking.movieId);
      const hall = db.halls.find(h => h.id === booking.hallId);
      const branch = db.branches.find(b => b.id === booking.branchId);
      const at = new Date(stamp(booking));

      const card = template.content.cloneNode(true);
      const q = selector => card.querySelector(selector);

      q('.poster').src = movie.posterUrl;
      q('.poster').alt = `${movie.title} poster`;

      const status = isPrevious(booking) ? booking.status : 'confirmed';
      q('.badge').textContent = status[0].toUpperCase() + status.slice(1);
      q('.badge').classList.add(status);

      q('.ref').textContent = booking.reference;
      q('h2').textContent = `${movie.title} · ${hall.screen}`;

      const date = at.toLocaleDateString('en-US',
        { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
      const time = at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      q('.when').textContent = `${date} · ${time} · ${branch.name}`;
      q('.seats').textContent = `${hall.name} · Seats ${booking.seats.join(', ')}`;

      // a cancelled booking has no valid pass
      if (status === 'cancelled') q('.btn').remove();
      else q('.btn').href = `confirmation.html?ref=${encodeURIComponent(booking.reference)}`;

      return card;
    };

    const render = async name => {
      const cards = await Promise.all(groups[name].map(createCard));
      list.replaceChildren(...cards);
      tabs.forEach(t => t.setAttribute('aria-pressed', t.dataset.tab === name));
      showMessage(cards.length ? '' : `You have no ${name} bookings.`);
    };

    tabs.forEach(tab => {
      const name = tab.dataset.tab;
      const label = name[0].toUpperCase() + name.slice(1);
      tab.textContent = `${label} (${groups[name].length})`;
      tab.addEventListener('click', () => render(name));
    });

    await render('upcoming');
  } catch (err) {
    console.error(err);
    showMessage('Could not load your tickets. Refresh the page and try again.');
  }
})();