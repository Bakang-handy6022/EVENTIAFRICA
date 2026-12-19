// EVENTIAFRICA — événements, billets et réservations (Supabase)
const SUPABASE_URL = 'https://kezskzsnukjecsaormil.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_HE6EMjUldgLze8EskJtQSA_GbroGbg9'; // clé publique uniquement

(async function loadEvents() {
  const box = document.getElementById('eventCards');
  if (!box) return;
  const H = { apikey: SUPABASE_ANON_KEY };
  const HJ = { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' };
  const _open = window.openEvent, _total = window.total, _create = window.createTicket;
  const fcfa = (n) => Number(n).toLocaleString('fr-FR') + ' FCFA';
  const tp = document.getElementById('ticket');
  const orig = {};
  let real = null;

  function ticketPage(isReal) {
    if (!tp) return;
    const tag = tp.querySelector('.tag'), muted = tp.querySelector('p.muted'),
          qr = tp.querySelector('.qr'), meta = tp.querySelector('p.meta'), h1 = tp.querySelector('h1');
    if (!orig.t) { orig.t = tag.textContent; orig.m = muted.textContent; orig.h = h1.textContent; }
    const old = document.getElementById('realCodes');
    if (old) old.remove();
    if (isReal) {
      tag.textContent = 'RÉSERVATION ENREGISTRÉE';
      h1.textContent = 'Votre réservation est enregistrée !';
      muted.textContent = "Conservez ces codes. Le paiement sera confirmé avant l'événement.";
    } else {
      tag.textContent = orig.t; h1.textContent = orig.h; muted.textContent = orig.m;
    }
    qr.classList.toggle('hidden', isReal);
    meta.classList.toggle('hidden', isReal);
  }

  function restore() {
    real = null;
    const r = document.getElementById('realTickets');
    if (r) r.remove();
    document.querySelectorAll('#details .ticketrow').forEach((x) => x.classList.remove('hidden'));
    ticketPage(false);
  }

  window.openEvent = function (n, p, pr) { restore(); _open(n, p, pr); };
  window.total = function () {
    return real ? real.t.reduce((s, t, i) => s + Number(t.price) * real.q[i], 0) : _total();
  };

  function loadQR() {
    return new Promise((res, rej) => {
      if (window.QRCode) return res();
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  window.createTicket = async function () {
    if (!real) return _create();
    const n = document.getElementById('buyer').value.trim();
    const e = document.getElementById('email').value.trim();
    if (!n || !e || !e.includes('@')) { alert('Entrez votre nom et une adresse e-mail valide.'); return; }
    const items = real.t.map((t, i) => ({ ticket_type_id: t.id, qty: real.q[i] })).filter((x) => x.qty > 0);
    try {
      const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/reserve_tickets', {
        method: 'POST', headers: HJ,
        body: JSON.stringify({ p_event_id: real.eventId, p_name: n, p_email: e, p_items: items })
      });
      const j = await r.json();
      if (!r.ok) { alert(j.message || 'Réservation impossible.'); return; }
      items.forEach((x) => { const t = real.t.find((y) => y.id === x.ticket_type_id); if (t) t.remaining = Math.max(0, t.remaining - x.qty); });
      ticketPage(true);
      document.getElementById('ticketEvent').textContent = real.name;
      document.getElementById('ticketBuyer').textContent = n + ' • ' + e;
      document.getElementById('ticketRef').textContent = j.reference;
      const wrap = document.createElement('div');
      wrap.id = 'realCodes';
      const qrs = [];
      j.tickets.forEach((t) => {
        const d = document.createElement('div'); d.style.margin = '14px 0';
        const b = document.createElement('b'); b.textContent = t.type + ' — ' + t.code;
        const q = document.createElement('div');
        q.style.cssText = 'background:#fff;padding:10px;width:fit-content;margin:8px auto 0';
        d.append(b, q); wrap.appendChild(d); qrs.push([q, t.code]);
      });
      document.getElementById('ticketRef').after(wrap);
      show('ticket');
      loadQR().then(() => qrs.forEach(([q, c]) => new QRCode(q, { text: c, width: 150, height: 150 }))).catch(() => {});
    } catch (err) { alert('Erreur réseau, réessayez.'); }
  };

  function openReal(ev, place, tickets) {
    restore();
    _open(ev.title || 'Événement', place, '');
    document.querySelectorAll('#details .ticketrow').forEach((x) => x.classList.add('hidden'));
    real = { t: tickets, q: tickets.map(() => 0), eventId: ev.id, name: ev.title || 'Événement' };
    const wrap = document.createElement('div');
    wrap.id = 'realTickets';
    if (!tickets.length) {
      const p = document.createElement('p'); p.className = 'muted';
      p.textContent = 'Les billets de cet événement ne sont pas encore disponibles.';
      wrap.appendChild(p);
    }
    tickets.forEach((t, i) => {
      const row = document.createElement('div'); row.className = 'ticketrow';
      const left = document.createElement('div');
      const nm = document.createElement('b'); nm.textContent = t.name;
      const mt = document.createElement('div'); mt.className = 'meta';
      mt.textContent = t.remaining > 0 ? t.remaining + ' places' : 'Complet';
      left.append(nm, mt);
      const right = document.createElement('div'); right.className = 'qty';
      const pr = document.createElement('span'); pr.textContent = fcfa(t.price);
      const minus = document.createElement('button'); minus.textContent = '−';
      const plus = document.createElement('button'); plus.textContent = '+';
      const cnt = document.createElement('b'); cnt.textContent = '0';
      minus.onclick = () => { real.q[i] = Math.max(0, real.q[i] - 1); cnt.textContent = real.q[i]; updateQty(); };
      plus.onclick = () => { real.q[i] = Math.min(10, t.remaining, real.q[i] + 1); cnt.textContent = real.q[i]; updateQty(); };
      right.append(pr, minus, cnt, plus);
      row.append(left, right); wrap.appendChild(row);
    });
    document.getElementById('total').before(wrap);
    updateQty();
  }

  try {
    const [er, tr, sr] = await Promise.all([
      fetch(SUPABASE_URL + '/rest/v1/events?select=*&order=event_date.asc', { headers: H }),
      fetch(SUPABASE_URL + '/rest/v1/ticket_types?select=*&order=price.asc', { headers: H }),
      fetch(SUPABASE_URL + '/rest/v1/rpc/get_sold', { method: 'POST', headers: HJ, body: '{}' })
    ]);
    if (!er.ok) throw new Error('Erreur ' + er.status);
    const rows = await er.json();
    const tix = tr.ok ? await tr.json() : [];
    const sold = sr.ok ? await sr.json() : [];
    const soldMap = {};
    sold.forEach((s) => { soldMap[s.ticket_type_id] = Number(s.sold); });
    tix.forEach((t) => { t.remaining = Math.max(0, t.quantity_total - (soldMap[t.id] || 0)); });
    if (!rows.length) return;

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
      const body = document.createElement('div'); body.className = 'cardBody';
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
