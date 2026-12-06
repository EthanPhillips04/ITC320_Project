//Calculate how many recipe ingredients are already in the pantry
function getMatchPercent(recipe) {
  if (Number.isFinite(recipe.matchPercent)) {
    return recipe.matchPercent;
  }

  const ingredients = recipe.ingredients || [];
  const matchingIngredients = ingredients.filter((ingredient) =>
    pantry.includes(ingredient.toLowerCase())
  );

  if (ingredients.length === 0) {
    return 0;
  }

  return Math.round((matchingIngredients.length / ingredients.length) * 100);
}

//Build recipe cards with match details, costs, planner, and shopping actions
function renderRecipes() {
  recipeList.replaceChildren();

  if (recipes.length === 0) {
    const message = document.createElement("p");
    message.className = "text-secondary";
    message.textContent =
      "Add pantry ingredients, then select ‘Find recipes using my pantry.’";
    recipeList.appendChild(message);
    return;
  }

  const sortedRecipes = [...recipes].sort(
    (recipeA, recipeB) => getMatchPercent(recipeB) - getMatchPercent(recipeA)
  );

  sortedRecipes.forEach((recipe) => {
    const matchPercent = getMatchPercent(recipe);
    const ingredients = recipe.ingredients || [];
    const missingIngredients = Array.isArray(recipe.missingIngredients)
      ? recipe.missingIngredients
      : ingredients.filter((ingredient) => !pantry.includes(ingredient.toLowerCase()));

    const column = document.createElement("div");
    column.className = "col-md-6 col-xl-4";

    const card = document.createElement("article");
    card.className = "card recipe-card h-100";

    const image = document.createElement("img");
    image.src = recipe.image;
    image.alt = recipe.name;
    image.className = "card-img-top";
    image.style.height = "180px";
    image.style.objectFit = "cover";

    const content = document.createElement("div");
    content.className = "card-body";

    const title = document.createElement("h3");
    title.className = "card-title h5";
    title.textContent = recipe.name;

    const timeText = recipe.minutes ? `${recipe.minutes} minutes · ` : "";
    const details = document.createElement("p");
    details.className = "small text-secondary";
    details.textContent = `${recipe.meal || "Recipe"} · ${timeText}${matchPercent}% match`;

    const missingIngredientsMessage = document.createElement("p");
    missingIngredientsMessage.className = "text-secondary small";
    missingIngredientsMessage.textContent = missingIngredients.length
      ? `Still need: ${missingIngredients.join(", ")}`
      : "You have everything for this recipe!";

    const costSection = createRecipeCostSection(recipe);

    const plannerControls = document.createElement("div");
    plannerControls.className = "mt-3";

    const daySelect = document.createElement("select");
    daySelect.className = "form-select form-select-sm mb-2";
    daySelect.setAttribute("aria-label", `Select a day of the week for ${recipe.name}`);
    daysOfWeek.forEach((day) => {
      const option = document.createElement("option");
      option.value = day;
      option.textContent = day;
      daySelect.appendChild(option);
    });

    const mealSelect = document.createElement("select");
    mealSelect.className = "form-select form-select-sm mb-2";
    mealSelect.setAttribute("aria-label", `Select a meal for ${recipe.name}`);
    mealTypes.forEach((meal) => {
      const option = document.createElement("option");
      option.value = meal;
      option.textContent = meal;
      mealSelect.appendChild(option);
    });

    const planButton = document.createElement("button");
    planButton.type = "button";
    planButton.className = "btn btn-success btn-sm";
    planButton.textContent = "Add to planner";
    planButton.addEventListener("click", () => {
      addRecipeToPlanner(recipe, daySelect.value, mealSelect.value);
      showStatus(`${recipe.name} planned for ${daySelect.value} ${mealSelect.value}.`);
    });

    plannerControls.append(daySelect, mealSelect, planButton);

    const shoppingButton = document.createElement("button");
    shoppingButton.type = "button";
    shoppingButton.className = "btn btn-outline-success btn-sm w-100 mt-3";
    shoppingButton.textContent = "Add missing ingredients to shopping list";
    shoppingButton.disabled = missingIngredients.length === 0;
    shoppingButton.addEventListener("click", () => {
      addToShoppingList(missingIngredients);
    });

    content.append(
      title,
      details,
      missingIngredientsMessage,
      costSection,
      plannerControls,
      shoppingButton
    );

    card.append(image, content);
    column.appendChild(card);
    recipeList.appendChild(column);
  });
}

findRecipesButton.addEventListener("click", searchSpoonacular);


//Find recipes that use the saved pantry ingredients and estimate their costs
async function searchSpoonacular() {
  if (!window.SPOONACULAR_API_KEY) {
    showStatus("Add your Spoonacular key to js/config.js first.");
    return;
  }

  if (pantry.length === 0) {
    showStatus("Add at least one pantry ingredient before searching.");
    return;
  }

  findRecipesButton.disabled = true;
  showStatus("Searching Spoonacular…", 0);

  try {
    const parameters = new URLSearchParams({
      ingredients: pantry.join(","),
      number: "5",
      ranking: "1",
      apiKey: window.SPOONACULAR_API_KEY
    });

    const response = await fetch(
      `https://api.spoonacular.com/recipes/findByIngredients?${parameters}`
    );

    if (!response.ok) {
      throw new Error(`Spoonacular returned error ${response.status}`);
    }

    const results = await response.json();
    recipes = results.map((recipe) => {
      const usedIngredients = recipe.usedIngredients || [];
      const missedIngredients = recipe.missedIngredients || [];
      const totalIngredients = usedIngredients.length + missedIngredients.length;

      return {
        id: recipe.id,
        name: recipe.title,
        meal: "Recipe",
        minutes: null,
        image: recipe.image,
        ingredients: [...usedIngredients, ...missedIngredients].map(
          (ingredient) => ingredient.name.toLowerCase()
        ),
        missingIngredients: missedIngredients.map((ingredient) => ingredient.name),
        matchPercent: totalIngredients
          ? Math.round((usedIngredients.length / totalIngredients) * 100)
          : 0
      };
    });
    renderRecipes();

    for (let index = 0; index < recipes.length; index++) {
      const recipe = recipes[index];
      showStatus(`Estimating package costs (${index + 1} of ${recipes.length})…`, 0);

      //Remove duplicate ingredient names so each package is counted once
      const names = [...new Set(
        (recipe.ingredients || []).map((name) => name.trim().toLowerCase())
      )];

      const items = [];

      for (const name of names) {
        try {
          const estimate = await fetchPackageEstimate(name);
          items.push({
            name,
            productTitle: estimate?.name || "",
            cost: estimate?.cost ?? null
          });
        } catch (error) {
          console.error(`Could not estimate a package price for ${name}:`, error);
          items.push({ name, productTitle: "", cost: null });
        }

        //Space requests to reduce bursts against the API rate limit
        await new Promise((resolve) => setTimeout(resolve, 1100));
      }

      const pricedItems = items.filter((item) => Number.isFinite(item.cost));
      const complete = pricedItems.length === items.length;

      recipe.packageEstimate = {
        items,
        complete,
        total: complete
          ? pricedItems.reduce((sum, item) => sum + item.cost, 0)
          : null
      };
    }
    renderRecipes();

    showStatus(recipes.length
      ? `Found ${recipes.length} recipes.`
      : "No recipes found for those ingredients.");
  } catch (error) {
    console.error(error);
    showStatus(`Could not load recipes: ${error.message}`);
  } finally {
    findRecipesButton.disabled = false;
  }
}

const allRecipeList = document.querySelector("#all-recipe-list");

document.querySelector("#all-recipe-search").addEventListener("submit", async (event) => {
  event.preventDefault();

  const query = document.querySelector("#all-recipe-query").value.trim();
  if (!query) return;

  if (!window.SPOONACULAR_API_KEY) {
    showStatus("Add your Spoonacular key to js/config.js first.");
    return;
  }

  allRecipeList.replaceChildren();
  showStatus("Searching recipes…", 0);

  const params = new URLSearchParams({
    query,
    number: "12",
    apiKey: window.SPOONACULAR_API_KEY
  });

  try {
    const response = await fetch(
      `https://api.spoonacular.com/recipes/complexSearch?${params}`
    );

    if (!response.ok) {
      throw new Error(`Spoonacular returned error ${response.status}`);
    }

    const data = await response.json();

    if (!data.results?.length) {
      showStatus("No recipes found. Try another search.");
      return;
    }

    data.results.forEach((recipe) => {
      const column = document.createElement("div");
      column.className = "col-md-6 col-xl-4";

      const card = document.createElement("article");
      card.className = "card h-100";

      const image = document.createElement("img");
      image.className = "card-img-top";
      image.src = recipe.image;
      image.alt = recipe.title;
      image.style.height = "180px";
      image.style.objectFit = "cover";

      const body = document.createElement("div");
      body.className = "card-body";

      const title = document.createElement("h3");
      title.className = "card-title h5";
      title.textContent = recipe.title;

      body.appendChild(title);
      card.append(image, body);
      column.appendChild(card);
      allRecipeList.appendChild(column);
    });

    showStatus(`Showing ${data.results.length} recipes.`);
  } catch (error) {
    console.error(error);
    showStatus(`Could not load recipes: ${error.message}`);
  }
});
