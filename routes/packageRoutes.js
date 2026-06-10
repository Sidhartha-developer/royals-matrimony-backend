const express = require("express");
const router = express.Router();

const {
  getAllPackages,
  getPackageById,
  getAllPackagesAdmin,
  createPackage,
  updatePackage,
  togglePackageStatus,
  deletePackage,
} = require("../controllers/packageController");

const { protect } = require("../middleware/auth");
const { adminOnly } = require("../middleware/admin");

// ─────────────────────────────────────────
// 🔐 ADMIN ROUTES (ALWAYS FIRST)
// ─────────────────────────────────────────

// 📦 Get all packages (admin)
router.get("/admin/all", protect, adminOnly, getAllPackagesAdmin);

// ➕ Create package
router.post("/admin", protect, adminOnly, createPackage);

// ✏️ Update package
router.put("/admin/:id", protect, adminOnly, updatePackage);

// 🔁 Toggle active/inactive
router.patch(
  "/admin/:id/toggle-status",
  protect,
  adminOnly,
  togglePackageStatus
);

// ❌ Soft delete
router.delete(
  "/admin/:id",
  protect,
  adminOnly,
  deletePackage
);

// ─────────────────────────────────────────
// 🌍 PUBLIC ROUTES (ALWAYS AFTER ADMIN)
// ─────────────────────────────────────────

// 📦 Get active packages
router.get("/", getAllPackages);

// 📦 Get single package
router.get("/:id", getPackageById);

module.exports = router;