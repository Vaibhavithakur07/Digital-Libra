
(function () {
  "use strict";

  /* ---------- Settings ---------- */
  var DASHBOARD_URL = "dashboard.html";
  var SESSION_HOURS = 8;
  var MAX_ATTEMPTS = 5;
  var LOCK_SECONDS = 30;

  /* ---------- Elements ---------- */
  var form = document.getElementById("loginForm");
  var emailInput = document.getElementById("email");
  var passwordInput = document.getElementById("password");
  var errorMsg = document.getElementById("errorMsg");
  var togglePass = document.getElementById("togglePass");
  var loginBtn = form ? form.querySelector(".login-btn") : null;

  if (!form || !emailInput || !passwordInput || !errorMsg || !loginBtn) {
    return;
  }

  /* ---------- Safe Storage Helpers ---------- */
  function store(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }

  function read(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {}
  }

  /* ---------- Session Management ---------- */

  function clearSession() {
    remove("pigmyLoggedIn");
    remove("pigmyUserEmail");
    remove("pigmyLoginTime");
  }

  function sessionIsValid() {

    if (read("pigmyLoggedIn") !== "true") {
      return false;
    }

    var t = parseInt(read("pigmyLoginTime"), 10);

    if (!t || isNaN(t)) {
      clearSession();
      return false;
    }

    var ageHours = (Date.now() - t) / 36e5;

    if (ageHours > SESSION_HOURS || ageHours < 0) {
      clearSession();
      return false;
    }

    return true;
  }

  // Already logged in? Redirect to dashboard.
  if (sessionIsValid()) {
    window.location.replace(DASHBOARD_URL);
    return;
  }

  /* ---------- Extra Styles ---------- */

  var style = document.createElement("style");

  style.textContent =
    ".login-btn.loading{pointer-events:none;opacity:.85}" +
    ".login-btn .spin{display:inline-block;width:16px;height:16px;margin-right:10px;" +
    "border:3px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;" +
    "vertical-align:-2px;animation:pigmySpin .7s linear infinite}" +
    "@keyframes pigmySpin{to{transform:rotate(360deg)}}" +
    ".caps-hint{margin:-12px 0 16px;font-size:14px;font-weight:600;color:#8a5a00}" +
    ".login-btn.success{background:#0a7a3d!important}";

  document.head.appendChild(style);

  var capsHint = document.createElement("p");
  capsHint.className = "caps-hint";
  capsHint.textContent = "Caps Lock is ON";
  capsHint.hidden = true;

  var wrap = passwordInput.parentNode;
  wrap.parentNode.insertBefore(capsHint, wrap.nextSibling);

  /* ---------- Pre-fill Email ---------- */

  var lastEmail = read("pigmyLastEmail");

  if (lastEmail) {
    emailInput.value = lastEmail;
    passwordInput.focus();
  } else {
    emailInput.focus();
  }

  /* ---------- Show / Hide Password ---------- */

  if (togglePass) {

    togglePass.addEventListener("click", function () {

      var hidden = passwordInput.type === "password";

      passwordInput.type = hidden ? "text" : "password";

      togglePass.textContent = hidden ? "Hide" : "Show";

      togglePass.setAttribute(
        "aria-label",
        hidden ? "Hide password" : "Show password"
      );

      passwordInput.focus();

    });

  }

  /* ---------- Caps Lock Warning ---------- */

  function checkCaps(e) {

    if (typeof e.getModifierState === "function") {
      capsHint.hidden = !e.getModifierState("CapsLock");
    }

  }

  passwordInput.addEventListener("keydown", checkCaps);
  passwordInput.addEventListener("keyup", checkCaps);

  passwordInput.addEventListener("blur", function () {
    capsHint.hidden = true;
  });

  /* ---------- Error Handling ---------- */

  function clearErrors() {

    errorMsg.textContent = "";

    emailInput.classList.remove("invalid");
    passwordInput.classList.remove("invalid");

  }

  function showError(message, field) {

    clearErrors();

    errorMsg.textContent = message;

    if (field) {
      void field.offsetWidth;
      field.classList.add("invalid");
      field.focus();
    }

  }

  emailInput.addEventListener("input", clearErrors);
  passwordInput.addEventListener("input", clearErrors);

  /* ---------- Button States ---------- */

  var busy = false;
  var originalText = loginBtn.textContent;

  function setLoading(on) {

    busy = on;

    loginBtn.disabled = on;
    loginBtn.classList.toggle("loading", on);

    if (on) {
      loginBtn.innerHTML = '<span class="spin"></span>Logging in...';
    } else {
      loginBtn.textContent = originalText;
    }

  }

  /* ---------- Attempt Limiting ---------- */

  var attempts = 0;
  var lockedUntil = 0;

  function isLocked() {
    return Date.now() < lockedUntil;
  }

  function lockSecondsLeft() {
    return Math.ceil((lockedUntil - Date.now()) / 1000);
  }

  /* ---------- Authentication ---------- */

  // DEMO authentication only.
  // Connect your backend here for real authentication.

  function authenticate(email, password) {

    return new Promise(function (resolve) {

      setTimeout(function () {
        resolve(true);
      }, 700);

    });

  }

  /* ---------- Submit Login ---------- */

  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  form.addEventListener("submit", function (event) {

    event.preventDefault();

    if (busy) return;

    if (isLocked()) {

      showError(
        "Too many attempts. Please wait " +
        lockSecondsLeft() + " seconds."
      );

      return;

    }

    var email = emailInput.value.trim().toLowerCase();
    var password = passwordInput.value;

    if (!email) {
      showError("Please enter your email.", emailInput);
      return;
    }

    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      showError("Please enter a valid email address.", emailInput);
      return;
    }

    if (!password) {
      showError("Please enter your password.", passwordInput);
      return;
    }

    if (password.length > 128) {
      showError("Password is too long.", passwordInput);
      return;
    }

    clearErrors();
    setLoading(true);

    authenticate(email, password)

      .then(function (ok) {

        if (!ok) {

          attempts += 1;

          setLoading(false);
          passwordInput.value = "";

          if (attempts >= MAX_ATTEMPTS) {

            lockedUntil = Date.now() + LOCK_SECONDS * 1000;
            attempts = 0;

            showError(
              "Too many wrong attempts. Try again in " +
              LOCK_SECONDS + " seconds."
            );

          } else {

            showError("Incorrect email or password.", passwordInput);

          }

          return;

        }

        /* ---------- Successful Login ---------- */

        store("pigmyLoggedIn", "true");
        store("pigmyUserEmail", email);
        store("pigmyLoginTime", String(Date.now()));
        store("pigmyLastEmail", email);

        loginBtn.disabled = true;
        loginBtn.classList.remove("loading");
        loginBtn.classList.add("success");

        loginBtn.textContent = "Success! Opening dashboard...";

        busy = true;

        // Redirect to Dashboard
        setTimeout(function () {

          window.location.replace(DASHBOARD_URL);

        }, 500);

      })

      .catch(function () {

        setLoading(false);

        showError("Something went wrong. Please try again.");

      });

  });

})();
