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

//Create the recipe card area that displays available price details
function createRecipeCostSection(recipe) {
  const section = document.createElement("div");
  section.className = "mt-3";

  const heading = document.createElement("h4");
  heading.className = "h6";
  heading.textContent = "Estimated ingredient costs";
  section.appendChild(heading);

  if (!recipe.priceEstimate) {
    const message = document.createElement("p");
    message.className = "small text-secondary";
    message.textContent = "Price estimate unavailable.";
    section.appendChild(message);
    return section;
  }

  const ingredients = recipe.priceEstimate.ingredients;

  ingredients.forEach((ingredient) => {
    const item = document.createElement("p");
    item.className = "small mb-1";

    const amount = ingredient.amount?.us;
    const quantity = amount
      ? `${amount.value} ${amount.unit} `
      : "";

    item.textContent =
      `${quantity}${ingredient.name}: ${formatCost(ingredient.price / 100)}`;

    section.appendChild(item);
  });

  const total = document.createElement("p");
  total.className = "fw-bold mt-2 mb-0";
  total.textContent =
    `Recipe total: ${formatCost(recipe.priceEstimate.total)} ` +
    `(${formatCost(recipe.priceEstimate.perServing)} per serving)`;

  section.appendChild(total);
  return section;
}
