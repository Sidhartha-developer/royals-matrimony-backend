const express = require("express");
const router = express.Router();

const {
  getAllReviews,
  submitReview,
  getAllReviewsAdmin,
  updateReviewStatus,
  createReview,
  updateReview,
  deleteReview,
} = require("../controllers/reviewController");

const { protect, adminOnly } = require("../middleware/auth");
const { uploadReviewImage } = require("../middleware/upload"); // ✅ ADD THIS

// 🌐 PUBLIC
router.get("/", getAllReviews);

// 👤 USER (SUBMIT REVIEW WITH IMAGE)
router.post(
  "/",
  protect,
  uploadReviewImage, // 🔥 VERY IMPORTANT
  submitReview
);

// 👑 ADMIN
router.get("/admin", protect, adminOnly, getAllReviewsAdmin);

// create review manually (admin)
router.post(
  "/admin",
  protect,
  adminOnly,
  uploadReviewImage, // optional but recommended
  createReview
);

// update full review (edit)
router.put(
  "/admin/:id",
  protect,
  adminOnly,
  uploadReviewImage, // if updating image
  updateReview
);

// update status
router.put("/admin/:id/status", protect, adminOnly, updateReviewStatus);

// delete
router.delete("/admin/:id", protect, adminOnly, deleteReview);

module.exports = router;