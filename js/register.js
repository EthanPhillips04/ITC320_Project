
$(function () {

    //Load accounts already registered in this browser
    let users = JSON.parse(
        localStorage.getItem("mealManagerUsers") || "[]"
    );

    //Save a new email unless it has already been registered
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

        //Give the success message time to appear before opening the login page
        setTimeout(function () {
            window.location.href = "login.html";
        }, 1000);

    });

});
