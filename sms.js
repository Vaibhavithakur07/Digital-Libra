/* ==========================================
   DIGITAL LIBRA - SMS & WHATSAPP SYSTEM
   TextBee SMS Integration
========================================== */

document.addEventListener("DOMContentLoaded", function () {

  // ---------- Elements ----------
  const smsModal   = document.getElementById("smsModal");
  const smsPhone   = document.getElementById("smsPhone");
  const smsPreview = document.getElementById("smsPreview");
  const smsLang    = document.getElementById("smsLang");

  const smsSend  = document.getElementById("smsSend");
  const smsWa    = document.getElementById("smsWa");
  const smsClose = document.getElementById("smsX");

  const smsTitle  = document.getElementById("smsTitle");
  const smsSub    = document.getElementById("smsSub");
  const smsStatus = document.getElementById("smsStatus");

  if (
    !smsModal || !smsPhone || !smsPreview ||
    !smsLang || !smsSend || !smsWa || !smsClose
  ) {
    console.error("SMS popup elements are missing.");
    return;
  }

  // ---------- API Endpoint (backend only, no keys here) ----------
  const SMS_API_URL = "/api/send-sms";

  // ---------- Translations ----------
  const translations = {
    en: {
      greeting: "Dear",
      deposit: "Deposit received",
      withdrawal: "Withdrawal",
      balance: "Balance",
      account: "A/C",
      receipt: "Receipt",
      thanks: "Thank you for banking with Digital Libra."
    },

    hi: {
      greeting: "प्रिय",
      deposit: "जमा राशि प्राप्त हुई",
      withdrawal: "निकासी",
      balance: "शेष राशि",
      account: "खाता",
      receipt: "रसीद",
      thanks: "Digital Libra के साथ जुड़ने के लिए धन्यवाद।"
    },

    mr: {
      greeting: "प्रिय",
      deposit: "जमा रक्कम प्राप्त झाली",
      withdrawal: "काढलेली रक्कम",
      balance: "शिल्लक",
      account: "खाते",
      receipt: "पावती",
      thanks: "Digital Libra सोबत जोडले गेल्याबद्दल धन्यवाद."
    }
  };

  let currentReceipt = {};

  // ---------- Helpers ----------

  function setStatus(text, type) {
    if (!smsStatus) return;

    smsStatus.textContent = text;
    smsStatus.className =
      "sms-status" + (type ? " " + type : "");
  }

  function normalizePhone(value) {
    return String(value || "")
      .replace(/\D/g, "")
      .slice(-10);
  }

  function createMessage(data, language = "en") {

    const t = translations[language] || translations.en;

    const amount = Number(data.amount || 0)
      .toLocaleString("en-IN");

    const balance = Number(data.balance || 0)
      .toLocaleString("en-IN");

    return `${t.greeting} ${data.name || "Customer"},

${data.type === "withdrawal" ? t.withdrawal : t.deposit}: ₹${amount}

${t.balance}: ₹${balance}

${t.account}: ${data.account || "N/A"}

${t.receipt}: ${data.receipt || "N/A"}

${t.thanks}`;
  }

  function validatePhone() {

    const phone = normalizePhone(smsPhone.value);

    if (!/^[6-9]\d{9}$/.test(phone)) {
      alert("Please enter a valid 10-digit Indian mobile number.");
      smsPhone.focus();
      return false;
    }

    smsPhone.value = phone;
    return true;
  }

  function closePopup() {
    smsModal.hidden = true;
  }

  // Shared sender: returns { sent: true/false, message: "..." }
  // "sent" is true ONLY when the server confirms the provider accepted it.
  async function postSms(phone, message) {
    try {
      const response = await fetch(SMS_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone, message: message })
      });

      let result = {};
      try {
        result = await response.json();
      } catch (error) {
        return { sent: false, message: "Invalid response from SMS server." };
      }

      if (response.ok && result.success === true) {
        return { sent: true, message: result.message || "SMS accepted by provider." };
      }

      return {
        sent: false,
        message: result.message || "SMS request failed. Please try again."
      };

    } catch (error) {
      console.error("Digital Libra SMS Error:", error);
      return { sent: false, message: "Network error. Please check your connection." };
    }
  }

  // ---------- Open SMS Popup ----------

  window.openSmsPopup = function (data = {}) {

    currentReceipt = data;

    if (smsTitle) {
      smsTitle.textContent = "Transaction Receipt";
    }

    if (smsSub) {
      smsSub.textContent =
        "Digital Libra - Customer Notification";
    }

    smsPhone.value = normalizePhone(data.phone || "");

    smsPreview.value = createMessage(
      currentReceipt,
      smsLang.value
    );

    setStatus("", "");

    smsModal.hidden = false;
  };

  // ---------- AUTOMATIC SMS AFTER SUCCESSFUL DEPOSIT ----------
  // Call this ONLY after the deposit is saved successfully.
  // Example:
  //   const sms = await window.autoSendReceiptSms({
  //     name, phone, amount, balance, account, receipt, type: "deposit"
  //   });
  //   if (sms.sent) { /* show "SMS sent" */ }
  //   else { /* show "Deposit saved, SMS not sent: " + sms.message */ }

  window.autoSendReceiptSms = async function (data = {}) {

    const phone = normalizePhone(data.phone || "");

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return { sent: false, message: "No valid registered mobile number." };
    }

    const language = data.language || "en";
    const message = createMessage(data, language);

    return await postSms(phone, message);
  };

  // ---------- Language Change ----------

  smsLang.addEventListener("change", function () {

    smsPreview.value = createMessage(
      currentReceipt,
      smsLang.value
    );

  });

  // ---------- SEND SMS (manual button) ----------

  smsSend.addEventListener("click", async function () {

    if (!validatePhone()) return;

    const phone = normalizePhone(smsPhone.value);
    const message = smsPreview.value.trim();

    if (!message) {
      alert("SMS message cannot be empty.");
      return;
    }

    if (message.length > 500) {
      alert("SMS message is too long. Maximum 500 characters.");
      return;
    }

    const originalText = smsSend.textContent;

    smsSend.disabled = true;
    smsSend.textContent = "SENDING...";

    setStatus("Sending SMS...", "");

    const result = await postSms(phone, message);

    if (result.sent) {
      setStatus("SMS accepted by provider and queued for delivery.", "success");
    } else {
      setStatus("SMS not sent: " + result.message, "error");
    }

    smsSend.disabled = false;
    smsSend.textContent = originalText;

  });

  // ---------- SEND WHATSAPP ----------

  smsWa.addEventListener("click", function () {

    if (!validatePhone()) return;

    const phone = "91" + normalizePhone(smsPhone.value);

    const message = encodeURIComponent(
      smsPreview.value.trim()
    );

    window.open(
      `https://wa.me/${phone}?text=${message}`,
      "_blank",
      "noopener,noreferrer"
    );

  });

  // ---------- Close Popup ----------

  smsClose.addEventListener("click", closePopup);

  smsModal.addEventListener("click", function (event) {

    if (event.target === smsModal) {
      closePopup();
    }

  });

  document.addEventListener("keydown", function (event) {

    if (
      event.key === "Escape" &&
      !smsModal.hidden
    ) {
      closePopup();
    }

  });

  console.log(
    "Digital Libra SMS & WhatsApp system initialized."
  );

});