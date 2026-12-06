
//Keep shopping data in storage under the signed-in user's key
const shoppingKey = "mealManagerShopping_" + currentUser;

//Convert older saved string entries into the current item format
let shoppingItems = readSavedArray(shoppingKey).map((item) => {
    if (typeof item === "string") {
        return {
            name: item,
            packageCost: null,
            productTitle: ""
        };
    }
    return item;
});


//Save the current shopping list to browser storage
function saveShoppingList() {
    localStorage.setItem(shoppingKey, JSON.stringify(shoppingItems));
}

//Build the shopping rows and calculate the grocery total
function renderShoppingList() {
  const list = $("#shopping-list").empty();
  let total = 0;
  let itemsWithoutPrice = 0;

  if (shoppingItems.length === 0) {
    list.append(
      $("<li>")
        .addClass("list-group-item text-secondary")
        .text("Your shopping list is empty.")
    );
  }

  shoppingItems.forEach((item, index) => {
    const row = $("<li>").addClass(
      "list-group-item d-flex justify-content-between align-items-center"
    );

    const details = $("<div>");
    details.append($("<span>").text(item.name));

    const priceLabel = Number.isFinite(item.packageCost)
      ? `${item.productTitle}: ${formatCost(item.packageCost)}`
      : "Package estimate unavailable";

    details.append(
      $("<div>").addClass("small text-secondary").text(priceLabel)
    );

    if (Number.isFinite(item.packageCost)) {
      total += item.packageCost;
    } else {
      itemsWithoutPrice++;
    }

    const removeButton = $("<button>")
      .attr("type", "button")
      .addClass("btn btn-outline-danger btn-sm")
      .text("Remove")
      .on("click", function () {
        shoppingItems.splice(index, 1);
        saveShoppingList();
        renderShoppingList();
        showStatus("Ingredient removed.");
      });

    row.append(details, removeButton);
    list.append(row);
  });

  //Show a full total or a subtotal when some prices are unavailable
  if (shoppingItems.length === 0) {
    $("#shopping-total").text("Estimated grocery total: $0.00");
  } else if (itemsWithoutPrice > 0) {
    $("#shopping-total").text(
      `Priced items subtotal: ${formatCost(total)}; ` +
      `${itemsWithoutPrice} item(s) have no package estimate.`
    );
  } else {
    $("#shopping-total").text(
      `Estimated grocery total: ${formatCost(total)}`
    );
  }

  $("#clear-shopping").prop("disabled", shoppingItems.length === 0);
}

//Search Spoonacular for a product and use its package price when available
async function fetchPackageEstimate(ingredientName) {
  const name = ingredientName.trim().toLowerCase();
  const cacheKey = `mealManagerPackagePriceCache_${currentUser}`;

  let cache = {};
  try {
    cache = JSON.parse(localStorage.getItem(cacheKey) || "{}");
  } catch {
    cache = {};
  }

  if (cache[name]) {
    return cache[name];
  }

  const params = new URLSearchParams({
    query: name,
    // One result is enough because the app uses only the first priced product.
    number: "1",
    addProductInformation: "true",
    apiKey: window.SPOONACULAR_API_KEY
  });

  const response = await fetch(
    `https://api.spoonacular.com/food/products/search?${params}`
  );

  if (!response.ok) {
    throw new Error(`Product price lookup failed: ${response.status}`);
  }

  const data = await response.json();
  const product = (data.products || []).find(
    (candidate) => Number.isFinite(Number(candidate.price)) &&
      Number(candidate.price) > 0
  );

  if (!product) {
    return null;
  }

  // Product prices from this API are represented in cents.
  const estimate = {
    name: product.title,
    cost: Number(product.price) / 100
  };

  cache[name] = estimate;
  localStorage.setItem(cacheKey, JSON.stringify(cache));

  return estimate;
}


//Add missing ingredients and try to estimate each package price
async function addToShoppingList(ingredients) {
  let added = 0;
  let priceUpdated = 0;

  for (const ingredient of ingredients) {
    const name = ingredient.trim().toLowerCase();

    if (!name) {
      continue;
    }



    const existingItem = shoppingItems.find(
        (item) => item.name.toLowerCase() === name
    );

    if (existingItem) {
        if (!Number.isFinite(existingItem.packageCost)) {
            await new Promise((resolve) => setTimeout(resolve, 1100));

            try {
                const estimate = await fetchPackageEstimate(name);

                if (estimate) {
                existingItem.packageCost = estimate.cost;
                existingItem.productTitle = estimate.name;
                priceUpdated++;
                }
            } catch (error) {
                console.error(`Could not estimate package price for ${name}.`, error);
            }
        }

        continue;
        }

    await new Promise((resolve) => setTimeout(resolve, 1100));

    let estimate = null;

    try {
      estimate = await fetchPackageEstimate(name);
    } catch (error) {
      console.error(`Could not estimate package price for ${name}.`, error);
    }

    shoppingItems.push({
      name,
      packageCost: estimate?.cost ?? null,
      productTitle: estimate?.name ?? ""
    });

    added++;
  }

  saveShoppingList();
  renderShoppingList();

  showStatus(
    `${added} ingredient(s) added; ${priceUpdated} package price(s) updated.`
    );
}

//Connect the shopping form and clear button to their actions
$(function () {

    //Add one ingredient entered in the shopping form
    $("#shopping-form").on("submit", async function (event) {
        event.preventDefault();

        const ingredient = $("#shopping-input").val();
        await addToShoppingList([ingredient]);
        this.reset();
    });

    //Remove every saved shopping item
    $("#clear-shopping").on("click", function () {


            shoppingItems = [];

            saveShoppingList();
            renderShoppingList();
            showStatus("Shopping list cleared.");

    });

    //Show the saved list when the page opens
    renderShoppingList();
});
