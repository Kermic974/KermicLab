(() => {
  const show = document.getElementById('aide-choix');
  const q = new URL(location.href).searchParams;
  const labels = new Map([['gratuit','Gratuit'],['solo-base','Solo sans IA'],['solo-ia','Solo avec IA'],['parent','Parent'],['enseignant','Enseignant'],['parent-prof','Parent + Enseignant']]);
  const cycles = new Map([['hebdo','hebdomadaire'],['mensuel','mensuelle'],['annuel','annuelle']]);
  const label = labels.get(q.get('offre'));
  const cycle = cycles.get(q.get('cycle'));
  if (!show || !label) return;
  show.textContent = 'Pour mémoire : ' + label + (cycle && q.get('offre') !== 'gratuit' ? ', période ' + cycle : '') + '. Cette préférence n’est pas transmise à Mon Compte.';
  show.hidden = false;
})();
