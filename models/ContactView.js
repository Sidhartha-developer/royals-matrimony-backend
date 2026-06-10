const mongoose = require("mongoose");

const contactViewSchema = new mongoose.Schema(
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
  },
  { timestamps: true }
);

contactViewSchema.index({ viewer: 1, viewedUser: 1 }, { unique: true });
contactViewSchema.index({ viewer: 1, createdAt: -1 });

module.exports = mongoose.model("ContactView", contactViewSchema);
