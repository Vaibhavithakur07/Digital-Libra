(function () {
  "use strict";

  const firebaseConfig = {
    apiKey: "AIzaSyC393Gv08Vp2lDIsMnfBU7npS9UShgaDvQ",
    authDomain: "digital-libra.firebaseapp.com",
    projectId: "digital-libra",
    appId: "1:115742778265:web:ecb50810c0d8611da36908"
  };

  const SDK = "https://www.gstatic.com/firebasejs/12.0.0/";

  document.documentElement.style.visibility = "hidden";

  function goToLogin() {
    localStorage.removeItem("pigmyLoggedIn");
    localStorage.removeItem("pigmyUserEmail");
    localStorage.removeItem("pigmyLoginTime");
    location.replace("index.html");
  }

  async function check() {
    const appSdk = await import(SDK + "firebase-app.js");
    const authSdk = await import(SDK + "firebase-auth.js");
    const auth = authSdk.getAuth(appSdk.initializeApp(firebaseConfig));
    await auth.authStateReady();

    const age = Date.now() - Number(localStorage.getItem("pigmyLoginTime"));
    const loggedIn = localStorage.getItem("pigmyLoggedIn") === "true";

    if (auth.currentUser && loggedIn && age < 8 * 60 * 60 * 1000) {
      document.documentElement.style.visibility = "";
    } else {
      goToLogin();
    }
  }

  check().catch(function (error) {
    console.error(error);
    goToLogin();
  });
})();