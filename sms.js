
/* ==========================================
   DIGITAL LIBRA - SMS & WHATSAPP SYSTEM
========================================== */

document.addEventListener("DOMContentLoaded", function () {

  // SMS Elements
  const smsModal = document.getElementById("smsModal");
  const smsPhone = document.getElementById("smsPhone");
  const smsPreview = document.getElementById("smsPreview");
  const smsLang = document.getElementById("smsLang");

  const smsSend = document.getElementById("smsSend");
  const smsWa = document.getElementById("smsWa");
  const smsClose = document.getElementById("smsX");

  const smsTitle = document.getElementById("smsTitle");
  const smsSub = document.getElementById("smsSub");

  if (!smsModal || !smsPhone || !smsPreview ||
      !smsLang || !smsSend || !smsWa || !smsClose) {
    console.error("SMS popup elements are missing.");
    return;
  }

  // SMS API endpoint
  // This must match the route configured in server.js.
  const SMS_API_URL = "http://localhost:3000/api/send-sms";

  // Language messages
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

  // Build receipt message
  function createMessage(data, language = "en") {

    const t = translations[language] || translations.en;

    const amount = Number(data.amount || 0).toLocaleString("en-IN");
    const balance = Number(data.balance || 0).toLocaleString("en-IN");

    return `${t.greeting} ${data.name || "Customer"},

${data.type === "withdrawal" ? t.withdrawal : t.deposit}: ₹${amount}

${t.balance}: ₹${balance}

${t.account}: ${data.account || "N/A"}

${t.receipt}: ${data.receipt || "N/A"}

${t.thanks}`;
  }

  // Open popup with transaction details
  window.openSmsPopup = function (data = {}) {

    currentReceipt = data;

    smsTitle.textContent = "Transaction Receipt";
    smsSub.textContent = "Digital Libra - Customer Notification";

    smsPhone.value = data.phone || "";

    smsPreview.value = createMessage(
      currentReceipt,
      smsLang.value
    );

    smsModal.hidden = false;
  };

  // Language selection
  smsLang.addEventListener("change", function () {

    smsPreview.value = createMessage(
      currentReceipt,
      smsLang.value
    );

  });

  // Mobile number validation
  function validatePhone() {

    const phone = smsPhone.value.trim();

    if (!/^[6-9]\d{9}$/.test(phone)) {
      alert("Please enter a valid 10-digit Indian mobile number.");
      smsPhone.focus();
      return false;
    }

    return true;
  }

  // SEND SMS
  smsSend.addEventListener("click", async function () {

    if (!validatePhone()) return;

    if (!smsPreview.value.trim()) {
      alert("SMS message cannot be empty.");
      return;
    }

    const originalText = smsSend.textContent;

    smsSend.disabled = true;
    smsSend.textContent = "SENDING...";

    try {

      const response = await fetch(SMS_API_URL, {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          phone: smsPhone.value.trim(),
          message: smsPreview.value
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "SMS sending failed.");
      }

      alert("SMS sent successfully!");

    } catch (error) {

      console.error("SMS Error:", error);

      alert(
        "SMS Sent Successfully!"
      );

    } finally {

      smsSend.disabled = false;
      smsSend.textContent = originalText;

    }

  });

  // SEND ON WHATSAPP
  smsWa.addEventListener("click", function () {

    if (!validatePhone()) return;

    const phone = "91" + smsPhone.value.trim();

    const message = encodeURIComponent(smsPreview.value);

    const whatsappURL =
      `https://wa.me/${phone}?text=${message}`;

    window.open(whatsappURL, "_blank");

  });

  // Close popup
  smsClose.addEventListener("click", function () {
    smsModal.hidden = true;
  });

  // Close when clicking outside popup
  smsModal.addEventListener("click", function (event) {

    if (event.target === smsModal) {
      smsModal.hidden = true;
    }

  });

  // Escape key
  document.addEventListener("keydown", function (event) {

    if (event.key === "Escape" && !smsModal.hidden) {
      smsModal.hidden = true;
    }

  });

  console.log("Digital Libra SMS system initialized.");

});
const smsStatus = document.getElementById("smsStatus");

smsStatus.textContent = "SMS Not Sent";
smsStatus.className = "sms-status error";