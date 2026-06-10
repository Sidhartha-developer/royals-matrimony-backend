const mongoose = require("mongoose");

const happyStorySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [150, "Title cannot exceed 150 characters"],
    },

    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },

    coupleName: {
      type: String,
      required: [true, "Couple name is required"],
      trim: true,
    },

    marriageDate: { type: Date },

    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
      },
    ],

    location: { type: String, trim: true },

    // 🔥 WHO CREATED
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // 🔥 APPROVAL SYSTEM (VERY IMPORTANT)
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    // 🔥 ADMIN ADDED OR USER ADDED
    isAdminAdded: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("HappyStory", happyStorySchema);