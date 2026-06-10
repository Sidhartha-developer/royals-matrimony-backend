const express = require("express");
const router = express.Router();
const { body } = require("express-validator");

const {
  register,
  login,
  logout,
  getMe,
  changePassword,
} = require("../controllers/authController");

const { protect } = require("../middleware/auth");
const { validateRequest } = require("../middleware/errorHandler");

// ── Validation chains ─────────────────────────────────────────────────────────
const registerValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 60 }),

  body("email")
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),

  body("mobile")
    .matches(/^[6-9]\d{9}$/)
    .withMessage("Valid 10-digit Indian mobile number is required"),

  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage("Password must contain uppercase, lowercase, and a number"),

  // 🔥 FIXED: nested validation
  body("basicInfo.gender")
    .isIn(["male", "female", "other"])
    .withMessage("Gender is required"),

  body("basicInfo.dateOfBirth")
    .notEmpty()
    .withMessage("Date of birth is required"),
];

const loginValidation = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

const changePasswordValidation = [
  body("currentPassword").notEmpty().withMessage("Current password is required"),
  body("newPassword")
    .isLength({ min: 8 }).withMessage("New password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage("Password must contain uppercase, lowercase, and a number"),
];

// ── Routes ────────────────────────────────────────────────────────────────────
router.post("/register", registerValidation, validateRequest, register);
router.post("/login", loginValidation, validateRequest, login);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.put("/change-password", protect, changePasswordValidation, validateRequest, changePassword);

module.exports = router;
