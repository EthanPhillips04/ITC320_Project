//Store shared page elements so feature files can use the same controls
const form = document.querySelector("#pantry-form");
const ingredientInput = document.querySelector("#ingredient-input");
const pantryList = document.querySelector("#pantry-list");
const recipeList = document.querySelector("#recipe-list");
const findRecipesButton = document.querySelector("#find-recipes");
const weeklyPlanner = document.querySelector("#weekly-planner");

//Use the signed-in email to keep each household's saved data separate
const currentUser = sessionStorage.getItem("mealManagerCurrentUser");
const pantryKey = `mealManagerPantry_${currentUser}`;
const plannerKey = `mealManagerPlanner_${currentUser}`;
const ingredientCostsKey = `mealManagerIngredientCosts_${currentUser}`;

//List the planner days and meal slots used to build the weekly view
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

//Load each signed-in user's saved data before feature scripts use it.
let pantry = readSavedArray(pantryKey);
let plannedMeals = readSavedArray(plannerKey);
let recipes = [];
let ingredientCosts = readSavedObject(ingredientCostsKey);

//Read a saved list and recover safely if browser storage is invalid
function readSavedArray(storageKey) {
  try {
    const savedData = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(savedData) ? savedData : [];
  } catch (error) {
    console.error(`Could not read saved data for ${storageKey}.`, error);
    return [];
  }
}

//Read a saved object and recover safely if browser storage is invalid
function readSavedObject(storageKey) {
  try {
    const savedData = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return savedData && typeof savedData === "object" && !Array.isArray(savedData)
      ? savedData
      : {};
  } catch (error) {
    console.error(`Could not read saved data for ${storageKey}.`, error);
    return {};
  }
}

//Track the message timer so new messages replace old ones
let statusTimer;
let currentStatusElement = null;

function showStatus(message, duration = 5000) {
  clearTimeout(statusTimer);

  const activeSection = document.querySelector(
    ".app-section:not(.d-none)"
  );
  currentStatusElement = activeSection?.querySelector(".section-status");

  if (!currentStatusElement) {
    return;
  }

  currentStatusElement.textContent = message;

  if (duration > 0) {
    statusTimer = setTimeout(clearStatus, duration);
  }
}

function clearStatus() {
  clearTimeout(statusTimer);

  document.querySelectorAll(".section-status").forEach((element) => {
    element.textContent = "";
  });

  currentStatusElement = null;
}
