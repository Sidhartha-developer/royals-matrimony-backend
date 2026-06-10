const mongoose = require("mongoose");

const interestSchema = new mongoose.Schema(
  {
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    toUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },

    // 🔥 prevent duplicate interests
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);


// 🚫 Prevent duplicate interest (A → B only once)
interestSchema.index(
  { fromUser: 1, toUser: 1 },
  { unique: true }
);


// 📦 Safe JSON output
interestSchema.methods.toSafeObject = function () {
  return {
    _id: this._id,
    fromUser: this.fromUser,
    toUser: this.toUser,
    status: this.status,
    createdAt: this.createdAt,
  };
};


module.exports = mongoose.model("Interest", interestSchema);