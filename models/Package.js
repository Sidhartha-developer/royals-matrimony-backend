const mongoose = require("mongoose");

const packageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Package name is required"],
      unique: true,
      trim: true,
    },

    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },

    duration: {
      type: Number, // days
      required: [true, "Duration is required"],
      min: [1, "Duration must be at least 1 day"],
    },

    // 🔥 MAIN FEATURE ENGINE
    features: {
      // 🔐 ACCESS CONTROL
      access: {
        image_access: { type: Boolean, default: false },
        contact_access: { type: Boolean, default: false },
      },

      // 📊 LIMITS
      limits: {
        interests_per_day: { type: Number, default: 5 },
        profile_views_per_day: { type: Number, default: 10 },
        shortlist_limit: { type: Number, default: 5 },
        photo_upload_limit: { type: Number, default: 3 },
        contact_limit: { type: Number, default: -1 }, // -1 = locked, 0 = unlimited
      },

      // 🚀 BOOST FEATURES
      boosts: {
        highlight: { type: Boolean, default: false },
        priority: { type: Boolean, default: false },
        verified_badge: { type: Boolean, default: false },
        top_search: { type: Boolean, default: false },
        personal_assistance: { type: Boolean, default: false },
        video_profile: { type: Boolean, default: false },
      },
    },

    // 🎯 UI / ADMIN CONTROL
    sortOrder: {
      type: Number,
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    deletedAt: {
      type: Date,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

// 🔥 INDEXES
packageSchema.index({ name: 1 });
packageSchema.index({ price: 1, sortOrder: 1 });

module.exports = mongoose.model("Package", packageSchema);
