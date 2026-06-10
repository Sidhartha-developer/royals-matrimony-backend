const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [80, "Name cannot exceed 80 characters"],
    },

    image: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },

    reviewText: {
      type: String,
      required: [true, "Review text is required"],
      trim: true,
      maxlength: [1000, "Review cannot exceed 1000 characters"],
    },

    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 5,
    },

    designation: { type: String, trim: true },

    // 🔥 WHO CREATED
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // 🔥 MODERATION SYSTEM
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    // 🔥 ADMIN CREATED?
    isAdminAdded: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Review", reviewSchema);