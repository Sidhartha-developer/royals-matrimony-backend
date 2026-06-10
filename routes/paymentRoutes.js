const express = require("express");
const router = express.Router();
const { body } = require("express-validator");

// 🔥 CONTROLLERS
const {
  createOrder,
  verifyPayment,
  getMyPayments,
  getAllPaymentsAdmin,
  getMyPlan,
} = require("../controllers/paymentController");

// 🔐 MIDDLEWARE
const { protect } = require("../middleware/auth");
const { adminOnly } = require("../middleware/admin");
const { validateRequest } = require("../middleware/errorHandler");

// 🔐 All routes require login
router.use(protect);

// ─────────────────────────────────────────────
// 🟢 CREATE ORDER
// ─────────────────────────────────────────────
const createOrderValidation = [
  body("packageId")
    .notEmpty()
    .withMessage("packageId is required")
    .isMongoId()
    .withMessage("Invalid packageId"),
];

router.post(
  "/create-order",
  createOrderValidation,
  validateRequest,
  createOrder
);

// ─────────────────────────────────────────────
// 🔵 VERIFY PAYMENT
// ─────────────────────────────────────────────
const verifyPaymentValidation = [
  body("razorpay_order_id")
    .notEmpty()
    .withMessage("razorpay_order_id is required"),

  body("razorpay_payment_id")
    .notEmpty()
    .withMessage("razorpay_payment_id is required"),

  body("razorpay_signature")
    .notEmpty()
    .withMessage("razorpay_signature is required"),
];

router.post(
  "/verify",
  verifyPaymentValidation,
  validateRequest,
  verifyPayment
);

// ─────────────────────────────────────────────
// 👤 USER PAYMENTS
// ─────────────────────────────────────────────
router.get("/my-payments", getMyPayments);


router.get("/my-plan", getMyPlan);
// ─────────────────────────────────────────────
// 👑 ADMIN PAYMENTS
// ─────────────────────────────────────────────
router.get(
  "/admin/all",
  adminOnly, // 🔥 IMPORTANT
  getAllPaymentsAdmin
);

module.exports = router;