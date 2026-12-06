$(function () {
  //Render saved app data after every feature script has loaded
  renderPantry();
  renderRecipes();
  renderPlanner();

  //Sign out the current user and return to the login page
  $("#logout-btn").on("click", function () {
    sessionStorage.removeItem("mealManagerCurrentUser");
    window.location.replace("login.html");
  });

  //Switch tabs and clear messages from the section being left
  $(".nav-link").on("click", function () {
    clearStatus();

    const section = $(this).data("section");

    $(".app-section").addClass("d-none");
    $("#" + section).removeClass("d-none");
    $(".nav-link").removeClass("active");
    $(this).addClass("active");
  });
});
