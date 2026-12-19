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
  function say(text, ok) {
    const m = $('msg');
    if (!m) return;
    m.textContent = text;
    m.style.color = ok ? '#7be0a0' : '#ff9a9a';
  }

  function renderLogin() {
    sec.innerHTML =
      '<button class="back" onclick="show(\'home\')">← Accueil</button>' +
      '<div class="panel" style="max-width:520px;margin:auto">' +
      '<span class="tag">ESPACE ORGANISATEUR</span>' +
      '<h1>Connexion</h1>' +
      '<p class="muted">Connectez-vous ou créez un compte pour publier vos événements.</p>' +
      '<div class="formrow"><label>Adresse e-mail</label><input id="org_email" type="email" placeholder="vous@exemple.com"></div>' +
      '<div class="formrow"><label>Mot de passe (6 caractères minimum)</label><input id="org_pass" type="password"></div>' +
      '<p id="org_msg" class="meta"></p>' +
      '<button id="org_login" style="width:100%">Se connecter</button>' +
      '<button id="org_signup" class="back" style="width:100%;margin:10px 0 0">Créer un compte organisateur</button>' +
      '</div>';

    $('login').onclick = async () => {
      try {
        say('Connexion…', true);
        const j = await authCall('token?grant_type=password', { email: $('email').value.trim(), password: $('pass').value });
        save({ token: j.access_token, uid: j.user.id, email: j.user.email });
        renderForm();
      } catch (e) { say(e.message, false); }
    };

    $('signup').onclick = async () => {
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
    sec.innerHTML =
      '<button class="back" onclick="show(\'home\')">← Accueil</button>' +
      '<div class="panel" style="max-width:620px;margin:auto">' +
      '<span class="tag">ESPACE ORGANISATEUR</span>' +
      '<h1>Créer un événement</h1>' +
      '<p class="muted">Connecté : ' + (session.email || '') + '</p>' +
      '<div class="formrow"><label>Nom de l\'événement *</label><input id="org_title"></div>' +
      '<div class="formrow"><label>Ville *</label><input id="org_city" placeholder="Ex. Douala"></div>' +
      '<div class="formrow"><label>Pays *</label><input id="org_country" value="Cameroun"></div>' +
      '<div class="formrow"><label>Lieu (salle, stade…)</label><input id="org_venue"></div>' +
      '<div class="formrow"><label>Date et heure *</label><input id="org_date" type="datetime-local"></div>' +
      '<div class="formrow"><label>Description</label><input id="org_desc"></div>' +
      '<div class="formrow"><label>Lien d\'une image (facultatif)</label><input id="org_img" placeholder="https://…"></div>' +
      '<h3>Billets</h3><p class="meta">Nom, prix (FCFA) et nombre de places. Laissez vides les lignes inutiles.</p>' +
      [1, 2, 3].map((i) => '<div class="formrow" style="grid-template-columns:2fr 1fr 1fr;gap:8px;margin:6px 0"><input id="org_tn' + i + '" placeholder="Nom" value="' + ['Standard', 'VIP', ''][i - 1] + '"><input id="org_tp' + i + '" type="number" min="0" placeholder="Prix"><input id="org_tq' + i + '" type="number" min="0" placeholder="Places"></div>').join('') +
      '<p id="org_msg" class="meta"></p>' +
      '<button id="org_create" style="width:100%">Publier l\'événement</button>' +
      '<button id="org_logout" class="back" style="width:100%;margin:10px 0 0">Se déconnecter</button>' +
      '</div>';

    $('logout').onclick = () => { save(null); renderLogin(); };

    $('create').onclick = async () => {
      const title = $('title').value.trim(), city = $('city').value.trim(),
            country = $('country').value.trim(), dateV = $('date').value;
      if (!title || !city || !country || !dateV) { say('Remplissez les champs marqués *.', false); return; }
      const row = {
        organizer_id: session.uid,
        title, city, country,
        venue: $('venue').value.trim() || null,
        description: $('desc').value.trim() || null,
        image_url: $('img').value.trim() || null,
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
          '<p class="muted">« ' + title.replace(/</g, '&lt;') + ' » est dans la base.</p>' +
          '<button onclick="location.reload()" style="width:100%">Voir sur l\'accueil</button>';
      } catch (e) { say(e.message, false); }
    };
  }

  if (session && session.token) renderForm(); else renderLogin();
})();
