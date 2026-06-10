const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

// 🔐 CONFIG
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ─────────────────────────────────────────────
// 📸 PROFILE IMAGES
// ─────────────────────────────────────────────
const profileStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "matrimony/profiles",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [
      {
        width: 800,
        height: 800,
        crop: "limit",
        quality: "auto",
      },
    ],
  },
});

// ─────────────────────────────────────────────
// 💖 HAPPY STORIES
// ─────────────────────────────────────────────
const storyStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "matrimony/happy-stories", // ✅ FIXED NAMING
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [
      {
        width: 1200,
        height: 800,
        crop: "limit",
        quality: "auto",
      },
    ],
  },
});

// ─────────────────────────────────────────────
// 📝 BLOG IMAGES
// ─────────────────────────────────────────────
const blogStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "matrimony/blogs",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [
      {
        width: 1200,
        height: 630,
        crop: "limit",
        quality: "auto",
      },
    ],
  },
});

// ─────────────────────────────────────────────
// ⭐ REVIEWS
// ─────────────────────────────────────────────
const reviewStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "matrimony/reviews",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [
      {
        width: 400,
        height: 400,
        crop: "fill",
        gravity: "face",
        quality: "auto",
      },
    ],
  },
});

// ─────────────────────────────────────────────
// 🗑 DELETE IMAGE
// ─────────────────────────────────────────────
const deleteImage = async (publicId) => {
  try {
    if (!publicId) return;
    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    console.error("Cloudinary delete error:", error);
    throw error;
  }
};

module.exports = {
  cloudinary,
  profileStorage,
  storyStorage,
  blogStorage,
  reviewStorage,
  deleteImage,
};