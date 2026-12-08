(() => {
  const select = document.getElementById('profil-select');
  const cta = document.getElementById('offre-cta');
  const contexts = [...document.querySelectorAll('.recommandation-simple[data-profil]')];
  if (!select || !cta) return;
  const render = () => {
    const key = new URL(location.href).searchParams.get('profil');
    const chosen = contexts.find(el => el.dataset.profil === key);
    select.value = chosen?.dataset.profil || '';
    contexts.forEach(el => { el.hidden = el !== chosen; });
    document.querySelectorAll('.persona-highlight').forEach(el => el.classList.remove('persona-highlight'));
    const school = key === 'etablissement' && chosen;
    const card = chosen?.dataset.carte;
    document.getElementById(card || '')?.classList.add('persona-highlight');
    cta.href = school ? 'profil-etablissement.html#contact-etablissement' : card ? '#' + card : '#comparer';
    cta.textContent = school ? 'Discuter de mon projet' : card === 'gratuit' ? 'Explorer l’offre gratuite' : card ? 'Voir l’offre ' + chosen.dataset.nom : 'Comparer les offres';
  };
  select.hidden = false;
  document.querySelector('label[for="profil-select"]').hidden = false;
  select.addEventListener('change', () => {
    const url = new URL(location.href);
    if (select.value) url.searchParams.set('profil', select.value); else url.searchParams.delete('profil');
    history.pushState(null, '', url.href);
    render();
  });
  const links = [...document.querySelectorAll('a[data-continuer]')].map(a => [a,new URL(a.href)]);
  function syncChoice() {
    const cycle = document.querySelector('input[name="cycle"]:checked')?.value || 'mensuel';
    for (const [a,url] of links) {
      url.searchParams.set('cycle',cycle);
      a.href = url.href;
    }
  }
  document.getElementById('cycles')?.addEventListener('change', syncChoice);
  addEventListener('popstate', render);
  function openDetails(hash) {
    document.getElementById(hash.slice(1))?.querySelector('.plan-details')?.setAttribute('open','');
  }
  cta.addEventListener('click', () => { if (cta.pathname === location.pathname) openDetails(cta.hash); });
  addEventListener('hashchange', () => openDetails(location.hash));
  openDetails(location.hash);
  render();
  syncChoice();
})();
