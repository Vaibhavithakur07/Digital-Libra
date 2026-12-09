(function () {
  "use strict";

  // REPLACE this whole block with YOUR firebaseConfig from Firebase
  const firebaseConfig = {
  apiKey: "AIzaSyC393Gv08Vp2lDIsMnfBU7npS9UShgaDvQ",
  authDomain: "digital-libra.firebaseapp.com",
  projectId: "digital-libra",
  storageBucket: "digital-libra.firebasestorage.app",
  messagingSenderId: "115742778265",
  appId: "1:115742778265:web:ecb50810c0d8611da36908"
};  

  const SDK = "https://www.gstatic.com/firebasejs/12.0.0/";
  const SESSION_MS = 8 * 60 * 60 * 1000;

  const form = document.getElementById("loginForm");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const errorMsg = document.getElementById("errorMsg");
  const togglePass = document.getElementById("togglePass");
  const loginBtn = form.querySelector(".login-btn");
  const buttonHTML = loginBtn.innerHTML;

  /* ---------- Show / Hide password ---------- */
  togglePass.addEventListener("click", function () {
    const hidden = passwordInput.type === "password";
    passwordInput.type = hidden ? "text" : "password";
    togglePass.textContent = hidden ? "Hide" : "Show";
    togglePass.setAttribute("aria-label", hidden ? "Hide password" : "Show password");
    passwordInput.focus();
  });

  /* ---------- Firebase setup ---------- */
  async function setupFirebase() {
    const appSdk = await import(SDK + "firebase-app.js");
    const authSdk = await import(SDK + "firebase-auth.js");
    const auth = authSdk.getAuth(appSdk.initializeApp(firebaseConfig));
    await auth.authStateReady();

    const age = Date.now() - Number(localStorage.getItem("pigmyLoginTime"));
    const loggedIn = localStorage.getItem("pigmyLoggedIn") === "true";

    if (auth.currentUser && loggedIn && age < SESSION_MS) {
      location.replace("dashboard.html");
    } else {
      localStorage.removeItem("pigmyLoggedIn");
      localStorage.removeItem("pigmyUserEmail");
      localStorage.removeItem("pigmyLoginTime");
      await authSdk.signOut(auth);
    }

    return { auth: auth, signIn: authSdk.signInWithEmailAndPassword };
  }

  const firebaseReady = setupFirebase();

  firebaseReady.catch(function (error) {
    console.error(error);
    errorMsg.textContent = "Login service did not start. Check config and internet.";
  });

  /* ---------- Login ---------- */
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    errorMsg.textContent = "";

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      errorMsg.textContent = "Please enter your email and password.";
      return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = "Logging in...";

    try {
      const firebase = await firebaseReady;
      const result = await firebase.signIn(firebase.auth, email, password);

      localStorage.setItem("pigmyLoggedIn", "true");
      localStorage.setItem("pigmyUserEmail", result.user.email);
      localStorage.setItem("pigmyLoginTime", String(Date.now()));
      location.replace("dashboard.html");
    } catch (error) {
      console.error(error);

      if (error.code === "auth/invalid-credential") {
        errorMsg.textContent = "Incorrect email or password.";
      } else if (error.code === "auth/too-many-requests") {
        errorMsg.textContent = "Too many attempts. Please try again later.";
      } else {
        errorMsg.textContent = "Login failed: " + (error.code || "check config and internet");
      }

      passwordInput.value = "";
      loginBtn.disabled = false;
      loginBtn.innerHTML = buttonHTML;
    }
  });
})();