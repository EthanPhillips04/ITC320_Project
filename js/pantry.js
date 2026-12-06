//Save the current pantry for this signed-in user
function savePantry() {
  localStorage.setItem(pantryKey, JSON.stringify(pantry));
}

//Rebuild the pantry list and connect each remove button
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

    removeButton.addEventListener("click", () => {
      pantry.splice(index, 1);
      savePantry();
      renderPantry();

      recipes = [];
      renderRecipes();
      showStatus("Ingredient removed.");
    });

    item.append(name, removeButton);
    pantryList.appendChild(item);
  });
}

//Add a typed ingredient unless it is empty or already saved
form.addEventListener("submit", (event) => {
  event.preventDefault();

  const ingredient = ingredientInput.value.trim().toLowerCase();
  if (!ingredient) {
    return;
  }

  if (pantry.includes(ingredient)) {
    showStatus(`${ingredient} is already in your pantry.`);
  } else {
    pantry.push(ingredient);
    savePantry();
    renderPantry();
    renderRecipes();
    showStatus("Ingredient added.");
  }

  form.reset();
  ingredientInput.focus();
});
