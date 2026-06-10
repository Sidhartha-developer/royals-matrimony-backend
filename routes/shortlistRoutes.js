// routes/shortlistRoutes.js

const express = require("express");
const router = express.Router();

const {
  addToShortlist,
  getShortlist,
  removeFromShortlist,
  checkShortlisted,
} = require("../controllers/shortlistController");

const { protect } = require("../middleware/auth");

// 🔥 NEW IMPORTS
const { getActivePlan, checkLimit } = require("../middleware/plan");
const { getShortlistCount } = require("../utils/usage");

// 🔐 All routes protected
router.use(protect);

// ─────────────────────────────────────────────
// ➕ ADD TO SHORTLIST (WITH PLAN LIMIT)
// ─────────────────────────────────────────────
router.post(
  "/add/:id",
  getActivePlan,
  checkLimit("shortlist_limit", getShortlistCount),
  addToShortlist
);

// ─────────────────────────────────────────────
// 📥 GET ALL SHORTLIST
// ─────────────────────────────────────────────
router.get("/", getActivePlan, getShortlist);

// ─────────────────────────────────────────────
// ❌ REMOVE FROM SHORTLIST
// ─────────────────────────────────────────────
router.delete("/:id", removeFromShortlist);

// ─────────────────────────────────────────────
// 🔍 CHECK SHORTLISTED
// ─────────────────────────────────────────────
router.get("/check/:id", checkShortlisted);

module.exports = router;
