const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    // 👤 USER
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // 📦 PACKAGE (reference)
    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Package",
      required: true,
    },

    // 🔥 PACKAGE SNAPSHOT (VERY IMPORTANT)
    // protects against price changes later
    packageSnapshot: {
      name: String,
      price: Number,
      duration: Number,
      features: {
        access: {
          image_access: { type: Boolean, default: false },
          contact_access: { type: Boolean, default: false },
        },
        limits: {
          interests_per_day: { type: Number, default: -1 },
          profile_views_per_day: { type: Number, default: -1 },
          shortlist_limit: { type: Number, default: -1 },
          photo_upload_limit: { type: Number, default: -1 },
          contact_limit: { type: Number, default: -1 },
        },
        boosts: {
          highlight: { type: Boolean, default: false },
          priority: { type: Boolean, default: false },
          verified_badge: { type: Boolean, default: false },
          top_search: { type: Boolean, default: false },
          personal_assistance: { type: Boolean, default: false },
          video_profile: { type: Boolean, default: false },
        },
      },
    },

    // ── Razorpay ─────────────────────────────
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    razorpayPaymentId: {
      type: String,
      default: null,
      index: true,
    },

    razorpaySignature: {
      type: String,
      default: null,
    },

    // ── Amount ───────────────────────────────
    amount: {
      type: Number, // paise
      required: true,
    },

    currency: {
      type: String,
      default: "INR",
    },

    // ── Status ───────────────────────────────
    status: {
      type: String,
      enum: ["created", "paid", "failed", "refunded"],
      default: "created",
      index: true,
    },

    // ── Timestamps ───────────────────────────
    paidAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },

    // 🧾 Extra info
    notes: { type: String, default: "" },

    // 🔁 Refund support (future-ready)
    refundedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// 🔥 Indexes (performance)
paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Payment", paymentSchema);
