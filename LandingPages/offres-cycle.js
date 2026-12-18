(() => {
  "use strict";
  const tabs = document.getElementById("cycles");
  const info = document.getElementById("cycle-info");
  if (!tabs || !info) return;
  const money = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: 2 });
  const units = { hebdo: " / semaine", mensuel: " / mois", annuel: " / an" };
  const labels = {
    hebdo: "Les tarifs par semaine sont affichés, avec un minimum de 0,50 € sur Solo sans IA.",
    mensuel: "À l’année, vous payez l’équivalent de 10 mensualités sur 12.",
    annuel: "Tarifs annuels affichés : 10 mensualités au lieu de 12 pour chaque offre payante."
  };
  const cards = [...document.querySelectorAll(".offer-card[data-month-cents]")];
  const setCycle = (cycle) => {
    if (!Object.hasOwn(units, cycle)) return;
    info.textContent = labels[cycle];
    for (const card of cards) {
      const month = Number(card.dataset.monthCents);
      if (!Number.isSafeInteger(month) || month <= 0) continue;
      const price = card.querySelector(".price");
      const saving = card.querySelector(".annual-saving");
      if (!price || !saving) continue;
      const cents = cycle === "hebdo" ? Math.max(50, Math.round(month / 3)) : cycle === "annuel" ? month * 10 : month;
      price.textContent = money.format(cents / 100);
      const small = document.createElement("small");
      small.textContent = units[cycle];
      price.append(small);
      saving.hidden = cycle !== "annuel";
      saving.textContent = cycle === "annuel" ? money.format(month * 2 / 100) + " économisés par rapport à 12 mensualités" : "";
    }
  };
  tabs.addEventListener("change", (event) => {
    if (event.target.name === "cycle" && event.target.checked) setCycle(event.target.value);
  });
  tabs.hidden = false;
})();
