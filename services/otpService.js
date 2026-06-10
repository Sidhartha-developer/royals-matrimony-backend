const axios = require("axios");

const sendOTP = async (mobile, otp) => {
  try {
    const response = await axios.post(
      "https://www.fast2sms.com/dev/bulkV2",
      {
        route: "otp", // ✅ correct route for OTP
        variables_values: otp, // 🔥 required for OTP
        numbers: mobile,
      },
      {
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("📩 FAST2SMS RESPONSE:", response.data);

    return response.data;

  } catch (error) {
    console.log(
      "❌ FAST2SMS ERROR:",
      error.response?.data || error.message
    );

    throw error;
  }
};

module.exports = { sendOTP };