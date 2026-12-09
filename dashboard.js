
(function () {
  "use strict";

  /* ==========================================
     DIGITAL PIGMY - DASHBOARD JAVASCRIPT
  ========================================== */

  const $ = (id) => document.getElementById(id);

  /* ---------- Settings ---------- */

  const CUST_KEY = "pigmy_customers";
  const TXN_KEY = "pigmy_transactions";

  const SESSION_HOURS = 8;

  const MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  /* ==========================================
     1. SESSION AUTHENTICATION
  ========================================== */

  function clearSession() {
    localStorage.removeItem("pigmyLoggedIn");
    localStorage.removeItem("pigmyUserEmail");
    localStorage.removeItem("pigmyLoginTime");
  }

  function checkSession() {

    const loggedIn = localStorage.getItem("pigmyLoggedIn");
    const loginTime = Number(localStorage.getItem("pigmyLoginTime"));

    if (
      loggedIn !== "true" ||
      !Number.isFinite(loginTime) ||
      loginTime <= 0
    ) {
      clearSession();
      window.location.replace("index.html");
      return false;
    }

    const ageHours = (Date.now() - loginTime) / 3600000;

    if (ageHours >= SESSION_HOURS || ageHours < 0) {

      clearSession();

      alert("Your session has expired. Please login again.");

      window.location.replace("index.html");

      return false;
    }

    return true;
  }

  // Stop dashboard execution if login is invalid.
  if (!checkSession()) {
    return;
  }

  /* ==========================================
     2. PROFILE INFORMATION
  ========================================== */

  const userEmail = localStorage.getItem("pigmyUserEmail");

  const loginName = $("loginName");
  const profileName = $("profileName");
  const profileEmail = $("profileEmail");

  function getDisplayName(email) {

    if (!email) {
      return "Admin";
    }

    const username = email.split("@")[0];

    return username
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());

  }

  const displayName = getDisplayName(userEmail);

  if (loginName) {
    loginName.textContent = displayName;
  }

  if (profileName) {
    profileName.textContent = displayName;
  }

  if (profileEmail) {
    profileEmail.textContent = userEmail || "Email not available";
  }

  /* ==========================================
     3. PROFILE DROPDOWN
  ========================================== */

  const profileBtn = $("profileBtn");
  const profileDropdown = $("profileDropdown");

  function closeProfileDropdown() {

    if (profileDropdown) {
      profileDropdown.classList.remove("show");
    }

    if (profileBtn) {
      profileBtn.setAttribute("aria-expanded", "false");
    }

  }

  if (profileBtn && profileDropdown) {

    profileBtn.addEventListener("click", function (event) {

      event.stopPropagation();

      const isOpen = profileDropdown.classList.toggle("show");

      profileBtn.setAttribute(
        "aria-expanded",
        String(isOpen)
      );

    });

    // Close dropdown when clicking outside.
    document.addEventListener("click", function (event) {

      if (
        !profileBtn.contains(event.target) &&
        !profileDropdown.contains(event.target)
      ) {
        closeProfileDropdown();
      }

    });

    // Close dropdown using Escape key.
    document.addEventListener("keydown", function (event) {

      if (event.key === "Escape") {
        closeProfileDropdown();
      }

    });

  }

  /* ==========================================
     4. LOGOUT FUNCTIONALITY
  ========================================== */

  function logout() {

    clearSession();

    window.location.replace("index.html");

  }

  const logoutButton = $("logoutButton");

  if (logoutButton) {

    logoutButton.addEventListener("click", logout);

  }

  // Profile dropdown logout button.
  const dropdownLogout = $("dropdownLogout");

  if (dropdownLogout) {

    dropdownLogout.addEventListener("click", logout);

  }

  // Keep compatibility with any existing onclick="logout()".
  window.logout = logout;


  /* ==========================================
     5. STORAGE FUNCTIONS
  ========================================== */

  const money = (n) =>
    "₹" + Number(n || 0).toLocaleString("en-IN");

  function load(key) {

    try {

      return JSON.parse(localStorage.getItem(key) || "[]");

    } catch (e) {

      return [];

    }

  }

  function todayISO() {

    const d = new Date();

    return d.getFullYear() + "-" +
      String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");

  }

  function td(text, cls) {

    const el = document.createElement("td");

    el.textContent = text;

    if (cls) {
      el.className = cls;
    }

    return el;

  }


  /* ==========================================
     6. DASHBOARD TITLE WITH DATE
  ========================================== */

  const now = new Date();

  const pageTitle = $("pageTitle");

  if (pageTitle) {

    pageTitle.textContent =
      "Dashboard · " +
      String(now.getDate()).padStart(2, "0") + " " +
      MONTHS[now.getMonth()] + " " +
      now.getFullYear();

  }


  /* ==========================================
     7. CUSTOMER AND TRANSACTION DATA
  ========================================== */

  const today = todayISO();

  const customers = load(CUST_KEY);

  const txns = load(TXN_KEY);


  /* ==========================================
     8. CALCULATE CUSTOMER BALANCES
  ========================================== */

  const rows = customers.map((c) => {

    let balance =
      c.customerType === "old"
        ? Number(c.balanceSoFar) || 0
        : 0;

    let todayPaid = 0;

    txns

      .filter((t) => t.accountNo === c.accountNo)

      .forEach((t) => {

        const amount = Number(t.amount) || 0;

        if (t.type === "deposit") {

          balance += amount;

          if (t.date === today) {
            todayPaid += amount;
          }

        } else {

          balance -= amount;

        }

      });

    return {
      customer: c,
      balance: balance,
      todayPaid: todayPaid
    };

  });


  /* ==========================================
     9. DASHBOARD STATISTICS
  ========================================== */

  const todayTotal = $("todayTotal");
  const totalBalance = $("totalBalance");
  const collectedCount = $("collectedCount");

  if (todayTotal) {

    todayTotal.textContent = money(
      rows.reduce((s, r) => s + r.todayPaid, 0)
    );

  }

  if (totalBalance) {

    totalBalance.textContent = money(
      rows.reduce((s, r) => s + r.balance, 0)
    );

  }

  if (collectedCount) {

    collectedCount.textContent =
      rows.filter((r) => r.todayPaid > 0).length +
      " of " + rows.length;

  }


  /* ==========================================
     10. SIDEBAR PASSBOOK LINK
  ========================================== */

  const passbookLink = $("passbookLink");

  if (passbookLink) {

    if (customers.length) {

      passbookLink.href =
        "passbook.html?acc=" +
        encodeURIComponent(customers[0].accountNo);

    } else {

      passbookLink.href = "add-customer.html";

    }

  }


  /* ==========================================
     11. CUSTOMER TABLE
  ========================================== */

  const body = $("customerBody");

  function renderTable(list) {

    if (!body) return;

    body.innerHTML = "";

    if (!list.length) {

      const tr = document.createElement("tr");

      const cell = td(
        rows.length
          ? "No customer matches your search."
          : "No customers yet. Click + Add customer to start.",
        "empty-row"
      );

      cell.colSpan = 5;

      tr.appendChild(cell);

      body.appendChild(tr);

      return;

    }

    list.forEach((r) => {

      const c = r.customer;

      const href =
        "passbook.html?acc=" +
        encodeURIComponent(c.accountNo);

      const tr = document.createElement("tr");

      // Account number
      tr.appendChild(td(c.accountNo));

      // Customer name
      const nameCell = document.createElement("td");

      const nameLink = document.createElement("a");

      nameLink.href = href;
      nameLink.className = "name-link";
      nameLink.textContent = c.fullName;

      nameCell.appendChild(nameLink);

      tr.appendChild(nameCell);

      // Balance
      tr.appendChild(td(money(r.balance)));

      // Today's collection
      tr.appendChild(
        r.todayPaid > 0
          ? td(money(r.todayPaid), "today-paid")
          : td("Pending", "today-pending")
      );

      // Passbook action
      const actionCell = document.createElement("td");

      const link = document.createElement("a");

      link.href = href;
      link.textContent = "Open passbook";

      actionCell.appendChild(link);

      tr.appendChild(actionCell);

      body.appendChild(tr);

    });

  }


  /* ==========================================
     12. CUSTOMER SEARCH
  ========================================== */

  const search = $("search");

  if (search) {

    search.addEventListener("input", function (e) {

      const q = e.target.value.trim().toLowerCase();

      renderTable(

        rows.filter((r) => {

          const c = r.customer;

          return (

            String(c.fullName).toLowerCase().includes(q) ||

            String(c.mobile).includes(q) ||

            String(c.accountNo).toLowerCase().includes(q)

          );

        })

      );

    });

  }

  // Initial table display.
  renderTable(rows);


  /* ==========================================
     13. END OF DASHBOARD
  ========================================== */

})();


/* ==========================================
   14. WHATSAPP RECEIPT FUNCTION
========================================== */

function sendReceipt(phone, amount, receipt, balance) {

  const msg =
    `Deposit of ₹${amount} received.\n` +
    `Receipt: ${receipt}\n` +
    `Balance: ₹${balance}`;

  window.open(
    `https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`,
    "_blank"
  );

}
