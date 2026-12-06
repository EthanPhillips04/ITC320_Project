//Share the browser-local account list between the register and login pages.
$(function () {
  const users = JSON.parse(localStorage.getItem("mealManagerUsers") || "[]");

  //Register only new email addresses; accounts are local to this browser.
  $("#register-form").on("submit", function (event) {
    event.preventDefault();

    const email = $("#email").val().trim().toLowerCase();
    if (users.includes(email)) {
      $("#message").text("This email is already registered.");
      return;
    }

    users.push(email);
    localStorage.setItem("mealManagerUsers", JSON.stringify(users));
    $("#message").text("Account created successfully!");

    setTimeout(() => {
      window.location.href = "login.html";
    }, 1000);
  });

  //Allow sign-in only for an email registered in this browser.
  $("#login-form").on("submit", function (event) {
    event.preventDefault();

    const email = $("#email").val().trim().toLowerCase();
    if (!users.includes(email)) {
      $("#message").text("No account found with this email.");
      return;
    }

    sessionStorage.setItem("mealManagerCurrentUser", email);
    window.location.href = "index.html";
  });
});
