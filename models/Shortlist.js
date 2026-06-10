// models/Shortlist.js

const mongoose = require("mongoose");

const shortlistSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    shortlistedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // optional future use (soft delete / restore)
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// 🚫 Prevent duplicate shortlist
shortlistSchema.index(
  { user: 1, shortlistedUser: 1 },
  { unique: true }
);

// 🧼 Safe output
shortlistSchema.methods.toSafeObject = function () {
  return {
    _id: this._id,
    user: this.user,
    shortlistedUser: this.shortlistedUser,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model("Shortlist", shortlistSchema);