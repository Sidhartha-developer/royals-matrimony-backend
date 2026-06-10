const mongoose = require("mongoose");

const profileViewSchema = new mongoose.Schema(
  {
    viewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    viewedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    viewedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// 🔥 Prevent duplicate views per day
profileViewSchema.index(
  { viewer: 1, viewedUser: 1, viewedAt: 1 },
  { unique: false }
);
module.exports = mongoose.model("ProfileView", profileViewSchema);