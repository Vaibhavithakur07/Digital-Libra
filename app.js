
/* =====================================================
   DIGITAL LIBRA
   PAGE 01 : LOGIN PAGE JAVASCRIPT
===================================================== */


/* 1. SELECT HTML ELEMENTS */

const loginForm = document.getElementById("loginForm");

const emailInput = document.getElementById("email");

const passwordInput = document.getElementById("password");

const togglePassword = document.getElementById("togglePassword");

const loginMessage = document.getElementById("loginMessage");

const forgotPassword = document.getElementById("forgotPassword");


/* 2. SHOW / HIDE PASSWORD */

togglePassword.addEventListener("click", function () {

    if (passwordInput.type === "password") {

        passwordInput.type = "text";

        togglePassword.textContent = "Hide";

        togglePassword.setAttribute("aria-label", "Hide password");

    } else {

        passwordInput.type = "password";

        togglePassword.textContent = "Show";

        togglePassword.setAttribute("aria-label", "Show password");

    }

});


/* 3. DISPLAY MESSAGE */

function showMessage(message, type) {

    loginMessage.textContent = message;

    loginMessage.className = "login-message " + type;

}


/* 4. LOGIN FORM VALIDATION */

loginForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const email = emailInput.value.trim();

    const password = passwordInput.value.trim();


    // Check empty fields

    if (email === "" || password === "") {

        showMessage(
            "Please enter your email and password.",
            "error"
        );

        return;

    }


    // Check email format

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {

        showMessage(
            "Please enter a valid email address.",
            "error"
        );

        emailInput.focus();

        return;

    }


    // Frontend demonstration only

    showMessage(
        "Form validated successfully. Backend authentication is not connected yet.",
        "success"
    );

});


/* 5. FORGOT PASSWORD */

forgotPassword.addEventListener("click", function (event) {

    event.preventDefault();

    const email = emailInput.value.trim();

    if (email === "") {

        showMessage(
            "Please enter your email address first.",
            "error"
        );

        emailInput.focus();

        return;

    }

    showMessage(
        "Password recovery requires a connected authentication service.",
        "success"
    );

});


/* 6. CLEAR MESSAGE WHEN USER TYPES */

emailInput.addEventListener("input", function () {

    loginMessage.textContent = "";

});


passwordInput.addEventListener("input", function () {

    loginMessage.textContent = "";

});
