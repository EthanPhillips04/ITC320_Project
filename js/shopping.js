
// User-specific shopping list storage
const shoppingKey = "mealManagerShopping_" + currentUser;

let shoppingItems = readSavedArray(shoppingKey);

// Convert previously saved shopping list objects into strings
shoppingItems = shoppingItems.map(function (item) {
    return typeof item === "string" ? item : item.name;
});

// Save shopping list
function saveShoppingList() {
    localStorage.setItem(shoppingKey, JSON.stringify(shoppingItems));
}

// Display shopping list
function renderShoppingList() {

    $("#shopping-list").empty();

    if (shoppingItems.length === 0) {
        $("#shopping-list").append(
            $("<li>")
                .addClass("list-group-item text-secondary")
                .text("Your shopping list is empty.")
        );
    }

    shoppingItems.forEach(function (item, index) {

        const row = $("<li>").addClass(
            "list-group-item d-flex justify-content-between align-items-center"
        );
        const name = $("<span>").text(item);

        // Remove button
        const removeButton = $("<button>")
            .attr("type", "button")
            .addClass("btn btn-outline-danger btn-sm")
            .text("Remove");

        removeButton.on("click", function () {

            shoppingItems.splice(index, 1);

            saveShoppingList();
            renderShoppingList();

            showStatus("Ingredient removed.");
        });

        row.append(name, removeButton);

        $("#shopping-list").append(row);
    });
    $("#clear-shopping").prop("disabled", shoppingItems.length === 0);
}

// Add ingredients to shopping list
function addToShoppingList(ingredients) {

    let added = 0;

    ingredients.forEach(function (ingredient) {

        const name = ingredient.trim().toLowerCase();

        if (!name) {
            return;
        }

        if (!shoppingItems.includes(name)) {
            shoppingItems.push(name);
            added++;
        }
    });

    saveShoppingList();
    renderShoppingList();

    if (added > 0) {
        showStatus(`${added} ingredient(s) added to shopping list.`);
    } else {
        showStatus("No new ingredients to add.");
    }

}

// Shopping list event listeners
$(function () {

    // Manually add an ingredient
    $("#shopping-form").on("submit", function (event) {

        event.preventDefault();

        const ingredient = $("#shopping-input").val();

        addToShoppingList([ingredient]);
        this.reset();
    });

    // Clear entire shopping list
    $("#clear-shopping").on("click", function () {

        
            shoppingItems = [];

            saveShoppingList();
            renderShoppingList();
            showStatus("Shopping list cleared.");
        
    });

    // Display saved shopping list
    renderShoppingList();
});