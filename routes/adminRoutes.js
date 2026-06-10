const express = require("express");
const router = express.Router();

// ─────────────────────────────────────────────
// 🔧 CONTROLLERS
// ─────────────────────────────────────────────
const {
  getDashboardStats,
  getAllUsers,
  getUserDetail,
  approveUser,
  rejectUser,
  toggleUserActive,
  deleteUser,
} = require("../controllers/adminController");

const {
  getAllPackagesAdmin,
  createPackage,
  updatePackage,
  deletePackage,
  togglePackageStatus,
} = require("../controllers/packageController");

const { getAllPayments } = require("../controllers/paymentController");

const {
  createStory,
  updateStory,
  deleteStory,
} = require("../controllers/storyController");

const {
  createBlog,
  updateBlog,
  deleteBlog,
} = require("../controllers/blogController");

const {
  createReview,
  updateReview,
  deleteReview,
} = require("../controllers/reviewController");

// ─────────────────────────────────────────────
// 🔐 MIDDLEWARE
// ─────────────────────────────────────────────
const { protect } = require("../middleware/auth");
const { adminOnly } = require("../middleware/admin");

const {
  uploadStoryImages,
  uploadBlogImage,
  uploadReviewImage,
} = require("../middleware/upload");

// 🔐 Apply globally
router.use(protect, adminOnly);

// ─────────────────────────────────────────────
// 📊 DASHBOARD
// ─────────────────────────────────────────────
router.get("/dashboard", getDashboardStats);

// ─────────────────────────────────────────────
// 👤 USER MANAGEMENT
// ─────────────────────────────────────────────
router.get("/users", getAllUsers);
router.get("/users/:id", getUserDetail);

router.patch("/users/:id/approve", approveUser);
router.patch("/users/:id/reject", rejectUser);
router.patch("/users/:id/toggle-status", toggleUserActive);

router.delete("/users/:id", deleteUser);

// ─────────────────────────────────────────────
// 💎 PACKAGE MANAGEMENT
// ─────────────────────────────────────────────

// 🔥 IMPORTANT (for frontend table)
router.get("/packages", getAllPackagesAdmin);

router.post("/packages", createPackage);
router.put("/packages/:id", updatePackage);
router.delete("/packages/:id", deletePackage);

// 🔥 TOGGLE (for switch UI)
router.patch("/packages/:id/toggle-status", togglePackageStatus);

// ─────────────────────────────────────────────
// 💰 PAYMENT MANAGEMENT
// ─────────────────────────────────────────────
router.get("/payments", getAllPayments);

// ─────────────────────────────────────────────
// 📸 STORIES MANAGEMENT
// ─────────────────────────────────────────────
router.post("/stories", uploadStoryImages, createStory);
router.put("/stories/:id", uploadStoryImages, updateStory);
router.delete("/stories/:id", deleteStory);

// ─────────────────────────────────────────────
// 📝 BLOG MANAGEMENT
// ─────────────────────────────────────────────
router.post("/blogs", uploadBlogImage, createBlog);
router.put("/blogs/:id", uploadBlogImage, updateBlog);
router.delete("/blogs/:id", deleteBlog);

// ─────────────────────────────────────────────
// ⭐ REVIEW MANAGEMENT
// ─────────────────────────────────────────────
router.post("/reviews", uploadReviewImage, createReview);
router.put("/reviews/:id", uploadReviewImage, updateReview);
router.delete("/reviews/:id", deleteReview);

module.exports = router;