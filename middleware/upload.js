const multer = require("multer");

const {
  profileStorage,
  storyStorage,
  blogStorage,
  reviewStorage,
} = require("../config/cloudinary");

// ─────────────────────────────────────────────
// ⚙️ LIMITS & FILTER
// ─────────────────────────────────────────────
const FILE_SIZE_LIMIT = 5 * 1024 * 1024; // 5MB

const imageFileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPEG, PNG, and WebP images are allowed"), false);
  }
};

// ─────────────────────────────────────────────
// 📦 MULTER INSTANCES
// ─────────────────────────────────────────────

// 👤 PROFILE (multiple)
const uploadProfileImages = multer({
  storage: profileStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: FILE_SIZE_LIMIT },
}).array("images", 10);

// 💖 HAPPY STORIES (multiple)
const uploadStoryImages = multer({
  storage: storyStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: FILE_SIZE_LIMIT },
}).array("images", 5);

// 📝 BLOG (single)
const uploadBlogImage = multer({
  storage: blogStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: FILE_SIZE_LIMIT },
}).single("image");

// ⭐ REVIEW (single)
const uploadReviewImage = multer({
  storage: reviewStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: FILE_SIZE_LIMIT },
}).single("image");

// ─────────────────────────────────────────────
// 🔁 WRAPPER (IMPORTANT)
// ─────────────────────────────────────────────
const handleUpload = (uploader) => (req, res, next) => {
  uploader(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "File too large. Max 5MB allowed.",
        });
      }

      if (err.code === "LIMIT_FILE_COUNT") {
        return res.status(400).json({
          success: false,
          message: "Too many files uploaded.",
        });
      }

      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    next();
  });
};

// ─────────────────────────────────────────────
// 🚀 EXPORTS
// ─────────────────────────────────────────────
module.exports = {
  uploadProfileImages: handleUpload(uploadProfileImages),
  uploadStoryImages: handleUpload(uploadStoryImages),
  uploadBlogImage: handleUpload(uploadBlogImage),
  uploadReviewImage: handleUpload(uploadReviewImage),
};