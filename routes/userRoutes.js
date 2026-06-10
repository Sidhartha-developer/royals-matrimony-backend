const express = require("express");
const router = express.Router();

// ─────────────────────────────────────────────
// 📦 CONTROLLERS
// ─────────────────────────────────────────────
const {
  getProfile,
  updateProfile,
  uploadImages,
  deleteImage,
  getUserById,
  sendInterest,
  viewProfile,
  viewContact,
  getAllUsers,
  getFeaturedUsers,
  getUsageStats,
} = require("../controllers/userController");

// ─────────────────────────────────────────────
// 🔐 MIDDLEWARE
// ─────────────────────────────────────────────
const { protect } = require("../middleware/auth");
const { uploadProfileImages } = require("../middleware/upload");
const { getActivePlan, requireAccess, checkLimit } = require("../middleware/plan");
const { checkFeatureAccess } = require("../middleware/planGuard");
const {
  getContactViewCountForLimit,
  getTodayProfileViewCount,
  getImageCount,
} = require("../utils/usage");


// 🔐 All routes require login
router.use(protect);

// ─────────────────────────────────────────────
// 👤 PROFILE
// ─────────────────────────────────────────────


// Get logged-in user profile
router.get("/profile", getProfile);

// Update profile (section-based)
router.put("/profile", updateProfile);

// ─────────────────────────────────────────────
// 📸 IMAGES
// ─────────────────────────────────────────────

// Upload images
router.post(
  "/images",
  getActivePlan,
  checkLimit("photo_upload_limit", getImageCount),
  uploadProfileImages,
  uploadImages
);

// Delete image (Cloudinary safe)
router.delete("/images/:publicId(*)", deleteImage);

// ─────────────────────────────────────────────
// 💘 INTERACTIONS
// ─────────────────────────────────────────────

// Send interest
router.post("/send-interest", sendInterest);

// View another user's profile
router.get(
  "/view-profile/:targetUserId",
  checkFeatureAccess("profile_view"),
  viewProfile
);

// View contact (premium logic inside controller)
router.get(
  "/view-contact/:targetUserId",
  checkFeatureAccess("contact_access"),
  viewContact
);
// ─────────────────────────────────────────────
// 🔍 BROWSE USERS
// ─────────────────────────────────────────────
router.get("/", getActivePlan, getAllUsers);

router.get("/usage", getUsageStats);

// ─────────────────────────────────────────────
// 🔍 PUBLIC USER PROFILE (KEEP LAST ALWAYS)
// ─────────────────────────────────────────────

router.get("/featured", getFeaturedUsers);

// Get user by ID (must be LAST)
router.get("/:id", getActivePlan, getUserById);

module.exports = router;
