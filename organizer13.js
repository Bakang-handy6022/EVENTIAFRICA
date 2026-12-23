// EVENTIAFRICA — espace organisateur : connexion + création d'événement (Supabase)
(function () {
  const URL_ = 'https://kezskzsnukjecsaormil.supabase.co';
  const KEY = 'sb_publishable_HE6EMjUldgLze8EskJtQSA_GbroGbg9'; // clé publique uniquement

  const sec = document.getElementById('organizer');
  if (!sec) return;

  let session = null;
  try { session = JSON.parse(sessionStorage.getItem('ea_session') || 'null'); } catch (e) {}

  function save(s) {
    session = s;
    try {
      if (s) sessionStorage.setItem('ea_session', JSON.stringify(s));
      else sessionStorage.removeItem('ea_session');
    } catch (e) {}
  }

  async function authCall(path, body) {
    const r = await fetch(URL_ + '/auth/v1/' + path, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.msg || j.error_description || j.message || 'Erreur ' + r.status);
    return j;
  }

  const $ = (id) => document.getElementById('org_' + id);
  // Règles du mot de passe (création de compte)
  const PW_RULES = [
    ['8 caractères minimum', (p) => p.length >= 8],
    ['1 lettre majuscule (A-Z)', (p) => /[A-Z]/.test(p)],
    ['1 lettre minuscule (a-z)', (p) => /[a-z]/.test(p)],
    ['1 chiffre (0-9)', (p) => /[0-9]/.test(p)]
  ];
  const pwMissing = (p) => PW_RULES.filter((r) => !r[1](p)).map((r) => r[0]);

  // Champ qui n'accepte que des chiffres (frappe, collage, tout)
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
  const escH = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CAT_LIST = [['concert', 'Concert'], ['conference', 'Conférence'], ['sport', 'Sport'], ['festival', 'Festival'], ['spectacle', 'Spectacle'], ['culture', 'Culture'], ['autre', 'Autre']];
  function say(text, ok) {
    const m = $('msg');
    if (!m) return;
    m.textContent = text;
    m.style.color = ok ? '#7be0a0' : '#ff9a9a';
  }

  function renderLogin() {
    stopCam();
    sec.innerHTML =
      '<button class="back" onclick="show(\'home\')">← Accueil</button>' +
      '<div class="panel" style="max-width:520px;margin:auto">' +
      '<span class="tag">ESPACE ORGANISATEUR</span>' +
      '<h1>Connexion</h1>' +
      '<p class="muted">Connectez-vous ou créez un compte pour publier vos événements.</p>' +
      '<div class="formrow"><label>Adresse e-mail</label><input id="org_email" type="email" placeholder="vous@exemple.com"></div>' +
      '<div class="formrow"><label>Mot de passe</label><input id="org_pass" type="password"></div>' +
      '<label class="meta" style="display:block;margin:-4px 0 8px"><input id="org_show" type="checkbox" style="margin-right:6px">Afficher le mot de passe</label>' +
      '<div id="org_rules" class="meta" style="margin:0 0 10px"></div>' +
      '<p id="org_msg" class="meta"></p>' +
      '<button id="org_login" style="width:100%">Se connecter</button>' +
      '<button id="org_signup" class="back" style="width:100%;margin:10px 0 0">Créer un compte organisateur</button>' +
      '</div>';

    const paintRules = () => {
      const box = $('rules');
      if (!box) return;
      const pw = $('pass').value;
      box.innerHTML = '';
      box.appendChild(mk('div', 'Pour créer un compte, le mot de passe doit contenir :', 'margin-bottom:4px'));
      PW_RULES.forEach((r) => {
        const ok = r[1](pw);
        box.appendChild(mk('div', (ok ? '✔ ' : '• ') + r[0], 'color:' + (ok ? '#7be0a0' : '#b9b3ca')));
      });
    };
    $('pass').addEventListener('input', paintRules);
    $('show').onchange = () => { $('pass').type = $('show').checked ? 'text' : 'password'; };
    paintRules();

    $('login').onclick = async () => {
      try {
        say('Connexion…', true);
        const j = await authCall('token?grant_type=password', { email: $('email').value.trim(), password: $('pass').value });
        save({ token: j.access_token, uid: j.user.id, email: j.user.email });
        renderForm();
      } catch (e) { say(e.message, false); }
    };

    $('signup').onclick = async () => {
      const miss = pwMissing($('pass').value);
      if (miss.length) { say('Mot de passe trop faible. Il manque : ' + miss.join(', ') + '.', false); return; }
      try {
        say('Création du compte…', true);
        const j = await authCall('signup', { email: $('email').value.trim(), password: $('pass').value });
        if (j.access_token) {
          save({ token: j.access_token, uid: j.user.id, email: j.user.email });
          renderForm();
        } else {
          say('Compte créé. Ouvrez l\'e-mail de confirmation, puis revenez vous connecter.', true);
        }
      } catch (e) { say(e.message, false); }
    };
  }

  function renderForm() {
    stopCam();
    sec.innerHTML =
      '<button class="back" onclick="show(\'home\')">← Accueil</button>' +
      '<div class="panel" style="max-width:620px;margin:auto">' +
      '<span class="tag">ESPACE ORGANISATEUR</span>' +
      '<h1>Créer un événement</h1>' +
      '<p class="muted">Connecté : ' + escH(session.email) + '</p>' +
      '<div class="formrow"><label>Nom de l\'événement *</label><input id="org_title"></div>' +
      '<div class="formrow"><label>Ville *</label><input id="org_city" placeholder="Ex. Douala"></div>' +
      '<div class="formrow"><label>Pays *</label><input id="org_country" value="Cameroun"></div>' +
      '<div class="formrow"><label>Catégorie *</label><select id="org_cat">' + CAT_LIST.map((c) => '<option value="' + c[0] + '">' + c[1] + '</option>').join('') + '</select></div>' +
      '<div class="formrow"><label>Lieu (salle, stade…)</label><input id="org_venue"></div>' +
      '<div class="formrow"><label>Date et heure *</label><input id="org_date" type="datetime-local"></div>' +
      '<div class="formrow"><label>Description</label><input id="org_desc"></div>' +
      '<div class="formrow"><label>Lien d\'une image (facultatif)</label><input id="org_img" placeholder="https://…"></div>' +
      '<h3>Billets</h3><p class="meta">Nom, prix (FCFA) et nombre de places. Laissez vides les lignes inutiles.</p>' +
      [1, 2, 3].map((i) => '<div class="formrow" style="grid-template-columns:2fr 1fr 1fr;gap:8px;margin:6px 0"><input id="org_tn' + i + '" placeholder="Nom" value="' + ['Standard', 'VIP', ''][i - 1] + '"><input id="org_tp' + i + '" type="text" inputmode="numeric" maxlength="7" placeholder="Prix (FCFA)"><input id="org_tq' + i + '" type="text" inputmode="numeric" maxlength="5" placeholder="Places"></div>').join('') +
      '<p id="org_msg" class="meta"></p>' +
      '<button id="org_create" style="width:100%">Publier l\'événement</button>' +
      '<button id="org_dash" class="back" style="width:100%;margin:10px 0 0">Tableau de bord (ventes)</button>' +
      '<button id="org_scan" class="back" style="width:100%;margin:10px 0 0">Contrôle d\'entrée (scanner les billets)</button>' +
      '<button id="org_logout" class="back" style="width:100%;margin:10px 0 0">Se déconnecter</button>' +
      '</div>';

    $('logout').onclick = () => { save(null); renderLogin(); };
    [1, 2, 3].forEach((i) => { digitsOnly($('tp' + i)); digitsOnly($('tq' + i)); });
    $('scan').onclick = renderScan;
    $('dash').onclick = renderDash;

    $('create').onclick = async () => {
      const title = $('title').value.trim(), city = $('city').value.trim(),
            country = $('country').value.trim(), dateV = $('date').value;
      if (!title || !city || !country || !dateV) { say('Remplissez les champs marqués *.', false); return; }
      let nbTickets = 0;
      for (const i of [1, 2, 3]) {
        const n = $('tn' + i).value.trim(), pr = $('tp' + i).value, q = $('tq' + i).value;
        if (!n && !pr && !q) continue;
        if (!n || !/^[0-9]+$/.test(pr) || !/^[0-9]+$/.test(q) || parseInt(pr, 10) < 1 || parseInt(q, 10) < 1) {
          say('Billet ' + i + ' : indiquez un nom, un prix et un nombre de places (chiffres uniquement, minimum 1).', false);
          return;
        }
        nbTickets++;
      }
      if (!nbTickets) { say('Ajoutez au moins un billet (nom, prix, places).', false); return; }
      const row = {
        organizer_id: session.uid,
        title, city, country,
        venue: $('venue').value.trim() || null,
        description: $('desc').value.trim() || null,
        image_url: $('img').value.trim() || null,
        category: $('cat').value,
        event_date: new Date(dateV).toISOString()
      };
      try {
        say('Enregistrement…', true);
        const r = await fetch(URL_ + '/rest/v1/events', {
          method: 'POST',
          headers: {
            apikey: KEY,
            Authorization: 'Bearer ' + session.token,
            'Content-Type': 'application/json',
            Prefer: 'return=representation'
          },
          body: JSON.stringify(row)
        });
        if (!r.ok) {
          let detail = '';
          try { detail = (await r.json()).message || ''; } catch (e) {}
          if (r.status === 401) { save(null); renderLogin(); say('Session expirée, reconnectez-vous.', false); return; }
          throw new Error(detail || 'Erreur ' + r.status);
        }
        const created = await r.json();
        const evId = created[0] && created[0].id;
        const tickets = [1, 2, 3].map((i) => ({
          event_id: evId, name: $('tn' + i).value.trim(),
          price: parseInt($('tp' + i).value, 10), quantity_total: parseInt($('tq' + i).value, 10)
        })).filter((t) => t.name && t.price >= 0 && t.quantity_total > 0);
        if (evId && tickets.length) {
          const r2 = await fetch(URL_ + '/rest/v1/ticket_types', {
            method: 'POST',
            headers: { apikey: KEY, Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/json' },
            body: JSON.stringify(tickets)
          });
          if (!r2.ok) {
            let d2 = '';
            try { const j2 = await r2.json(); d2 = (j2.message || '') + ' ' + (j2.hint || ''); } catch (e) {}
            throw new Error('Événement créé, mais billets refusés (' + r2.status + ') : ' + d2);
          }
        }
        sec.querySelector('.panel').innerHTML =
          '<span class="tag">C\'EST FAIT</span><h1>Événement enregistré ✔</h1>' +
          '<p class="muted">« ' + escH(title) + ' » est dans la base.</p>' +
          '<button onclick="location.reload()" style="width:100%">Voir sur l\'accueil</button>';
      } catch (e) { say(e.message, false); }
    };
  }


  // ---------- Contrôle d'entrée ----------
  let stream = null, scanning = false;
  function stopCam() {
    scanning = false;
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
  }

  function loadJsQR() {
    return new Promise((res, rej) => {
      if (window.jsQR) return res();
      const sc = document.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js';
      sc.onload = res; sc.onerror = rej;
      document.head.appendChild(sc);
    });
  }

  async function rpcCheck(code, mark) {
    const r = await fetch(URL_ + '/rest/v1/rpc/check_ticket', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: code, p_mark: mark })
    });
    const j = await r.json();
    if (r.status === 401) { save(null); renderLogin(); throw new Error('Session expirée, reconnectez-vous.'); }
    if (!r.ok) throw new Error(j.message || 'Erreur ' + r.status);
    return j;
  }

  function renderScan() {
    stopCam();
    sec.innerHTML =
      '<button id="org_back" class="back">← Retour</button>' +
      '<div class="panel" style="max-width:620px;margin:auto">' +
      '<span class="tag">CONTRÔLE D\'ENTRÉE</span>' +
      '<h1>Scanner un billet</h1>' +
      '<p class="muted">Scannez le QR code, ou saisissez le code du billet.</p>' +
      '<video id="org_video" playsinline muted style="width:100%;border-radius:12px;display:none;background:#000"></video>' +
      '<button id="org_cam" style="width:100%;margin:10px 0">Activer la caméra</button>' +
      '<div class="formrow"><label>Code du billet</label><input id="org_code" placeholder="T-XXXXXXXXXXXX"></div>' +
      '<button id="org_check" style="width:100%">Vérifier</button>' +
      '<div id="org_result" style="margin-top:16px"></div></div>';

    const box = $('result');
    let startLoop = null;

    function showError(msg) {
      box.innerHTML = '';
      const p = document.createElement('p');
      p.style.color = '#ff9a9a'; p.textContent = msg; box.appendChild(p);
    }

    function showResult(j, code) {
      box.innerHTML = '';
      const map = {
        valid: ['✔ Billet valide', '#7be0a0'],
        validated: ['✔ Entrée validée', '#7be0a0'],
        used: ['⚠ Billet déjà utilisé', '#ffb86b'],
        unpaid: ['✖ Billet non payé', '#ff9a9a'],
        invalid: ['✖ Billet inconnu', '#ff9a9a'],
        forbidden: ['✖ Ce billet n\'appartient pas à vos événements', '#ff9a9a']
      };
      const m = map[j.status] || ['Réponse inattendue', '#ff9a9a'];
      const h = document.createElement('h2'); h.textContent = m[0]; h.style.color = m[1]; box.appendChild(h);
      if (j.event) {
        const p = document.createElement('p');
        p.textContent = j.event + ' • ' + j.ticket + ' • ' + j.buyer;
        box.appendChild(p);
        if (j.order_status && j.order_status !== 'paid') {
          const n = document.createElement('p'); n.className = 'meta';
          n.textContent = 'Paiement non confirmé pour cette commande.';
          box.appendChild(n);
        }
      }
      if (j.status === 'valid') {
        const b = document.createElement('button'); b.style.width = '100%';
        b.textContent = 'Valider l\'entrée';
        b.onclick = async () => {
          try { showResult(await rpcCheck(code, true), code); } catch (e) { showError(e.message); }
        };
        box.appendChild(b);
      }
      if (startLoop) {
        const nx = document.createElement('button'); nx.className = 'back';
        nx.style.cssText = 'width:100%;margin-top:10px';
        nx.textContent = 'Scanner le suivant';
        nx.onclick = () => { box.innerHTML = ''; $('code').value = ''; startLoop(); };
        box.appendChild(nx);
      }
    }

    async function verify(code) {
      code = (code || '').trim();
      if (!code) { showError('Saisissez ou scannez un code.'); return; }
      try { showResult(await rpcCheck(code, false), code); } catch (e) { showError(e.message); }
    }

    $('back').onclick = () => { stopCam(); renderForm(); };
    $('check').onclick = () => verify($('code').value);

    $('cam').onclick = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const v = $('video');
        v.srcObject = stream; v.style.display = 'block'; await v.play();
        let detector = null;
        if ('BarcodeDetector' in window) detector = new BarcodeDetector({ formats: ['qr_code'] });
        else await loadJsQR();
        const cv = document.createElement('canvas');
        const cx = cv.getContext('2d', { willReadFrequently: true });
        let busy = false;
        const tick = async () => {
          if (!scanning) return;
          if (!busy && v.videoWidth) {
            busy = true;
            try {
              let text = null;
              if (detector) {
                const found = await detector.detect(v);
                if (found.length) text = found[0].rawValue;
              } else {
                cv.width = v.videoWidth; cv.height = v.videoHeight;
                cx.drawImage(v, 0, 0);
                const d = cx.getImageData(0, 0, cv.width, cv.height);
                const q = window.jsQR(d.data, d.width, d.height);
                if (q) text = q.data;
              }
              if (text) { scanning = false; $('code').value = text; await verify(text); }
            } catch (e) {}
            busy = false;
          }
          if (scanning) requestAnimationFrame(tick);
        };
        startLoop = () => { scanning = true; tick(); };
        startLoop();
      } catch (e) {
        showError('Caméra indisponible : saisissez le code à la main.');
      }
    };
  }


  // ---------- Tableau de bord ----------
  function mk(tag, text, css) {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (css) n.style.cssText = css;
    return n;
  }
  const fc = (n) => Number(n || 0).toLocaleString('fr-FR') + ' FCFA';

  async function renderDash() {
    stopCam();
    sec.innerHTML =
      '<button id="org_back" class="back">← Retour</button>' +
      '<div class="panel" style="max-width:760px;margin:auto">' +
      '<span class="tag">TABLEAU DE BORD</span><h1>Mes événements</h1>' +
      '<div id="org_dash_body"><p class="muted">Chargement…</p></div></div>';
    $('back').onclick = renderForm;
    const body = $('dash_body');
    try {
      const r = await fetch(URL_ + '/rest/v1/rpc/organizer_dashboard', {
        method: 'POST',
        headers: { apikey: KEY, Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/json' },
        body: '{}'
      });
      const j = await r.json();
      if (r.status === 401) { save(null); renderLogin(); return; }
      if (!r.ok) throw new Error(j.message || 'Erreur ' + r.status);
      const catMap = {};
      try {
        const cr = await fetch(URL_ + '/rest/v1/events?select=id,category', { headers: { apikey: KEY, Authorization: 'Bearer ' + session.token } });
        if (cr.ok) (await cr.json()).forEach((x) => { catMap[x.id] = x.category; });
      } catch (e3) {}
      body.innerHTML = '';
      if (!j.length) { body.appendChild(mk('p', "Vous n'avez pas encore d'événement.", 'color:#b9b3ca')); return; }

      const totRev = j.reduce((s, e) => s + Number(e.revenue || 0), 0);
      const totSold = j.reduce((s, e) => s + e.tickets.reduce((a, t) => a + t.sold, 0), 0);
      const top = mk('div', null, 'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:12px 0');
      [[fc(totRev), 'Revenus encaissés'], [String(totSold), 'Billets vendus'], [String(j.length), 'Événements']].forEach(([v, l]) => {
        const c = mk('div'); c.className = 'cat';
        c.append(mk('b', v, 'font-size:18px'), mk('span', l)); top.appendChild(c);
      });
      body.appendChild(top);

      j.forEach((ev) => {
        const card = mk('div', null, 'border:1px solid #302746;border-radius:14px;padding:14px;margin:14px 0');
        card.appendChild(mk('h3', ev.title, 'margin:0 0 4px'));
        const d = ev.event_date ? new Date(ev.event_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
        const label = { draft: 'Brouillon (non visible)', published: 'Publié', cancelled: 'Annulé' }[ev.status] || ev.status;
        card.appendChild(mk('div', [ev.city, d, 'statut : ' + label].filter(Boolean).join(' • '), 'color:#b9b3ca;font-size:12px'));
        const crow = mk('div', null, 'margin:6px 0;font-size:13px');
        crow.appendChild(document.createTextNode('Catégorie : '));
        const csel = document.createElement('select');
        csel.style.cssText = 'background:#0d0b19;color:#fff;border:1px solid #403456;border-radius:8px;padding:6px';
        CAT_LIST.forEach((c) => { const o = document.createElement('option'); o.value = c[0]; o.textContent = c[1]; csel.appendChild(o); });
        csel.value = catMap[ev.id] || 'autre';
        csel.onchange = async () => {
          try {
            const r = await fetch(URL_ + '/rest/v1/events?id=eq.' + ev.id, {
              method: 'PATCH',
              headers: { apikey: KEY, Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
              body: JSON.stringify({ category: csel.value })
            });
            if (!r.ok) { let m = ''; try { m = (await r.json()).message; } catch (e4) {} throw new Error(m || 'Erreur ' + r.status); }
          } catch (e5) { alert(e5.message); }
        };
        crow.appendChild(csel);
        card.appendChild(crow);
        if (ev.status === 'draft' || ev.status === 'published') {
          const pb = mk('button', ev.status === 'draft' ? 'Publier cet événement' : 'Repasser en brouillon', 'margin:8px 0;padding:8px 12px');
          pb.onclick = async () => {
            const to = ev.status === 'draft' ? 'published' : 'draft';
            if (to === 'published') {
              if (!ev.tickets.length) { alert("Ajoutez d'abord des billets à cet événement."); return; }
              if (ev.event_date && new Date(ev.event_date) < new Date()) { alert('La date de cet événement est passée : il ne serait pas visible.'); return; }
            }
            pb.disabled = true;
            try {
              const r = await fetch(URL_ + '/rest/v1/events?id=eq.' + ev.id, {
                method: 'PATCH',
                headers: { apikey: KEY, Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
                body: JSON.stringify({ status: to })
              });
              if (!r.ok) { let m = ''; try { m = (await r.json()).message; } catch (e2) {} throw new Error(m || 'Erreur ' + r.status); }
              renderDash();
            } catch (e) { alert(e.message); pb.disabled = false; }
          };
          card.appendChild(pb);
        }

        const sold = ev.tickets.reduce((a, t) => a + t.sold, 0);
        const res = ev.tickets.reduce((a, t) => a + t.reserved, 0);
        const ent = ev.tickets.reduce((a, t) => a + t.entered, 0);
        const tiles = mk('div', null, 'display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin:12px 0');
        [[fc(ev.revenue), 'Revenus'], [String(sold), 'Vendus (payés)'], [String(res), 'En attente'], [String(ent), 'Entrés']].forEach(([v, l]) => {
          const c = mk('div'); c.className = 'cat';
          c.append(mk('b', v, 'font-size:16px'), mk('span', l)); tiles.appendChild(c);
        });
        card.appendChild(tiles);

        ev.tickets.forEach((t) => {
          const row = mk('div', null, 'margin:10px 0');
          row.appendChild(mk('div', t.name + ' — ' + fc(t.price) + ' • ' + t.sold + ' payés, ' + t.reserved + ' en attente sur ' + t.total, 'font-size:13px'));
          const bar = mk('div', null, 'height:8px;background:#201d38;border-radius:6px;margin-top:4px;overflow:hidden');
          const pct = t.total ? Math.min(100, Math.round(((t.sold + t.reserved) / t.total) * 100)) : 0;
          bar.appendChild(mk('div', null, 'height:8px;background:#8b35f5;width:' + pct + '%'));
          row.appendChild(bar); card.appendChild(row);
        });

        card.appendChild(mk('h4', 'Dernières commandes', 'margin:14px 0 6px'));
        if (!ev.orders.length) card.appendChild(mk('p', 'Aucune commande pour le moment.', 'color:#b9b3ca;font-size:13px'));
        ev.orders.slice(0, 10).forEach((o) => {
          const paid = o.status === 'paid';
          const line = mk('div', null, 'font-size:13px;padding:6px 0;border-bottom:1px solid #2b2542');
          line.append(
            mk('b', o.reference), document.createTextNode(' • ' + o.buyer + ' • ' + o.count + ' billet(s) • ' + fc(o.total) + ' • '),
            mk('span', paid ? 'payé' : 'en attente', 'color:' + (paid ? '#7be0a0' : '#ffb86b'))
          );
          card.appendChild(line);
        });
        body.appendChild(card);
      });
    } catch (e) {
      body.innerHTML = '';
      body.appendChild(mk('p', e.message, 'color:#ff9a9a'));
    }
  }

  if (session && session.token) renderForm(); else renderLogin();
})();
