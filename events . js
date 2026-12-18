// EVENTIAFRICA — charge les événements depuis Supabase
// URL du projet et clé PUBLIQUE (publishable) — jamais de clé secrète ici
const SUPABASE_URL = 'https://kezskzsnukjecsaormil.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_HE6EMjUldgLze8EskJtQSA_GbroGbg9';

(async function loadEvents() {
  // Tant que les valeurs ne sont pas remplies, on garde les exemples de démonstration
  if (SUPABASE_URL.startsWith('COLLEZ') || SUPABASE_ANON_KEY.startsWith('COLLEZ')) return;

  const box = document.getElementById('eventCards');
  if (!box) return;

  try {
    const res = await fetch(SUPABASE_URL + '/rest/v1/events?select=*&order=event_date.asc', {
      headers: { apikey: SUPABASE_ANON_KEY }
    });
    if (!res.ok) throw new Error('Erreur ' + res.status);
    const rows = await res.json();
    if (!rows.length) return; // rien de visible : on garde la démo

    box.innerHTML = '';
    const posters = ['one', 'two', 'three'];

    rows.forEach((ev, i) => {
      const place = [ev.city, ev.country].filter(Boolean).join(', ');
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

      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = 'ÉVÉNEMENT';

      const h3 = document.createElement('h3');
      h3.textContent = ev.title || 'Événement';

      const m1 = document.createElement('div');
      m1.className = 'meta';
      m1.textContent = '📍 ' + place;

      const m2 = document.createElement('div');
      m2.className = 'meta';
      m2.textContent = '📅 ' + when;

      const btn = document.createElement('button');
      btn.textContent = 'Voir les billets';
      btn.addEventListener('click', () => openEvent(ev.title || 'Événement', place, ''));

      body.append(tag, h3, m1, m2, btn);
      card.append(poster, body);
      box.appendChild(card);
    });

    const sub = document.querySelector('#events .sectionHead .muted');
    if (sub) sub.textContent = 'Événements publiés';
  } catch (e) {
    console.error('Chargement des événements impossible :', e);
    // en cas d'erreur, les exemples de démonstration restent affichés
  }
})();
