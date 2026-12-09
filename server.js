
/* ==========================================
   DIGITAL LIBRA - SMS BACKEND SERVER
   Fast2SMS API Integration
========================================== */

require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(express.json({ limit: "20kb" }));

app.use(cors());

// ---------- API KEY CHECK ----------

if (!process.env.FAST2SMS_KEY) {

  console.error(
    "ERROR: FAST2SMS_KEY missing. Check your .env file."
  );

  process.exit(1);

}

// ---------- HEALTH CHECK ----------

app.get("/", (req, res) => {

  res.json({
    success: true,
    message: "Digital Libra SMS server is running."
  });

});

// ---------- SEND SMS API ----------

app.post("/api/send-sms", async (req, res) => {

  const phone = String(req.body.phone || "")
    .replace(/\D/g, "")
    .slice(-10);

  const message = String(req.body.message || "").trim();

  console.log("SMS request received for:", phone);

  // Validate mobile number
  if (!/^[6-9]\d{9}$/.test(phone)) {

    return res.status(400).json({
      success: false,
      message: "Invalid Indian mobile number."
    });

  }

  // Validate message
  if (!message || message.length > 500) {

    return res.status(400).json({
      success: false,
      message: "Message must contain 1 to 500 characters."
    });

  }

  try {

    // ---------- FAST2SMS REQUEST ----------

    const response = await fetch(
      "https://www.fast2sms.com/dev/bulkV2",
      {
        method: "POST",

        headers: {
          authorization: process.env.FAST2SMS_KEY,
          "Content-Type": "application/json"
        },

        body: JSON.stringify({

          route: "q",

          message: message,

          numbers: phone

        })

      }
    );

    // Read provider response
    const data = await response.json();

    console.log(
      "Fast2SMS Response:",
      JSON.stringify(data)
    );

    // ---------- SUCCESS CHECK ----------

    if (response.ok && data.return === true) {

      return res.status(200).json({

        success: true,

        message: "SMS request accepted by Fast2SMS.",

        providerResponse: data

      });

    }

    // ---------- PROVIDER ERROR ----------

    const reason = Array.isArray(data.message)
      ? data.message.join(", ")
      : data.message;

    return res.status(502).json({

      success: false,

      message: reason ||
        data.error ||
        "SMS provider rejected the request."

    });

  } catch (error) {

    console.error(
      "Fast2SMS Error:",
      error.message
    );

    return res.status(500).json({

      success: false,

      message: "Unable to connect to SMS provider."

    });

  }

});

// ---------- START SERVER ----------

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {

  console.log(
    `Digital Libra SMS server running on port ${PORT}`
  );

});

// ---------- SERVER ERROR ----------

server.on("error", (error) => {

  if (error.code === "EADDRINUSE") {

    console.error(
      `Port ${PORT} is already in use.`
    );

  } else {

    console.error(error);

  }

  process.exit(1);

});
