//Add saved prices for unique ingredients or return null if a price is missing
function getIngredientListCost(ingredients) {
  const names = [...new Set(
    (ingredients || []).map((name) => name.trim().toLowerCase())
  )];

  if (names.length === 0) {
    return null;
  }

  const costs = names.map((name) => ingredientCosts[name]);

  if (costs.some((cost) => !Number.isFinite(cost))) {
    return null;
  }

  return costs.reduce((total, cost) => total + cost, 0);
}

//Format a numeric cost as a two-decimal dollar amount
function formatCost(cost) {
  return `$${cost.toFixed(2)}`;
}

function createRecipeCostSection(recipe) {
  const section = document.createElement("div");
  section.className = "mt-3";

  const heading = document.createElement("h4");
  heading.className = "h6";
  heading.textContent = "Estimated package costs";
  section.appendChild(heading);

  const estimate = recipe.packageEstimate;
  if (!estimate) {
    const message = document.createElement("p");
    message.className = "small text-secondary";
    message.textContent = "Package estimate unavailable.";
    section.appendChild(message);
    return section;
  }

  estimate.items.forEach((item) => {
    const row = document.createElement("p");
    row.className = "small mb-1";
    row.textContent = Number.isFinite(item.cost)
      ? `${item.productTitle}: ${formatCost(item.cost)}`
      : `${item.name}: package price unavailable`;
    section.appendChild(row);
  });

  const total = document.createElement("p");
  total.className = "fw-bold mt-2 mb-0";
  total.textContent = estimate.complete
    ? `Estimated cost to buy packages: ${formatCost(estimate.total)}`
    : "Package total incomplete; one or more prices are unavailable.";
  section.appendChild(total);

  return section;
}
