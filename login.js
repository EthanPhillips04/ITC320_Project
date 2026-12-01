
$(function () {

    let users = JSON.parse(
        localStorage.getItem("mealManagerUsers") || "[]"
    );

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
