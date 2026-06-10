const crypto = require("crypto");
const razorpay = require("../config/razorpay");
const Payment = require("../models/Payment");
const Package = require("../models/Package");
const User = require("../models/User");
const {
  buildPlanSnapshot,
  getActivePlanForUser,
} = require("../utils/planPolicy");

// ─────────────────────────────────────────────
// CREATE ORDER
// ─────────────────────────────────────────────
exports.createOrder = async (req, res, next) => {
  try {
    const { packageId } = req.body;

    if (!packageId) {
      return res.status(400).json({
        success: false,
        message: "packageId is required",
      });
    }

    const pkg = await Package.findOne({
      _id: packageId,
      isActive: true,
    }).select("name price duration features");

    if (!pkg) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    // 🟢 FREE PLAN HANDLING
    if (pkg.price === 0) {
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + pkg.duration);

      await User.findByIdAndUpdate(req.user._id, {
        isPremium: true,
        premiumPackage: pkg._id,
        premiumActivatedAt: new Date(),
        premiumExpiresAt: expiryDate,
      });

      return res.status(200).json({
        success: true,
        message: "Free plan activated successfully",
      });
    }

    const amountInPaise = pkg.price * 100;

    // 🔥 CREATE RAZORPAY ORDER
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `ord_${Date.now()}`,
      notes: {
        userId: req.user._id.toString(),
        packageId: pkg._id.toString(),
      },
    });

    // 💾 SAVE PAYMENT
    const payment = await Payment.create({
      userId: req.user._id,
      packageId: pkg._id,
      razorpayOrderId: razorpayOrder.id,
      amount: amountInPaise,
      currency: "INR",
      status: "created",

      // 🔥 SNAPSHOT (important)
      packageSnapshot: buildPlanSnapshot(pkg),
    });

    return res.status(201).json({
      success: true,
      order: razorpayOrder,
      keyId: process.env.RAZORPAY_KEY_ID,
      paymentId: payment._id,
      package: pkg,
      prefill: {
        name: req.user.name,
        email: req.user.email,
        contact: req.user.mobile,
      },
    });
  } catch (error) {
    console.error("Create Order Error:", error);
    next(error);
  }
};

// ─────────────────────────────────────────────
// VERIFY PAYMENT
// ─────────────────────────────────────────────
exports.verifyPayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Missing payment details",
      });
    }

    // 🔍 FIND PAYMENT FIRST
    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
    }).populate("packageId");

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    // 🚫 PREVENT DUPLICATE PROCESSING
    if (payment.status !== "created") {
      return res.status(400).json({
        success: false,
        message: "Payment already processed",
      });
    }

    // 🔐 VERIFY SIGNATURE
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      await Payment.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id },
        {
          status: "failed",
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
        }
      );

      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    // 🧠 CALCULATE EXPIRY
    const now = new Date();
    const expiryDate = new Date(now);
    expiryDate.setDate(
      expiryDate.getDate() + payment.packageId.duration
    );

    // 💾 UPDATE PAYMENT
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.status = "paid";
    payment.paidAt = now;
    payment.expiresAt = expiryDate;

    await payment.save();

    // 👤 UPDATE USER
    await User.findByIdAndUpdate(payment.userId, {
      isPremium: true,
      premiumPackage: payment.packageId._id,
      premiumActivatedAt: now,
      premiumExpiresAt: expiryDate,
    });

    return res.status(200).json({
      success: true,
      message: "Payment successful",
      payment: {
        id: payment._id,
        razorpayPaymentId: razorpay_payment_id,
        razorpayOrderId: razorpay_order_id,
        status: payment.status,
        expiresAt: payment.expiresAt,
      },
    });
  } catch (error) {
    console.error("Verify Payment Error:", error);
    next(error);
  }
};

// ─────────────────────────────────────────────
// USER PAYMENTS
// ─────────────────────────────────────────────
exports.getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({
      userId: req.user._id,
    })
      .populate("packageId", "name price duration")
      .sort("-createdAt");

    res.status(200).json({
      success: true,
      payments,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// ADMIN PAYMENTS
// ─────────────────────────────────────────────
exports.getAllPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate("userId", "name email mobile")
      .populate("packageId", "name price duration")
      .sort("-createdAt");

    res.status(200).json({
      success: true,
      payments,
    });
  } catch (error) {
    next(error);
  }
};

// 🔥 GET ALL PAYMENTS (ADMIN)
exports.getAllPaymentsAdmin = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate("userId", "name email mobile")
      .populate("packageId", "name price duration")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// 👤 GET MY PLAN
// ─────────────────────────────────────────────
exports.getMyPlan = async (req, res, next) => {
  try {
    const activePlan = await getActivePlanForUser(req.user);

    if (!activePlan?.plan) {
      return res.status(200).json({
        success: true,
        isPremium: false,
        plan: null,
        expiresAt: null,
        daysRemaining: 0,
      });
    }

    const now = new Date();
    const expiresAt = activePlan.expiresAt;
    const daysRemaining = Math.max(
      0,
      Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24))
    );

    res.status(200).json({
      success: true,
      isPremium: true,
      plan: activePlan.plan,
      expiresAt,
      daysRemaining,
      source: activePlan.source,
    });
  } catch (error) {
    next(error);
  }
};
