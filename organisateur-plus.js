// EVENTIAFRICA — modification d'événement, export des commandes, mot de passe
(function () {
  const baseEvents = events, baseOrders = orders;
  const allOrders = () => D.evs.flatMap(e => e.s.orders.map(o => ({ ...o, ev: e.title })))
    .sort((a, b) => b.created_at > a.created_at ? 1 : -1);
  const button = (text, fn, cls) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text; b.onclick = fn;
    if (cls) b.className = cls;
    return b;
  };

  // ----- Modifier un événement -----
  events = function () {
    baseEvents();
    document.querySelectorAll('#g .ev').forEach((card, i) => {
      card.querySelector('.bd>div:last-child').appendChild(button('✏️ Modifier', () => editForm(D.evs[i]), 'g'));
    });
  };

  const localDate = iso => {
    const d = new Date(iso);
    return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  function editForm(e) {
    const field = (id, label, value, type) => '<label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(value) + '">';
    $('#main').innerHTML = '<h1>Modifier l\'événement</h1><div class="card" style="max-width:640px;margin-top:12px">' +
      field('et', 'Nom *', e.title) +
      '<label for="ec">Catégorie *</label><select id="ec">' + CATS.map(c => '<option value="' + c[0] + '">' + c[1] + '</option>').join('') + '</select>' +
      field('ed', 'Date et heure *', e.event_date ? localDate(e.event_date) : '', 'datetime-local') +
      field('ev', 'Ville *', e.city) + field('ep', 'Pays *', e.country) + field('el', 'Lieu', e.venue) +
      '<label for="ex">Description</label><textarea id="ex" rows="4">' + esc(e.description) + '</textarea>' +
      '<p id="em2" style="min-height:18px;color:var(--er)"></p><button id="es" style="width:100%">Enregistrer</button>' +
      '<button id="eb" class="g" style="width:100%;margin-top:8px">Annuler</button></div>';
    $('#ec').value = e.category || 'autre';
    $('#eb').onclick = () => events();
    $('#es').onclick = async () => {
      const v = id => $('#' + id).value.trim();
      if (!v('et') || !v('ed') || !v('ev') || !v('ep')) return $('#em2').textContent = 'Remplissez les champs marqués *.';
      const data = { title: v('et'), category: v('ec'), city: v('ev'), country: v('ep'), venue: v('el') || null,
        description: v('ex') || null, event_date: new Date(v('ed')).toISOString() };
      const moved = v('ed') !== (e.event_date ? localDate(e.event_date) : '') || v('el') !== (e.venue || '') || v('ev') !== (e.city || '');
      if (moved && sold(e) > 0 && !confirm('Des billets sont déjà vendus. Pensez à prévenir les acheteurs. Continuer ?')) return;
      $('#es').disabled = true;
      try {
        const r = await api('/rest/v1/events?id=eq.' + e.id, { m: 'PATCH', b: JSON.stringify(data), h: { Prefer: 'return=representation' } });
        if (!r || !r.length) throw new Error('Modification refusée par la base.');
        await load(); events();
      } catch (x) { $('#em2').textContent = x.message; $('#es').disabled = false; }
    };
  }

  // ----- Export des commandes -----
  function exportCSV() {
    const cell = x => {
      let s = String(x == null ? '' : x);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // évite les formules dans Excel
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const rows = [['Référence', 'Événement', 'Acheteur', 'Billets', 'Total (FCFA)', 'Statut', 'Date']]
      .concat(allOrders().map(o => [o.reference, o.ev, o.buyer, o.count, o.total,
        o.status === 'paid' ? 'payé' : 'en attente', new Date(o.created_at).toLocaleString('fr-FR')]));
    const csv = '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'commandes-eventiafrica.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }

  orders = function () {
    baseOrders();
    const b = button('⬇️ Exporter en tableau', exportCSV);
    b.style.marginTop = '10px';
    $('#main h1').after(b);
  };

  // ----- Mot de passe -----
  function passwordPage() {
    if (!profilOK) return;
    stopCam(); charts.forEach(c => c.destroy()); charts = [];
    document.querySelectorAll('aside nav button').forEach(b => b.classList.toggle('on', b === pwButton));
    $('#main').innerHTML = '<h1>Mot de passe</h1><form id="pwf" class="card" style="max-width:420px;margin-top:12px">' +
      '<label for="old">Mot de passe actuel</label><input id="old" type="password" autocomplete="current-password" required>' +
      '<label for="n1">Nouveau mot de passe</label><input id="n1" type="password" autocomplete="new-password" required>' +
      '<label for="n2">Confirmer le nouveau</label><input id="n2" type="password" autocomplete="new-password" required>' +
      '<p id="pm" style="min-height:18px"></p><button style="width:100%">Changer le mot de passe</button></form>';
    const msg = (t, ok) => { $('#pm').textContent = t; $('#pm').style.color = ok ? 'var(--ok)' : 'var(--er)'; };
    $('#pwf').onsubmit = async ev => {
      ev.preventDefault();
      const old = $('#old').value, n1 = $('#n1').value;
      const missing = RULES.filter(r => !r[1](n1));
      if (missing.length) return msg('Il manque : ' + missing.map(r => r[0]).join(', ') + '.');
      if (n1 !== $('#n2').value) return msg('Les deux nouveaux mots de passe sont différents.');
      const btn = $('#pwf button'); btn.disabled = true;
      try {
        let j;
        try { j = await auth('token?grant_type=password', { email: S.email, password: old }); }
        catch (x) { throw new Error('Mot de passe actuel refusé.'); }
        save({ t: j.access_token, uid: j.user.id, email: j.user.email });
        await api('/auth/v1/user', { m: 'PUT', b: JSON.stringify({ password: n1 }) });
        $('#pwf').reset(); msg('Mot de passe modifié.', true);
      } catch (x) { msg(x.message); }
      btn.disabled = false;
    };
  }
  const pwButton = button('🔑 Mot de passe', passwordPage);
  document.querySelector('aside nav').appendChild(pwButton);
})();
