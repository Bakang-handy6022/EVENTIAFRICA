// EVENTIAFRICA — charge les événements et leurs billets depuis Supabase
const SUPABASE_URL = 'https://kezskzsnukjecsaormil.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_HE6EMjUldgLze8EskJtQSA_GbroGbg9'; // clé publique uniquement

(async function loadEvents() {
  const box = document.getElementById('eventCards');
  if (!box) return;
  const H = { apikey: SUPABASE_ANON_KEY };
  const _open = window.openEvent, _total = window.total;
  let real = null;
  const fcfa = (n) => Number(n).toLocaleString('fr-FR') + ' FCFA';

  function restore() {
    real = null;
    const r = document.getElementById('realTickets');
    if (r) r.remove();
    document.querySelectorAll('#details .ticketrow').forEach((x) => x.classList.remove('hidden'));
  }
  window.openEvent = function (n, p, pr) { restore(); _open(n, p, pr); };
  window.total = function () {
    return real ? real.t.reduce((s, t, i) => s + Number(t.price) * real.q[i], 0) : _total();
  };

  function openReal(ev, place, tickets) {
    restore();
    _open(ev.title || 'Événement', place, '');
    document.querySelectorAll('#details .ticketrow').forEach((x) => x.classList.add('hidden'));
    real = { t: tickets, q: tickets.map(() => 0) };
    const wrap = document.createElement('div');
    wrap.id = 'realTickets';
    if (!tickets.length) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = 'Les billets de cet événement ne sont pas encore disponibles.';
      wrap.appendChild(p);
    }
    tickets.forEach((t, i) => {
      const row = document.createElement('div'); row.className = 'ticketrow';
      const left = document.createElement('div');
      const nm = document.createElement('b'); nm.textContent = t.name;
      const mt = document.createElement('div'); mt.className = 'meta'; mt.textContent = t.quantity_total + ' places';
      left.append(nm, mt);
      const right = document.createElement('div'); right.className = 'qty';
      const pr = document.createElement('span'); pr.textContent = fcfa(Number(t.price));
      const minus = document.createElement('button'); minus.textContent = '−';
      const plus = document.createElement('button'); plus.textContent = '+';
      const cnt = document.createElement('b'); cnt.textContent = '0';
      minus.onclick = () => { real.q[i] = Math.max(0, real.q[i] - 1); cnt.textContent = real.q[i]; updateQty(); };
      plus.onclick = () => { real.q[i] = Math.min(10, t.quantity_total, real.q[i] + 1); cnt.textContent = real.q[i]; updateQty(); };
      right.append(pr, minus, cnt, plus);
      row.append(left, right);
      wrap.appendChild(row);
    });
    document.getElementById('total').before(wrap);
    updateQty();
  }

  try {
    const [er, tr] = await Promise.all([
      fetch(SUPABASE_URL + '/rest/v1/events?select=*&order=event_date.asc', { headers: H }),
      fetch(SUPABASE_URL + '/rest/v1/ticket_types?select=*&order=price.asc', { headers: H })
    ]);
    if (!er.ok) throw new Error('Erreur ' + er.status);
    const rows = await er.json();
    const tix = tr.ok ? await tr.json() : [];
    if (!rows.length) return; // rien de visible : on garde la démo

    box.innerHTML = '';
    const posters = ['one', 'two', 'three'];
    rows.forEach((ev, i) => {
      const place = [ev.city, ev.country].filter(Boolean).join(', ');
      const mine = tix.filter((t) => t.event_id === ev.id);
      let when = '';
      if (ev.event_date) {
        const d = new Date(ev.event_date);
        when = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) +
               ' • ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      }
      const card = document.createElement('article');
      card.className = 'card';
      card.dataset.search = ((ev.title || '') + ' ' + place).toLowerCase();
      const poster = document.createElement('div');
      poster.className = 'poster ' + posters[i % 3];
      poster.textContent = (ev.title || '').toUpperCase();
      const body = document.createElement('div');
      body.className = 'cardBody';
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = 'ÉVÉNEMENT';
      const h3 = document.createElement('h3'); h3.textContent = ev.title || 'Événement';
      const m1 = document.createElement('div'); m1.className = 'meta'; m1.textContent = '📍 ' + place;
      const m2 = document.createElement('div'); m2.className = 'meta'; m2.textContent = '📅 ' + when;
      body.append(tag, h3, m1, m2);
      if (mine.length) {
        const pc = document.createElement('div'); pc.className = 'price';
        pc.textContent = 'À partir de ' + fcfa(Math.min(...mine.map((t) => Number(t.price))));
        body.appendChild(pc);
      }
      const btn = document.createElement('button');
      btn.textContent = 'Voir les billets';
      btn.addEventListener('click', () => openReal(ev, place, mine));
      body.appendChild(btn);
      card.append(poster, body);
      box.appendChild(card);
    });
    const sub = document.querySelector('#events .sectionHead .muted');
    if (sub) sub.textContent = 'Événements publiés';
  } catch (e) {
    console.error('Chargement des événements impossible :', e);
  }
})();
