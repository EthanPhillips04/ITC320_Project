//Save the current weekly meal plan for this user
function savePlanner() {
  localStorage.setItem(plannerKey, JSON.stringify(plannedMeals));
}

//Add a recipe to a day and meal slot, replacing that slot if occupied
function addRecipeToPlanner(recipe, day, meal) {
  const plannedItem = {
    day,
    meal,
    recipeId: recipe.id,
    recipeName: recipe.name,
    ingredients: [...new Set(
      (recipe.ingredients || []).map((name) => name.trim().toLowerCase())
    )],
    estimatedCost: recipe.packageEstimate?.total ?? null,
    costBasis: "package"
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

//Build the planner cards and total the costs that are available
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
        recipeName.textContent =
          plannedItem.recipeName || plannedItem.RecipeName || "Planned recipe";

        const mealCost = plannedItem.costBasis === "package" &&
          Number.isFinite(plannedItem.estimatedCost)
            ? plannedItem.estimatedCost
            : null;

        const costText = document.createElement("p");
        costText.className = "small mb-1";

        if (mealCost === null) {
          costText.textContent = "Package estimate unavailable for this recipe.";
          hasMissingCost = true;
        } else {
          costText.textContent = `Estimated package cost: ${formatCost(mealCost)}`;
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

        slot.append(recipeName, costText, removeButton);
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
    weeklyCostTotal.textContent = "Total package cost: $0.00";
  } else if (hasMissingCost) {
    weeklyCostTotal.textContent =
      `Priced package subtotal: ${formatCost(totalCost)}; one or more estimates are unavailable.`;
  } else {
    weeklyCostTotal.textContent = `Total package cost: ${formatCost(totalCost)}`;
  }
}
