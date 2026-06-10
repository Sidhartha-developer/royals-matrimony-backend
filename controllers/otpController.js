const { sendOTP } = require("../services/otpService");

// TEMP STORE (later move to DB or Redis)
const otpStore = new Map();

// ─────────────────────────────
// SEND OTP
// ─────────────────────────────
exports.sendOtp = async (req, res) => {
  try {
    const { mobile } = req.body;

    // 🔥 Validation
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mobile number",
      });
    }

    // 🔥 Generate OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    // Store OTP (with expiry)
    otpStore.set(mobile, {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 mins
    });

    // 🔥 Send SMS
    await sendOTP(mobile, otp);

    console.log(`📩 OTP for ${mobile}: ${otp}`); // for testing

    res.status(200).json({
      success: true,
      message: "OTP sent successfully",
    });
  } catch (error) {
    console.log("❌ SEND OTP CONTROLLER ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send OTP",
    });
  }
};

// ─────────────────────────────
// VERIFY OTP
// ─────────────────────────────
exports.verifyOtp = async (req, res) => {
  try {
    const { mobile, otp } = req.body;

    const record = otpStore.get(mobile);

    if (!record) {
      return res.status(400).json({
        success: false,
        message: "OTP not found. Please request again.",
      });
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(mobile);
      return res.status(400).json({
        success: false,
        message: "OTP expired",
      });
    }

    if (record.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    otpStore.delete(mobile);

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "OTP verification failed",
    });
  }
};