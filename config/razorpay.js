// config/razor.js

const Razorpay = require("razorpay");

// 🔥 Validate ENV variables early
if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
  console.error("❌ Razorpay keys are missing in environment variables");
  process.exit(1); // stop server immediately
}

// 🔐 Initialize instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// 🧪 Optional: log in dev only
if (process.env.NODE_ENV !== "production") {
  console.log("✅ Razorpay initialized (TEST MODE)");
}

module.exports = razorpay;