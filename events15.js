// EVENTIAFRICA — événements, billets et réservations (Supabase)
const SUPABASE_URL = 'https://kezskzsnukjecsaormil.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_HE6EMjUldgLze8EskJtQSA_GbroGbg9'; // clé publique uniquement

(async function loadEvents() {
  const box = document.getElementById('eventCards');
  if (!box) return;
  box.innerHTML = '<p class="muted" style="grid-column:1/-1">Chargement des événements…</p>';
  const H = { apikey: SUPABASE_ANON_KEY };
  const HJ = { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' };
  const _open = window.openEvent, _total = window.total, _create = window.createTicket, _showCheckout = window.showCheckout;
  const fcfa = (n) => Number(n).toLocaleString('fr-FR') + ' FCFA';
  const okImg = (u) => u && u.startsWith(SUPABASE_URL + '/storage/v1/object/public/event-images/') && !/['")\s]/.test(u);
  function digitsOnly(el) {
    if (!el) return;
    el.setAttribute('inputmode', 'numeric');
    el.setAttribute('autocomplete', 'off');
    el.addEventListener('keypress', (e) => {
      if (e.key && e.key.length === 1 && !/[0-9]/.test(e.key) && !e.ctrlKey && !e.metaKey) e.preventDefault();
    });
    el.addEventListener('input', () => {
      const v = el.value.replace(/\D/g, '');
      if (v !== el.value) el.value = v;
    });
  }

  // ----- Catégories -----
  const CATS = { concert: 'Concert', conference: 'Conférence', sport: 'Sport', festival: 'Festival', spectacle: 'Spectacle', culture: 'Culture', autre: 'Autre' };
  let activeCat = null;

  window.filterEvents = function () {
    const q = ((document.getElementById('search') || {}).value || '').toLowerCase().trim();
    let count = 0;
    document.querySelectorAll('#eventCards .card').forEach((c) => {
      const okQ = !q || (c.dataset.search || '').includes(q) || c.innerText.toLowerCase().includes(q);
      const okC = !activeCat || c.dataset.cat === activeCat;
      const ok = okQ && okC;
      c.style.display = ok ? '' : 'none';
      if (ok) count++;
    });
    const nr = document.getElementById('noResults');
    if (nr) nr.classList.toggle('hidden', count > 0);
    const sub = document.querySelector('#events .sectionHead .muted');
    if (sub) sub.textContent = activeCat ? 'Catégorie : ' + CATS[activeCat] + ' — touchez à nouveau pour tout voir' : 'Événements publiés';
  };

  function setupTiles(rows) {
    const keyOf = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const tiles = [...document.querySelectorAll('#home .cats .cat')];
    const paint = () => tiles.forEach((t) => { t.style.borderColor = t.dataset.catkey === activeCat ? '#f5b82e' : ''; });
    tiles.forEach((tile) => {
      const span = tile.querySelector('span');
      if (!span) return;
      if (!tile.dataset.label) tile.dataset.label = span.textContent.trim();
      const k = keyOf(tile.dataset.label);
      const cat = Object.keys(CATS).find((c) => c !== 'autre' && k.startsWith(c));
      if (!cat) return;
      tile.dataset.catkey = cat;
      const n = rows.filter((r) => (r.category || 'autre') === cat).length;
      span.textContent = tile.dataset.label + ' (' + n + ')';
      tile.style.cursor = 'pointer';
      tile.onclick = () => {
        activeCat = activeCat === cat ? null : cat;
        paint();
        window.filterEvents();
        const ev = document.getElementById('events');
        if (ev) ev.scrollIntoView({ behavior: 'smooth' });
      };
    });
  }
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
      tag.textContent = 'PAIEMENT CONFIRMÉ';
      h1.textContent = 'Paiement confirmé !';
      muted.textContent = "Conservez ces codes : ils vous serviront à l'entrée.";
    } else {
      tag.textContent = orig.t; h1.textContent = orig.h; muted.textContent = orig.m;
    }
    qr.classList.toggle('hidden', isReal);
    meta.classList.toggle('hidden', isReal);
  }


  const cp = document.getElementById('checkout');
  const origCk = {};
  function checkoutMode(isReal) {
    if (!cp) return;
    const sel = cp.querySelector('select'), selRow = sel.closest('.formrow');
    const lab = selRow.querySelector('label'), h1 = cp.querySelector('h1');
    const note = cp.querySelector('p.muted'), btn = cp.querySelector('button[onclick="createTicket()"]');
    if (!origCk.h) { origCk.h = h1.textContent; origCk.n = note.textContent; origCk.b = btn.textContent; origCk.s = sel.innerHTML; origCk.l = lab.textContent; }
    const ph = document.getElementById('payPhoneRow'); if (ph) ph.remove();
    const st = document.getElementById('payStatus'); if (st) st.remove();
    btn.disabled = false;
    if (isReal) {
      h1.textContent = 'Paiement';
      note.textContent = 'Vous recevrez une demande de paiement sur votre téléphone : validez-la avec votre code secret.';
      btn.textContent = 'Payer';
      lab.textContent = 'Moyen de paiement';
      sel.innerHTML = '<option value="cm.orange">Orange Money</option><option value="cm.mtn">MTN Mobile Money</option>';
      const row = document.createElement('div');
      row.className = 'formrow'; row.id = 'payPhoneRow';
      row.innerHTML = '<label>Numéro Mobile Money (9 chiffres)</label><input id="payPhone" type="text" inputmode="numeric" maxlength="9" placeholder="6XXXXXXXX">';
      selRow.after(row);
      digitsOnly(row.querySelector('input'));
    } else {
      h1.textContent = origCk.h; note.textContent = origCk.n; btn.textContent = origCk.b;
      lab.textContent = origCk.l; sel.innerHTML = origCk.s;
    }
  }
  function payMsg(text, color) {
    let st = document.getElementById('payStatus');
    if (!st) {
      st = document.createElement('p'); st.id = 'payStatus'; st.style.marginTop = '12px';
      cp.querySelector('button[onclick="createTicket()"]').after(st);
    }
    st.textContent = text; st.style.color = color || '';
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function payCall(body) {
    const r = await fetch(SUPABASE_URL + '/functions/v1/pay', { method: 'POST', headers: HJ, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Erreur ' + r.status);
    return j;
  }

  function restore() {
    real = null;
    const im0 = document.getElementById('evImage');
    if (im0) im0.remove();
    const r = document.getElementById('realTickets');
    if (r) r.remove();
    document.querySelectorAll('#details .ticketrow').forEach((x) => x.classList.remove('hidden'));
    ticketPage(false);
    checkoutMode(false);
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

  function showTickets(j, n, e) {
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
  }

  window.showCheckout = function () {
    _showCheckout();
    if (real && window.total() > 0) {
      document.getElementById('checkoutTotal').textContent = 'Total à payer : ' + fcfa(window.total());
    }
  };

  window.createTicket = async function () {
    if (!real) return _create();
    const n = document.getElementById('buyer').value.trim();
    const e = document.getElementById('email').value.trim();
    const channel = cp.querySelector('select').value;
    const phone = (document.getElementById('payPhone').value || '').trim();
    if (!n || !e || !e.includes('@')) { alert('Entrez votre nom et une adresse e-mail valide.'); return; }
    if (!/^6[0-9]{8}$/.test(phone)) { alert('Numéro Mobile Money : 9 chiffres commençant par 6 (exemple : 670000000).'); return; }
    const btn = cp.querySelector('button[onclick="createTicket()"]');
    btn.disabled = true;
    try {
      // Billets, nom ou e-mail modifiés : nouvelle réservation
      const key = JSON.stringify([real.q, n, e]);
      if (real.order && real.orderKey !== key) real.order = null;
      if (!real.order) {
        payMsg('Réservation des places…');
        const items = real.t.map((t, i) => ({ ticket_type_id: t.id, qty: real.q[i] })).filter((x) => x.qty > 0);
        const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/reserve_tickets', {
          method: 'POST', headers: HJ,
          body: JSON.stringify({ p_event_id: real.eventId, p_name: n, p_email: e, p_items: items })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.message || 'Réservation impossible.');
        real.order = j;
        real.orderKey = key;
        items.forEach((x) => { const t = real.t.find((y) => y.id === x.ticket_type_id); if (t) t.remaining = Math.max(0, t.remaining - x.qty); });
      }
      payMsg('Envoi de la demande de paiement…');
      await payCall({ action: 'start', order_reference: real.order.reference, phone, channel });
      payMsg('Validez le paiement sur votre téléphone avec votre code secret. En attente de confirmation…');
      for (let i = 0; i < 45; i++) {
        await sleep(4000);
        const s2 = await payCall({ action: 'status', order_reference: real.order.reference });
        if (s2.status === 'paid') { const done = real.order; real.order = null; showTickets(done, n, e); return; }
        if (s2.status === 'failed') throw new Error('Paiement refusé ou annulé. Vous pouvez réessayer.');
      }
      throw new Error("Paiement non confirmé pour l'instant. Si votre compte a été débité, contactez-nous avec la référence " + real.order.reference + '.');
    } catch (err) {
      payMsg(err.message || 'Erreur, réessayez.', '#ff9a9a');
      btn.disabled = false;
    }
  };

  function openReal(ev, place, tickets) {
    restore();
    _open(ev.title || 'Événement', place, '');
    if(window.afficherInfos)window.afficherInfos(ev);
    document.querySelectorAll('#details .ticketrow').forEach((x) => x.classList.add('hidden'));
    const oldIm = document.getElementById('evImage');
    if (oldIm) oldIm.remove();
    if (okImg(ev.image_url)) {
      const im = document.createElement('img');
      im.id = 'evImage'; im.src = ev.image_url; im.alt = '';
      im.style.cssText = 'width:100%;max-height:260px;object-fit:cover;border-radius:14px;margin-bottom:12px';
      document.getElementById('eventName').before(im);
    }
    real = { t: tickets, q: tickets.map(() => 0), eventId: ev.id, name: ev.title || 'Événement', order: null };
    checkoutMode(true);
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
    // Masque les événements commencés depuis plus de 12 heures
    const limite = Date.now() - 12 * 3600 * 1000;
    const rows = (await er.json()).filter((ev) => !ev.event_date || new Date(ev.event_date).getTime() > limite);
    const tix = tr.ok ? await tr.json() : [];
    const sold = sr.ok ? await sr.json() : [];
    const soldMap = {};
    sold.forEach((s) => { soldMap[s.ticket_type_id] = Number(s.sold); });
    tix.forEach((t) => { t.remaining = Math.max(0, t.quantity_total - (soldMap[t.id] || 0)); });
    if (!rows.length) {
      box.innerHTML = '<p class="muted" style="grid-column:1/-1">Aucun événement à venir pour le moment.</p>';
      setupTiles([]);
      const sub0 = document.querySelector('#events .sectionHead .muted');
      if (sub0) sub0.textContent = 'Événements publiés';
      return;
    }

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
      card.dataset.cat = ev.category || 'autre';
      const poster = document.createElement('div');
      poster.className = 'poster ' + posters[i % 3];
      poster.textContent = (ev.title || '').toUpperCase();
      if (okImg(ev.image_url)) poster.style.background = "linear-gradient(180deg,#0000 35%,#090914f0),url('" + ev.image_url + "') center/cover";
      const body = document.createElement('div'); body.className = 'cardBody';
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = (CATS[ev.category] || 'Événement').toUpperCase();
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
    setupTiles(rows);
    window.filterEvents();
  } catch (e) {
    console.error('Chargement des événements impossible :', e);
    box.innerHTML = '<p class="muted" style="grid-column:1/-1">Impossible de charger les événements. Réessayez dans un instant.</p>';
  }
})();
