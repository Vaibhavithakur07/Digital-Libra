(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const CUST_KEY = "pigmy_customers";
  const TXN_KEY = "pigmy_transactions";
  const ID_LABELS = {
    aadhaar: "Aadhaar card",
    pan: "PAN card",
    voter: "Voter ID",
    dl: "Driving licence",
    passport: "Passport"
  };

  const acc = new URLSearchParams(location.search).get("acc");

  /* ---------- Storage ---------- */
  function load(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch (e) {
      return [];
    }
  }

  const customer = load(CUST_KEY).find((c) => c.accountNo === acc);

  if (!customer) {
    $("notFound").hidden = false;
    return;
  }
  $("content").hidden = false;

  function accountTxns() {
    return load(TXN_KEY).filter((t) => t.accountNo === customer.accountNo);
  }

  function saveTxn(txn) {
    const all = load(TXN_KEY);
    all.push(txn);
    localStorage.setItem(TXN_KEY, JSON.stringify(all));
  }

  /* ---------- Formatting ---------- */
  const money = (n) => "₹" + Number(n).toLocaleString("en-IN");

  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  function fmtDate(iso) {
    if (!iso) return "";
    const p = iso.split("-");
    return p[2] + " " + MONTHS[Number(p[1]) - 1] + " " + p[0];
  }

  function fmtTime(t) {
    if (!t) return "-";
    const p = t.split(":");
    let h = Number(p[0]);
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return String(h).padStart(2, "0") + ":" + p[1] + " " + ampm;
  }

  function todayISO() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function nowHM() {
    const d = new Date();
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  /* ---------- Ledger ---------- */
  // Oldest first, with a running balance after each entry
  function buildLedger() {
    const rows = [];
    let balance = 0;

    if (customer.customerType === "old") {
      balance = Number(customer.balanceSoFar) || 0;
      rows.push({
        kind: "opening",
        date: customer.balanceAsOn,
        time: "",
        deposit: 0,
        withdraw: 0,
        balance: balance,
        mode: "-",
        receipt: "-"
      });
    }

    const txns = accountTxns().sort((a, b) =>
      (a.date + " " + a.time + " " + a.createdAt).localeCompare(b.date + " " + b.time + " " + b.createdAt)
    );

    txns.forEach((t) => {
      if (t.type === "deposit") balance += t.amount;
      else balance -= t.amount;

      rows.push({
        kind: t.type,
        date: t.date,
        time: t.time,
        deposit: t.type === "deposit" ? t.amount : 0,
        withdraw: t.type === "withdraw" ? t.amount : 0,
        balance: balance,
        mode: t.mode,
        receipt: t.receipt,
        note: t.note || "",
        createdAt: t.createdAt
      });
    });

    return rows;
  }

  function td(text, cls) {
    const el = document.createElement("td");
    el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }

  function currentBalance(rows) {
    return rows.length ? rows[rows.length - 1].balance : 0;
  }

  /* ---------- Render ---------- */
  function render() {
    const rows = buildLedger();
    const balance = currentBalance(rows);

    // Header
    $("custName").textContent = customer.fullName;
    $("custMeta").textContent =
      "A/c " + customer.accountNo + " · " + money(customer.dailyAmount) + " daily";
    $("balanceTop").textContent = money(balance);

    // Summary
    const totalDep = rows.reduce((s, r) => s + r.deposit, 0);
    const totalWd = rows.reduce((s, r) => s + r.withdraw, 0);
    const entries = rows.filter((r) => r.kind !== "opening").length;
    $("sumDeposit").textContent = money(totalDep);
    $("sumWithdraw").textContent = money(totalWd);
    $("sumCount").textContent = entries;

    // Table (newest first)
    const body = $("ledgerBody");
    body.innerHTML = "";

    if (!rows.length) {
      const tr = document.createElement("tr");
      const cell = td("No transactions yet. Save the first deposit.", "empty");
      cell.colSpan = 7;
      tr.appendChild(cell);
      body.appendChild(tr);
    }

    rows.slice().reverse().forEach((r) => {
      const tr = document.createElement("tr");
      tr.appendChild(td(fmtDate(r.date)));

      if (r.kind === "opening") {
        tr.appendChild(td("-", "mute"));
        tr.appendChild(td("Opening balance"));
        tr.appendChild(td("-", "mute"));
      } else {
        tr.appendChild(td(fmtTime(r.time)));
        tr.appendChild(r.deposit ? td(money(r.deposit), "dep") : td("-", "mute"));
        tr.appendChild(r.withdraw ? td(money(r.withdraw), "wd") : td("-", "mute"));
      }

      tr.appendChild(td(money(r.balance)));
      tr.appendChild(td(r.mode, r.mode === "-" ? "mute" : ""));
      tr.appendChild(td(r.receipt, r.receipt === "-" ? "mute" : ""));

      if (r.createdAt) {
        tr.title = "Recorded on " + new Date(r.createdAt).toLocaleString("en-IN") +
          (r.note ? " · " + r.note : "");
      }
      body.appendChild(tr);
    });

    renderDetails();
    updatePreview();
  }

  function maskId(num) {
    if (!num) return "-";
    return "XXXX" + num.slice(-4);
  }

  function renderDetails() {
    const items = [
      ["Mobile", customer.mobile],
      ["Address", customer.address],
      ["ID proof", (ID_LABELS[customer.idType] || "ID") + " · " + maskId(customer.idProof)],
      ["Nominee", customer.nominee + (customer.nomineeRelation ? " (" + customer.nomineeRelation + ")" : "")],
      ["Start date", fmtDate(customer.startDate)],
      ["Duration", customer.durationMonths + " months"],
      ["Customer type", customer.customerType === "old" ? "Old customer" : "New customer"]
    ];
    if (customer.customerType === "old") {
      items.push(["Old A/c no.", customer.oldAccountNo]);
    }

    const dl = $("details");
    dl.innerHTML = "";
    items.forEach((it) => {
      const div = document.createElement("div");
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = it[0];
      dd.textContent = it[1] || "-";
      div.appendChild(dt);
      div.appendChild(dd);
      dl.appendChild(div);
    });
  }

  /* ================================================
     SMS FEATURE
     Popup that sends the receipt by SMS or WhatsApp
     ================================================ */
  let smsData = {};

  const SMS_TEMPLATES = {
    en: (d) =>
      "Dear " + d.name + ",\n" +
      (d.type === "withdraw" ? "Amount withdrawn: " : "Deposit received: ") + money(d.amount) + "\n" +
      "Balance: " + money(d.balance) + "\n" +
      "A/c: " + d.accountNo + "\n" +
      "Receipt: " + d.receipt + "\n" +
      "Date: " + d.date + ", " + d.time,
    hi: (d) =>
      "प्रिय " + d.name + ",\n" +
      (d.type === "withdraw" ? "निकासी: " : "जमा प्राप्त: ") + money(d.amount) + "\n" +
      "बैलेंस: " + money(d.balance) + "\n" +
      "खाता: " + d.accountNo + "\n" +
      "रसीद: " + d.receipt + "\n" +
      "तारीख: " + d.date + ", " + d.time,
    mr: (d) =>
      "प्रिय " + d.name + ",\n" +
      (d.type === "withdraw" ? "काढलेली रक्कम: " : "जमा मिळाले: ") + money(d.amount) + "\n" +
      "शिल्लक: " + money(d.balance) + "\n" +
      "खाते: " + d.accountNo + "\n" +
      "पावती: " + d.receipt + "\n" +
      "तारीख: " + d.date + ", " + d.time
  };

  // Addresses of your SMS server (pigmy-server). Tries them in order.
  const SMS_APIS = [
    "http://127.0.0.1:3000/send-sms",
    "http://localhost:3000/send-sms"
  ];
  const SMS_BTN_TEXT = "SEND SMS";

  // Sends the request to the SMS server. Throws only if no address can be reached.
  async function postSms(payload) {
    let lastError;
    for (const url of SMS_APIS) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        return await res.json().then((data) => ({ ok: res.ok, data: data }));
      } catch (e) {
        lastError = e;
      }
    }
    throw lastError;
  }

  // Keep only the last 10 digits of the saved mobile number
  function customerPhone() {
    const digits = String(customer.mobile || "").replace(/\D/g, "");
    return digits.length >= 10 ? digits.slice(-10) : "";
  }

  function smsPhoneValue() {
    return $("smsPhone").value.replace(/\D/g, "");
  }

  function smsRender() {
    $("smsPreview").value = SMS_TEMPLATES[$("smsLang").value](smsData);
  }

  function smsPhoneOk() {
    if (smsPhoneValue().length !== 10) {
      alert("Enter a valid 10-digit mobile number");
      $("smsPhone").focus();
      return false;
    }
    return true;
  }

  function closeSmsPopup() {
    $("smsModal").hidden = true;
  }

  function openSmsPopup(txn) {
    // Balance after this entry (looked up by receipt number)
    const row = buildLedger().find((r) => r.receipt === txn.receipt);

    smsData = {
      name: customer.fullName,
      accountNo: customer.accountNo,
      type: txn.type,
      amount: txn.amount,
      balance: row ? row.balance : currentBalance(buildLedger()),
      receipt: txn.receipt,
      date: fmtDate(txn.date),
      time: fmtTime(txn.time)
    };

    const p = customerPhone();
    $("smsTitle").textContent = "Send SMS to " + customer.fullName + "?";
    $("smsSub").textContent = p
      ? "Message will go to +91 " + p
      : "Add " + customer.fullName + "'s mobile number to send";
    $("smsPhone").value = p;
    $("smsSend").textContent = SMS_BTN_TEXT;
    $("smsSend").disabled = false;
    smsRender();
    $("smsModal").hidden = false;
  }

  $("smsX").addEventListener("click", closeSmsPopup);
  $("smsLang").addEventListener("change", smsRender);

  $("smsPhone").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
    $("smsSub").textContent = e.target.value.length === 10
      ? "Message will go to +91 " + e.target.value
      : "Enter a 10-digit mobile number";
  });

  // Sends the SMS directly to the customer's phone through the server
  $("smsSend").addEventListener("click", async () => {
    if (!smsPhoneOk()) return;

    const btn = $("smsSend");
    btn.disabled = true;
    btn.textContent = "SENDING...";

    try {
      const result = await postSms({
        phone: smsPhoneValue(),
        message: $("smsPreview").value
      });

      if (!result.ok || !result.data.ok) {
        throw new Error(result.data.error || "Failed to send");
      }

      btn.textContent = "SENT ✓";
      $("smsSub").textContent = "SMS sent to +91 " + smsPhoneValue();
      setTimeout(closeSmsPopup, 1500);
    } catch (err) {
      const notReachable = err instanceof TypeError;
      alert(
        notReachable
          ? "SMS server is not running.\n\nOpen the pigmy-server folder in VS Code, run: node server.js, then try again."
          : "SMS not sent: " + err.message
      );
      btn.textContent = SMS_BTN_TEXT;
    } finally {
      btn.disabled = false;
    }
  });

  $("smsWa").addEventListener("click", () => {
    if (!smsPhoneOk()) return;
    window.open(
      "https://wa.me/91" + smsPhoneValue() + "?text=" + encodeURIComponent($("smsPreview").value),
      "_blank"
    );
  });

  // Close when clicking the dark area or pressing Esc
  $("smsModal").addEventListener("click", (e) => {
    if (e.target === $("smsModal")) closeSmsPopup();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("smsModal").hidden) closeSmsPopup();
  });
  /* ========== end of SMS FEATURE ========== */

  /* ---------- Shared form helpers ---------- */
  function showMsg(el, text, type) {
    el.textContent = text;
    el.className = "form-msg" + (type ? " " + type : "");
  }

  function minDate() {
    return customer.customerType === "old" ? customer.balanceAsOn : customer.startDate;
  }

  function setDateLimits() {
    [$("depDate"), $("wdDate")].forEach((el) => {
      el.max = todayISO();
      if (minDate()) el.min = minDate();
    });
  }

  function resetDateTime(dateEl, timeEl) {
    dateEl.value = todayISO();
    timeEl.value = nowHM();
  }

  function nextReceipt() {
    const n = accountTxns().length + 1;
    return "R" + customer.accountNo + "-" + String(n).padStart(4, "0");
  }

  function validateEntry(amountEl, dateEl, timeEl) {
    const amount = amountEl.value.trim();
    amountEl.classList.remove("invalid");

    if (!/^\d+$/.test(amount) || Number(amount) < 1) {
      amountEl.classList.add("invalid");
      amountEl.focus();
      return "Enter a valid amount";
    }
    if (!dateEl.value) return "Select the date";
    if (dateEl.value > todayISO()) return "Date cannot be in the future";
    if (minDate() && dateEl.value < minDate()) {
      return "Date cannot be before " + fmtDate(minDate());
    }
    if (!timeEl.value) return "Select the time";
    if (dateEl.value === todayISO() && timeEl.value > nowHM()) {
      return "Time cannot be in the future";
    }
    return "";
  }

  /* ---------- Deposit ---------- */
  $("depAmount").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
    e.target.classList.remove("invalid");
  });

  $("depForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const msg = $("depMsg");
    const err = validateEntry($("depAmount"), $("depDate"), $("depTime"));
    if (err) return showMsg(msg, err, "error");

    const txn = {
      accountNo: customer.accountNo,
      type: "deposit",
      amount: Number($("depAmount").value),
      date: $("depDate").value,
      time: $("depTime").value,
      mode: $("depMode").value,
      receipt: nextReceipt(),
      createdAt: new Date().toISOString()
    };
    saveTxn(txn);

    $("depAmount").value = "";
    resetDateTime($("depDate"), $("depTime"));
    showMsg(msg, "Deposit saved. Receipt " + txn.receipt, "success");
    render();
    openSmsPopup(txn); // SMS FEATURE
  });

  /* ---------- Withdraw ---------- */
  const wdPanel = $("wdPanel");

  $("btnWithdrawToggle").addEventListener("click", () => {
    wdPanel.hidden = !wdPanel.hidden;
    if (!wdPanel.hidden) {
      resetDateTime($("wdDate"), $("wdTime"));
      updatePreview();
      wdPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      $("wdAmount").focus();
    }
  });

  function updatePreview() {
    const balance = currentBalance(buildLedger());
    const amt = Number($("wdAmount").value) || 0;
    $("pvAvail").textContent = money(balance);
    $("pvAmount").textContent = money(amt);
    $("pvAfter").textContent = money(balance - amt);
  }

  $("wdAmount").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
    e.target.classList.remove("invalid");
    updatePreview();
  });

  $("wdForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const msg = $("wdMsg");
    const err = validateEntry($("wdAmount"), $("wdDate"), $("wdTime"));
    if (err) return showMsg(msg, err, "error");

    const amount = Number($("wdAmount").value);
    const balance = currentBalance(buildLedger());
    if (amount > balance) {
      $("wdAmount").classList.add("invalid");
      return showMsg(msg, "Amount is more than the available balance " + money(balance), "error");
    }

    const txn = {
      accountNo: customer.accountNo,
      type: "withdraw",
      amount: amount,
      date: $("wdDate").value,
      time: $("wdTime").value,
      mode: $("wdMode").value,
      note: $("wdReason").value.trim(),
      receipt: nextReceipt(),
      createdAt: new Date().toISOString()
    };
    saveTxn(txn);

    $("wdAmount").value = "";
    $("wdReason").value = "";
    resetDateTime($("wdDate"), $("wdTime"));
    showMsg(msg, "Withdrawal saved. Receipt " + txn.receipt, "success");
    render();
    openSmsPopup(txn); // SMS FEATURE
  });

  /* ---------- Download statement (CSV) ---------- */
  function csvCell(v) {
    const s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  $("btnDownload").addEventListener("click", () => {
    const rows = buildLedger();
    const lines = [
      ["Date", "Time", "Type", "Deposit", "Withdraw", "Balance", "Mode", "Receipt", "Note", "Recorded at"]
    ];

    rows.forEach((r) => {
      lines.push([
        r.date,
        r.time,
        r.kind === "opening" ? "Opening balance" : r.kind,
        r.deposit || "",
        r.withdraw || "",
        r.balance,
        r.mode === "-" ? "" : r.mode,
        r.receipt === "-" ? "" : r.receipt,
        r.note || "",
        r.createdAt || ""
      ]);
    });

    const csv = "\ufeff" + lines.map((l) => l.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "statement-" + customer.accountNo + "-" + todayISO() + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  });

  /* ---------- Init ---------- */
  setDateLimits();
  resetDateTime($("depDate"), $("depTime"));
  render();
})();