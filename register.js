
$(function () {

    let users = JSON.parse(
        localStorage.getItem("mealManagerUsers") || "[]"
    );

    $("#register-form").on("submit", function (event) {

        event.preventDefault();

        const email = $("#email").val().trim().toLowerCase();

        if (users.includes(email)) {
            $("#message").text("This email is already registered.");
            return;
        }

        users.push(email);

        localStorage.setItem(
            "mealManagerUsers",
            JSON.stringify(users)
        );

        $("#message").text("Account created successfully!");

        setTimeout(function () {
            window.location.href = "login.html";
        }, 1000);

    });

});
