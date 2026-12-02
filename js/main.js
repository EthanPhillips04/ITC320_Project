//HTML elements JS will use
const form = document.querySelector("#pantry-form");
const ingredientInput = document.querySelector("#ingredient-input");
const pantryList = document.querySelector("#pantry-list");
const recipeList = document.querySelector("#recipe-list");
const statusMessage = document.querySelector("#status-message");
const findRecipesButton = document.querySelector("#find-recipes");
const weeklyPlanner = document.querySelector("#weekly-planner");
const currentUser = sessionStorage.getItem("mealManagerCurrentUser");
const pantryKey = "mealManagerPantry_" + currentUser;
const plannerKey = "mealManagerPlanner_" + currentUser;
const ingredientCostsKey = "mealManagerIngredientCosts_" + currentUser;

//daysOfWeek & mealTypes to create the planner's day and meal dropdowns
const daysOfWeek = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

const mealTypes = ["Breakfast", "Lunch", "Dinner"];

// Read an array of saved data from the browser
// If there is no saved data, or the saved data is invalid, start with an empty array
function readSavedArray(storageKey) {
  try {
    const savedData = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(savedData) ? savedData : [];
  } catch (error) {
    console.error(`Could not read saved data for ${storageKey}.`, error);
    return [];
  }
}

//These arrays can change while the app is running, so they use "let"
let pantry = readSavedArray(pantryKey);
let plannedMeals = readSavedArray(plannerKey);
let recipes = [];
let ingredientCosts = {};

try {
  ingredientCosts = JSON.parse(localStorage.getItem(ingredientCostsKey) || "{}");
} catch (error) {
  console.error("Could not read saved ingredient costs.", error);
}

//Saves pantry array in this browser as JSON
function savePantry() {
    localStorage.setItem(pantryKey, JSON.stringify(pantry));
}

function saveIngredientCosts() {
  localStorage.setItem(ingredientCostsKey, JSON.stringify(ingredientCosts));
} 

function getIngredientListCost(ingredients) {
  const names = [...new Set(
    (ingredients || []).map((name) => name.trim().toLowerCase())
  )];
if (names.length === 0) {
  return null;
}

const costs = names.map((name) => ingredientCosts[name]);

//returns null if any ingredient cost is missing, otherwise returns total cost
if (costs.some((cost) => !Number.isFinite(cost))) {
  return null;
} return costs.reduce((total, cost) => total + cost, 0); }

function formatCost(cost) {
  return `$${cost.toFixed(2)}`;
}

//Displays all pantry ingredients on the page
function renderPantry() {
    pantryList.replaceChildren();

    pantry.forEach((ingredient, index) => {

        const item = document.createElement("li");
        item.className = "list-group-item d-flex justify-content-between align-items-center";

        const name = document.createElement("span");
        name.textContent = ingredient;

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "btn btn-outline-danger btn-sm";
        removeButton.textContent = "Remove";

        removeButton.addEventListener("click", function () {
            pantry.splice(index, 1);

            savePantry();
            renderPantry();

            recipes = [];
            renderRecipes();

            statusMessage.textContent = "Ingredient removed.";
        });

        item.append(name, removeButton);
        pantryList.appendChild(item);
    });
}

//Calculates the percentage of recipe ingredients that are in the pantry
function getMatchPercent(recipe) {
  // Spoonacular recipes receive a percentage when the API data is converted below.
  if (Number.isFinite(recipe.matchPercent)) {
    return recipe.matchPercent;
  }

  //This fallback calculates the percentage by comparing ingredient names
  const ingredients = recipe.ingredients || [];
  const matchingIngredients = ingredients.filter((ingredient) =>
    pantry.includes(ingredient.toLowerCase())
  );

  if (ingredients.length === 0) {
    return 0;
  }

  return Math.round(
    (matchingIngredients.length / ingredients.length) * 100
  );
}

//Displays recipe cards, ordering the best pantry matches first
function renderRecipes() {
  recipeList.replaceChildren();

  //Shows a message before the first successful recipe search
  if (recipes.length === 0) {
    const message = document.createElement("p");
    message.className = "text-secondary";
    message.textContent =
      "Add pantry ingredients, then select “Find recipes using my pantry.”";
    recipeList.appendChild(message);
    return;
  }

  //Sorts a copy so the original recipes array stays unchanged
  const sortedRecipes = [...recipes].sort(
    (recipeA, recipeB) =>
      getMatchPercent(recipeB) - getMatchPercent(recipeA)
  );

  sortedRecipes.forEach((recipe) => {
    const matchPercent = getMatchPercent(recipe);
    const ingredients = recipe.ingredients || [];

    //Spoonacular supplies missing ingredients, fallback compares
    //the recipe's ingredient names with the pantry
    const missingIngredients = Array.isArray(recipe.missingIngredients)
      ? recipe.missingIngredients
      : ingredients.filter(
          (ingredient) => !pantry.includes(ingredient.toLowerCase())
        );

    //Bootstrap grid column: half width on medium screens,
    //one-third width on extra-large screens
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

    //Shows a time only if the recipe object has one
    const timeText = recipe.minutes ? `${recipe.minutes} minutes · ` : "";
    const details = document.createElement("p");
    details.className = "small text-secondary";
    details.textContent =
      `${recipe.meal || "Recipe"} · ${timeText}${matchPercent}% match`;

    const missingIngredientsMessage = document.createElement("p");
    missingIngredientsMessage.className = "text-secondary small";
    missingIngredientsMessage.textContent = missingIngredients.length
      ? `Still need: ${missingIngredients.join(", ")}`
      : "You have everything for this recipe!";

    //Lets user enter estimated cost of each ingredient used.
    const costSection = document.createElement("div");
    costSection.className = "mt-3";

    const costHeading = document.createElement("h4");
    costHeading.className = "h6";
    costHeading.textContent = "Ingredient Costs";
    costSection.appendChild(costHeading);

    const recipeIngredients = [...new Set (
      (recipe.ingredients || []).map((name) => name.trim().toLowerCase())
    )];;

    recipeIngredients.forEach((ingredientName) => {
      const label = document.createElement("label");
      label.className = "form-label small mb-1";
      label.textContent = `${ingredientName} cost ($)`;

      const costInput = document.createElement("input");
      costInput.type = "number";
      costInput.min = "0";
      costInput.step = "0.01";
      costInput.className = "form-control form-control-sm mb-2";
      costInput.setAttribute("aria-label", `Enter cost for ${ingredientName}`);

      if (Number.isFinite(ingredientCosts[ingredientName])) {
        costInput.value = ingredientCosts[ingredientName].toFixed(2);
      }

      costInput.addEventListener("input", () => {
        if (costInput.value === "") {
          delete ingredientCosts[ingredientName];
        } else {
          ingredientCosts[ingredientName] = Number(costInput.value);
        }

        saveIngredientCosts();
        updateRecipeCost();
        renderPlanner();
      });

      costSection.append(label, costInput);
    });

    const recipeCostText = document.createElement("p");
    recipeCostText.className = "fw-bold mb-0";
    costSection.appendChild(recipeCostText);

    function updateRecipeCost() {
      const cost = getIngredientListCost(recipeIngredients);
      recipeCostText.textContent = cost === null
      ? "Estimated recipe cost: add a cost for every ingredient"
      : `Estimated recipe cost: ${formatCost(cost)}`;
    }

    updateRecipeCost();

    //Creates the planner's day and meal dropdowns
    const plannerControls = document.createElement("div");
    plannerControls.className = "mt-3";

    const daySelect = document.createElement("select");
    daySelect.className = "form-select form-select-sm mb-2";
    daySelect.setAttribute(
      "aria-label",
      `Select a day of the week for ${recipe.name}`
    );

    daysOfWeek.forEach((day) => {
      const option = document.createElement("option");
      option.value = day;
      option.textContent = day;
      daySelect.appendChild(option);
    });

    const mealSelect = document.createElement("select");
    mealSelect.className = "form-select form-select-sm mb-2";
    mealSelect.setAttribute(
      "aria-label",
      `Select a meal for ${recipe.name}`
    );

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

    //Adds the chosen recipe to the selected day and meal
    planButton.addEventListener("click", () => {
      addRecipeToPlanner(recipe, daySelect.value, mealSelect.value);
      statusMessage.textContent =
        `${recipe.name} planned for ${daySelect.value} ${mealSelect.value}.`;
    });

    plannerControls.append(daySelect, mealSelect, planButton);

    //Puts all recipe information and controls into the card
    content.append(
      title,
      details,
      missingIngredientsMessage,
      costSection,
      plannerControls
    );

    card.append(image, content);
    column.appendChild(card);
    recipeList.appendChild(column);
  });
}

//Saves the current weekly plan in this browser as JSON
function savePlanner() {
    localStorage.setItem(plannerKey, JSON.stringify(plannedMeals));
}

//Adds a recipe to a day and meal slot
//If that slot already has a recipe, replace it
function addRecipeToPlanner(recipe, day, meal) {
  const plannedItem = {
    day,
    meal,
    recipeId: recipe.id,
    recipeName: recipe.name,
    ingredients: [...new Set(
      (recipe.ingredients || []).map((name) => name.trim().toLowerCase())
    )]
  };

  const existingIndex = plannedMeals.findIndex(
    (item) => item.day === day && item.meal === meal
  );

  if (existingIndex >= 0) {
    plannedMeals[existingIndex] = plannedItem;
  } else {
    plannedMeals.push(plannedItem);
  }

  savePlanner();
  renderPlanner();
}

//Displays all seven days and their breakfast, lunch, and dinner slots
function renderPlanner() {
  const weeklyCostTotal = document.querySelector("#weekly-cost-total");
  let totalCost = 0;
  let hasMissingCost = false;

  weeklyPlanner.replaceChildren();

  daysOfWeek.forEach((day) => {
    const column = document.createElement("div");
    column.className = "col-md-6 col-xl-4";

    const dayCard = document.createElement("section");
    dayCard.className = "card h-100";

    const cardBody = document.createElement("div");
    cardBody.className = "card-body";

    const heading = document.createElement("h3");
    heading.className = "h5";
    heading.textContent = day;
    cardBody.appendChild(heading);

    mealTypes.forEach((meal) => {
      const slot = document.createElement("div");
      slot.className = "border-top py-2";

      const mealLabel = document.createElement("strong");
      mealLabel.textContent = meal;
      slot.appendChild(mealLabel);

      const plannedItem = plannedMeals.find(
        (item) => item.day === day && item.meal === meal
      );

      if (plannedItem) {
        const recipeName = document.createElement("p");
        recipeName.className = "mb-1";

        //The fallback supports plan entries saved by the earlier version,
        //which used the property name "RecipeName"
        recipeName.textContent =
          plannedItem.recipeName ||
          plannedItem.RecipeName ||
          "Planned recipe";

        const mealCost = getIngredientListCost(plannedItem.ingredients);

        const costText = document.createElement("p");
        costText.className = "small mb-1";

        if(mealCost === null) {
          costText.textContent = "Meal cost: add costs for all ingredients";
          hasMissingCost = true;
        } else {
          costText.textContent = `Meal cost: ${formatCost(mealCost)}`;
          totalCost += mealCost;
        }

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "btn btn-sm btn-outline-danger";
        removeButton.textContent = "Remove";

        removeButton.addEventListener("click", () => {
          plannedMeals = plannedMeals.filter(
            (item) => !(item.day === day && item.meal === meal)
          );

          savePlanner();
          renderPlanner();
        });

        slot.append(recipeName, costText,removeButton);
      } else {
        const emptySlotMessage = document.createElement("p");
        emptySlotMessage.className = "text-secondary small mb-0";
        emptySlotMessage.textContent = "Nothing planned.";
        slot.appendChild(emptySlotMessage);
      }

      cardBody.appendChild(slot);
    });

    dayCard.appendChild(cardBody);
    column.appendChild(dayCard);
    weeklyPlanner.appendChild(column);
  });
  if (plannedMeals.length === 0) {
  weeklyCostTotal.textContent = "Total meal cost: $0.00";
} else if (hasMissingCost) {
  weeklyCostTotal.textContent =
    `Priced meals total: ${formatCost(totalCost)} — add missing ingredient costs for the full total.`;
} else {
  weeklyCostTotal.textContent =
    `Total meal cost: ${formatCost(totalCost)}`;
}
}

//When the pantry form is submitted, add the typed ingredient
form.addEventListener("submit", (event) => {
  //Stops the browser from reloading the page when the form is submitted
  event.preventDefault();

  //Removes extra spaces and use lowercase for consistency
  const ingredient = ingredientInput.value.trim().toLowerCase();

  if (!ingredient) {
    return;
  }

  if (pantry.includes(ingredient)) {
    statusMessage.textContent = `${ingredient} is already in your pantry.`;
  } else {
    pantry.push(ingredient);
    savePantry();
    renderPantry();
    renderRecipes();
    statusMessage.textContent = "Ingredient added.";
  }

  form.reset();
  ingredientInput.focus();
});

//Clicking the search button starts the Spoonacular request
findRecipesButton.addEventListener("click", searchSpoonacular);

//Searches Spoonacular for recipes that use the pantry ingredients
async function searchSpoonacular() {
  if (!window.SPOONACULAR_API_KEY) {
    statusMessage.textContent =
      "Add your Spoonacular key to js/config.js first.";
    return;
  }

  if (pantry.length === 0) {
    statusMessage.textContent =
      "Add at least one pantry ingredient before searching.";
    return;
  }

  //Disables the button while searching so it can't be clicked repeatedly
  findRecipesButton.disabled = true;
  statusMessage.textContent = "Searching Spoonacular…";

  try {
    //URLSearchParams formats the ingredients and API key for the request URL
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

    //Converts the response from JSON text into JavaScript data
    const results = await response.json();

    //Converts Spoonacular's property names to the names our page uses
    const apiRecipes = results.map((recipe) => {
      const usedIngredients = recipe.usedIngredients || [];
      const missedIngredients = recipe.missedIngredients || [];
      const totalIngredients =
        usedIngredients.length + missedIngredients.length;

      return {
        id: recipe.id,
        name: recipe.title,
        meal: "Recipe",
        minutes: null,
        image: recipe.image,
        ingredients: [...usedIngredients, ...missedIngredients].map(
          (ingredient) => ingredient.name.toLowerCase()
        ),
        missingIngredients: missedIngredients.map(
          (ingredient) => ingredient.name
        ),
        matchPercent: totalIngredients
          ? Math.round(
              (usedIngredients.length / totalIngredients) * 100
            )
          : 0
      };
    });

    recipes = apiRecipes;
    renderRecipes();

//Error checks & updates
    statusMessage.textContent = apiRecipes.length
      ? `Found ${apiRecipes.length} recipes.`
      : "No recipes found for those ingredients.";
  } catch (error) {
    console.error(error);

    statusMessage.textContent =
      `Could not load recipes: ${error.message}`;
  } finally {
    //Re-enables the search button whether the request worked or failed
    findRecipesButton.disabled = false;
  }
}
//Logout button 
$(function () {

    $("#logout-btn").on("click", function () {
              console.log("Logout button clicked");

        sessionStorage.removeItem("mealManagerCurrentUser");
        window.location.replace("login.html");
    });

});

//Draws the saved pantry and planner when the page first opens
//Recipes will appear after a successful Spoonacular search
renderPantry();
renderRecipes();
renderPlanner();
