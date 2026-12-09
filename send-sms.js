// Runs on the server only. API keys never reach the browser.
module.exports = async (req, res) => {

  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method not allowed." });
  }

  const { TEXTBEE_API_KEY, TEXTBEE_DEVICE_ID } = process.env;

  if (!TEXTBEE_API_KEY || !TEXTBEE_DEVICE_ID) {
    return res.status(500).json({ success: false, message: "SMS service is not configured." });
  }

  const { phone, message } = req.body || {};

  if (!/^[6-9]\d{9}$/.test(phone || "") || !message || message.length > 500) {
    return res.status(400).json({ success: false, message: "Invalid phone number or message." });
  }

  try {
    const r = await fetch(
      `https://api.textbee.dev/api/v1/gateway/devices/${TEXTBEE_DEVICE_ID}/send-sms`,
      {
        method: "POST",
        headers: {
          "x-api-key": TEXTBEE_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ recipients: ["+91" + phone], message: message })
      }
    );

    const data = await r.json().catch(() => ({}));

    if (!r.ok) {
      return res.status(502).json({
        success: false,
        message: data.message || "SMS provider rejected the request."
      });
    }

    return res.json({ success: true, message: "SMS accepted by provider." });

  } catch (e) {
    return res.status(502).json({ success: false, message: "Could not reach SMS provider." });
  }
};