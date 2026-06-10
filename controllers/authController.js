const User = require("../models/User");
const { generateToken } = require("../middleware/auth");

// ── Helper ────────────────────────────────────────────────────────────────────
const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user._id, user.role);

  // Cookie options (useful for SSR frontends)
  const cookieOptions = {
    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  };

  res
    .status(statusCode)
    .cookie("token", token, cookieOptions)
    .json({
      success: true,
      token,
      user: user.toSafeObject(),
    });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/register
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { email, mobile, password, basicInfo } = req.body;
    const normalizedEmail = email?.toLowerCase().trim();
    const normalizedMobile = mobile?.trim();

    // 🔍 Validate required fields
    if (!basicInfo?.firstName || !basicInfo?.gender || !basicInfo?.dateOfBirth) {
      return res.status(422).json({
        success: false,
        message: "Basic info is incomplete",
      });
    }

    // 🔥 Generate name
    const name = `${basicInfo.firstName} ${basicInfo.lastName || ""}`.trim();

    // 🔍 Check existing user
    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { mobile: normalizedMobile }],
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message:
          existing.email === normalizedEmail
            ? "Email is already registered."
            : "Mobile number is already registered.",
      });
    }

    // ─────────────────────────────────────────────
    // 🔥 DOB VALIDATION
    // ─────────────────────────────────────────────
    const dob = new Date(basicInfo.dateOfBirth);
    const today = new Date();

    if (dob >= today) {
      return res.status(422).json({
        success: false,
        message: "Date of birth cannot be in the future",
      });
    }

    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();

    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }

    if (age < 18) {
      return res.status(422).json({
        success: false,
        message: "User must be at least 18 years old",
      });
    }

    // attach age
    basicInfo.age = age;

    // ─────────────────────────────────────────────
    // 🔥 CREATE USER (NEW STRUCTURE)
    // ─────────────────────────────────────────────
    const user = await User.create({
      name,
      email: normalizedEmail,
      mobile: normalizedMobile,
      password,
      basicInfo,

      stats: {
        interestsRemaining: 10,
        contactViewsRemaining: 5,
        profileViewsRemaining: 20,
        imagesRemaining: 10,
     },
    });

    // 🔥 AUTO LOGIN AFTER REGISTER
    sendTokenResponse(user, 201, res);

  } catch (error) {
    console.log("REGISTER ERROR:", error);
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Contact support.",
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/logout
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.logout = (req, res) => {
  res
    .cookie("token", "", { expires: new Date(0), httpOnly: true })
    .status(200)
    .json({ success: true, message: "Logged out successfully." });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/auth/me
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate("premiumPackage", "name duration features");
    res.status(200).json({ success: true, user: user.toSafeObject() });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PUT /api/auth/change-password
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select("+password");

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ success: false, message: "Current password is incorrect." });
    }

    user.password = newPassword;
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};
