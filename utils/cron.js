const cron = require("node-cron");
const User = require("../models/User");

// Runs every day at midnight
cron.schedule("0 0 * * *", async () => {
  console.log("Running expiry cleanup...");

  await User.updateMany(
    { premiumExpiresAt: { $lt: new Date() } },
    { isPremium: false }
  );
});