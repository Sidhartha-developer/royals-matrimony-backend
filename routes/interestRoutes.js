const express = require("express");
const router = express.Router();

// Controllers
const {
  sendInterest,
  getSentInterests,
  getReceivedInterests,
  updateInterestStatus,
  getMatches,
} = require("../controllers/interestController");

// Middleware
const { protect } = require("../middleware/auth");

// 🔥 NEW MIDDLEWARES
const { getActivePlan, checkLimit } = require("../middleware/plan");
const { getTodayInterestCount } = require("../utils/usage");

// 🔐 All routes protected
router.use(protect);

// ─────────────────────────────────────────────
// 💘 SEND INTEREST (WITH PLAN LIMIT)
// ─────────────────────────────────────────────
router.post(
  "/send",
  getActivePlan,
  checkLimit("interests_per_day", getTodayInterestCount),
  sendInterest
);

// ─────────────────────────────────────────────
// 📤 SENT (My Interests)
// ─────────────────────────────────────────────
router.get("/sent", getActivePlan, getSentInterests);

// ─────────────────────────────────────────────
// 📥 RECEIVED (Requests)
// ─────────────────────────────────────────────
router.get("/received", getActivePlan, getReceivedInterests);

// ─────────────────────────────────────────────
// 🔁 ACCEPT / REJECT
// ─────────────────────────────────────────────
router.put("/:id", updateInterestStatus);

// ─────────────────────────────────────────────
// 💞 MATCHES
// ─────────────────────────────────────────────
router.get("/matches", getActivePlan, getMatches);

module.exports = router;
