const express = require("express");
const router = express.Router();

const {
  createStory,
  getApprovedStories,
  getAllStories,
  updateStoryStatus,
  createByAdmin,
  updateStory,
  deleteStory,
} = require("../controllers/happyStoryController");

const { protect, adminOnly } = require("../middleware/auth");
const { uploadStoryImages } = require("../middleware/upload");

// ─────────────────────────────────────────────
// 🌐 PUBLIC
// ─────────────────────────────────────────────
router.get("/", getApprovedStories);

// ─────────────────────────────────────────────
// 👤 USER
// ─────────────────────────────────────────────
router.post("/", protect, uploadStoryImages, createStory);

// ─────────────────────────────────────────────
// 👑 ADMIN (IMPORTANT ORDER)
// ─────────────────────────────────────────────
router.get("/admin", protect, adminOnly, getAllStories);

router.post(
  "/admin",
  protect,
  adminOnly,
  uploadStoryImages,
  createByAdmin
);

router.put(
  "/:id",
  protect,
  adminOnly,
  uploadStoryImages,
  updateStory
);

router.delete("/:id", protect, adminOnly, deleteStory);

router.put("/:id/status", protect, adminOnly, updateStoryStatus);

// ─────────────────────────────────────────────
console.log("✅ HappyStory Routes Loaded");

module.exports = router;