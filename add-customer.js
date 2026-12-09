(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const form = $("customerForm");
  const formMsg = $("formMsg");
  const saveBtn = $("saveBtn");
  const tabNew = $("tabNew");
  const tabOld = $("tabOld");
  const oldFields = document.querySelectorAll(".old-only");
  const idType = $("idType");
  const idProof = $("idProof");

  let customerType = "new";

  /* ---------- ID proof rules ---------- */
  const ID_RULES = {
    aadhaar:  { regex: /^\d{12}$/,                         hint: "Enter 12 digits",         max: 12 },
    pan:      { regex: /^[A-Z]{5}[0-9]{4}[A-Z]$/,          hint: "Format: ABCDE1234F",      max: 10 },
    voter:    { regex: /^[A-Z]{3}[0-9]{7}$/,               hint: "Format: ABC1234567",      max: 10 },
    dl:       { regex: /^[A-Z]{2}[0-9]{2}\s?[0-9]{4,11}$/, hint: "Format: MH1520110012345", max: 16 },
    passport: { regex: /^[A-Z][0-9]{7}$/,                  hint: "Format: A1234567",        max: 8 }
  };

  /* ---------- Helpers ---------- */
  function setError(id, msg) {
    const input = $(id);
    const err = document.querySelector('.field-error[data-for="' + id + '"]');
    if (input) input.classList.toggle("invalid", !!msg);
    if (err) err.textContent = msg || "";
  }

  function clearAllErrors() {
    document.querySelectorAll(".field-error").forEach((e) => (e.textContent = ""));
    document.querySelectorAll(".invalid").forEach((e) => e.classList.remove("invalid"));
    showMsg("", "");
  }

  function showMsg(text, type) {
    formMsg.textContent = text;
    formMsg.className = "form-msg" + (type ? " " + type : "");
  }

  function todayISO() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function digitsOnly(el) {
    el.addEventListener("input", () => {
      el.value = el.value.replace(/\D/g, "");
    });
  }

  /* ---------- Tabs: new / old customer ---------- */
  function setCustomerType(type) {
    customerType = type;
    const isOld = type === "old";

    tabNew.classList.toggle("active", !isOld);
    tabOld.classList.toggle("active", isOld);
    tabNew.setAttribute("aria-pressed", String(!isOld));
    tabOld.setAttribute("aria-pressed", String(isOld));

    oldFields.forEach((f) => (f.hidden = !isOld));

    if (!isOld) {
      ["oldAccountNo", "balanceSoFar", "balanceAsOn"].forEach((id) => {
        $(id).value = "";
        setError(id, "");
      });
    }
  }

  tabNew.addEventListener("click", () => setCustomerType("new"));
  tabOld.addEventListener("click", () => setCustomerType("old"));

  /* ---------- Input behaviour ---------- */
  ["mobile", "dailyAmount", "duration", "balanceSoFar"].forEach((id) => digitsOnly($(id)));

  idType.addEventListener("change", () => {
    const rule = ID_RULES[idType.value];
    idProof.value = "";
    idProof.disabled = !rule;
    idProof.placeholder = rule ? rule.hint : "";
    idProof.maxLength = rule ? rule.max : 20;
    setError("idType", "");
    setError("idProof", "");
  });

  idProof.addEventListener("input", () => {
    if (idType.value === "aadhaar") {
      idProof.value = idProof.value.replace(/\D/g, "");
    } else {
      idProof.value = idProof.value.toUpperCase();
    }
  });

  // Clear a field's error as soon as the user edits it
  form.querySelectorAll("input, select").forEach((el) => {
    const evt = el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(evt, () => setError(el.id, ""));
  });

  $("startDate").value = todayISO();

  /* ---------- Validation ---------- */
  function validate() {
    const errors = {};
    const v = (id) => $(id).value.trim();

    if (v("fullName").length < 3) errors.fullName = "Enter the full name";

    if (!/^[6-9]\d{9}$/.test(v("mobile"))) errors.mobile = "Enter a valid 10-digit mobile number";

    if (v("address").length < 5) errors.address = "Enter the address";

    if (!idType.value) {
      errors.idType = "Select an ID proof type";
    } else if (!ID_RULES[idType.value].regex.test(v("idProof"))) {
      errors.idProof = ID_RULES[idType.value].hint;
    }

    if (v("nominee").length < 3) errors.nominee = "Enter the nominee name";

    if (!$("nomineeRelation").value) errors.nomineeRelation = "Select the relation";

    if (!/^[A-Za-z0-9]{3,10}$/.test(v("accountNo"))) {
      errors.accountNo = "Enter 3 to 10 letters or digits";
    }

    if (!/^\d+$/.test(v("dailyAmount")) || Number(v("dailyAmount")) < 1) {
      errors.dailyAmount = "Enter a daily amount";
    }

    if (!v("startDate")) errors.startDate = "Select the start date";

    const dur = Number(v("duration"));
    if (!/^\d+$/.test(v("duration")) || dur < 1 || dur > 120) {
      errors.duration = "Enter 1 to 120 months";
    }

    if (customerType === "old") {
      if (v("oldAccountNo").length < 1) errors.oldAccountNo = "Enter the old account number";

      if (!/^\d+$/.test(v("balanceSoFar"))) errors.balanceSoFar = "Enter the balance so far";

      if (!v("balanceAsOn")) {
        errors.balanceAsOn = "Select the balance date";
      } else if (v("balanceAsOn") > todayISO()) {
        errors.balanceAsOn = "Date cannot be in the future";
      }
    }

    return errors;
  }

  /* ---------- Save ---------- */
  function collectData() {
    const v = (id) => $(id).value.trim();
    const data = {
      customerType: customerType,
      fullName: v("fullName"),
      mobile: v("mobile"),
      address: v("address"),
      idType: idType.value,
      idProof: v("idProof"),
      nominee: v("nominee"),
      nomineeRelation: $("nomineeRelation").value,
      accountNo: v("accountNo"),
      dailyAmount: Number(v("dailyAmount")),
      startDate: v("startDate"),
      durationMonths: Number(v("duration")),
      createdAt: new Date().toISOString()
    };

    if (customerType === "old") {
      data.oldAccountNo = v("oldAccountNo");
      data.balanceSoFar = Number(v("balanceSoFar"));
      data.balanceAsOn = v("balanceAsOn");
    }
    return data;
  }

  // Replace this with your real API call / database save.
  function saveCustomer(data) {
    const key = "pigmy_customers";
    const list = JSON.parse(localStorage.getItem(key) || "[]");

    if (list.some((c) => c.accountNo === data.accountNo)) {
      throw new Error("Account number " + data.accountNo + " already exists");
    }
    list.push(data);
    localStorage.setItem(key, JSON.stringify(list));
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearAllErrors();

    const errors = validate();
    const ids = Object.keys(errors);

    if (ids.length) {
      ids.forEach((id) => setError(id, errors[id]));
      showMsg("Please fix the highlighted fields.", "error");
      $(ids[0]).focus();
      return;
    }

    saveBtn.disabled = true;
    try {
      saveCustomer(collectData());
      showMsg("Customer saved successfully.", "success");

      form.reset();
      idProof.disabled = true;
      idProof.placeholder = "";
      $("duration").value = "12";
      $("startDate").value = todayISO();
      setCustomerType(customerType);
    } catch (err) {
      showMsg(err.message || "Could not save the customer.", "error");
    } finally {
      saveBtn.disabled = false;
    }
  });

  setCustomerType("new");
})();