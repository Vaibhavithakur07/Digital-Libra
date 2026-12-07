require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors()); // allows the passbook page on any local port (use only on your own PC)

if (!process.env.FAST2SMS_KEY) {
  console.error("Missing FAST2SMS_KEY. Check that the .env file is in this folder and is not named .env.txt");
  process.exit(1);
}

// Health check: open http://localhost:3000 in the browser
app.get("/", (req, res) => {
  res.send("SMS server is running");
});

app.post("/send-sms", async (req, res) => {
  const phone = String(req.body.phone || "").replace(/\D/g, "").slice(-10);
  const message = String(req.body.message || "").trim();

  console.log("SMS request for +91 " + phone);

  if (!/^[6-9]\d{9}$/.test(phone)) {
    return res.status(400).json({ ok: false, error: "Invalid mobile number" });
  }
  if (!message || message.length > 500) {
    return res.status(400).json({ ok: false, error: "Invalid message" });
  }

  try {
    const r = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        authorization: process.env.FAST2SMS_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ route: "q", message: message, numbers: phone })
    });
    const data = await r.json();
    console.log("Fast2SMS replied:", JSON.stringify(data));

    if (data.return === true) return res.json({ ok: true });

    const reason = Array.isArray(data.message) ? data.message[0] : data.message;
    res.status(502).json({ ok: false, error: reason || "SMS provider error" });
  } catch (err) {
    console.error("Could not reach Fast2SMS:", err.message);
    res.status(500).json({ ok: false, error: "Could not reach SMS provider" });
  }
});

const server = app.listen(3000, () => {
  console.log("SMS server running on http://localhost:3000");
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error("Port 3000 is already in use. Close the other terminal running node server.js, then try again.");
  } else {
    console.error(err);
  }
  process.exit(1);
});