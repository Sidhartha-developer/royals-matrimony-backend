const mongoose = require("mongoose");

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },

    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },

    content: {
      type: String,
      required: [true, "Content is required"],
    },

    excerpt: {
      type: String,
      maxlength: [300, "Excerpt cannot exceed 300 characters"],
    },

    image: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },

    tags: {
      type: [String],
      default: [],
    },

    author: {
      type: String,
      default: "Admin",
      trim: true,
    },

    // 🔥 NEW SYSTEM
    status: {
      type: String,
      enum: ["draft", "scheduled", "published"],
      default: "draft",
    },

    publishAt: {
      type: Date,
    },

    views: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// SLUG
blogSchema.pre("save", function (next) {
  if (this.isModified("title")) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .concat("-", Date.now().toString(36));
  }
  next();
});

blogSchema.index({ slug: 1 });
blogSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Blog", blogSchema);