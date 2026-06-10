const User = require("../models/User");
const Payment = require("../models/Payment");
const Package = require("../models/Package");

// Utility: Safe async wrapper (optional if you already use one globally)
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// ─────────────────────────────────────────────────────────────
// @route   GET /api/admin/dashboard
// @access  Admin
// ─────────────────────────────────────────────────────────────
exports.getDashboardStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - 7);
  const monthSeriesStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);

  const [
    totalUsers,
    activeUsers,
    premiumUsers,
    freeUsers,
    pendingApproval,
    newUsersThisMonth,
    newUsersThisWeek,
    totalRevenueAgg,
    activePackages,
    paidPayments,
    recentPayments,
    recentUsers,
    genderStats,
    userGrowthStats,
  ] = await Promise.all([
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "user", isActive: true }),
    User.countDocuments({ role: "user", isPremium: true }),
    User.countDocuments({ role: "user", isPremium: { $ne: true } }),
    User.countDocuments({ role: "user", isApproved: false, isActive: true }),
    User.countDocuments({ role: "user", createdAt: { $gte: startOfMonth } }),
    User.countDocuments({ role: "user", createdAt: { $gte: startOfWeek } }),
    Payment.aggregate([
      { $match: { status: "paid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Package.countDocuments({ isActive: true, deletedAt: null }),
    Payment.countDocuments({ status: "paid" }),
    Payment.find({ status: "paid" })
      .sort("-paidAt")
      .limit(5)
      .populate("userId", "name email")
      .populate("packageId", "name")
      .lean(),
    User.find({ role: "user" })
      .select("name email mobile isActive isApproved isPremium createdAt")
      .sort("-createdAt")
      .limit(5)
      .lean(),
    User.aggregate([
      { $match: { role: "user" } },
      { $group: { _id: "$basicInfo.gender", count: { $sum: 1 } } },
    ]),
    User.aggregate([
      {
        $match: {
          role: "user",
          createdAt: { $gte: monthSeriesStart },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          users: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
  ]);

  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const growthLookup = userGrowthStats.reduce((acc, item) => {
    acc[`${item._id.year}-${item._id.month}`] = item.users;
    return acc;
  }, {});
  const userGrowth = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    return {
      month: `${monthNames[date.getMonth()]} ${String(year).slice(-2)}`,
      users: growthLookup[`${year}-${month}`] || 0,
    };
  });

  const genderDistribution = genderStats.reduce((acc, item) => {
    acc[item._id || "unknown"] = item.count;
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: {
      totalUsers,
      activeUsers,
      premiumUsers,
      freeUsers,
      pendingApproval,
      newUsersThisMonth,
      newUsersThisWeek,
      activePackages,
      paidPayments,
      totalRevenue: (totalRevenueAgg[0]?.total || 0) / 100,
      genderDistribution,
      planDistribution: {
        free: freeUsers,
        premium: premiumUsers,
      },
      userGrowth,
      recentPayments,
      recentUsers,
    },
  });
});
// ─────────────────────────────────────────────────────────────
// @route   GET /api/admin/users
// @access  Admin
// ─────────────────────────────────────────────────────────────
exports.getAllUsers = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    role = "user",
    isApproved,
    isPremium,
    isActive,
    gender,
    search,
    status, // 🔥 optional clean filter
    sortBy = "createdAt",
    order = "desc",
  } = req.query;

  const filter = { role };

  // 🔥 Clean status-based filtering (frontend friendly)
  if (status) {
    if (status === "approved") filter.isApproved = true;
    if (status === "pending") filter.isApproved = false;
    if (status === "active") filter.isActive = true;
    if (status === "blocked") filter.isActive = false;
    if (status === "premium") filter.isPremium = true;
  }

  // 🔹 Manual filters (fallback)
  if (typeof isApproved !== "undefined") {
    filter.isApproved = isApproved === "true";
  }

  if (typeof isPremium !== "undefined") {
    filter.isPremium = isPremium === "true";
  }

  if (typeof isActive !== "undefined") {
    filter.isActive = isActive === "true";
  }

  if (gender) {
    filter.gender = gender;
  }

  // 🔹 Search
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { mobile: { $regex: search, $options: "i" } },
    ];
  }

  // 🔹 Pagination
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit));
  const skip = (pageNum - 1) * limitNum;

  // 🔹 Sorting safety
  const allowedSortFields = ["createdAt", "name", "email"];
  const sortField = allowedSortFields.includes(sortBy)
    ? sortBy
    : "createdAt";

  const sortOrder = order === "asc" ? 1 : -1;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-password -passwordResetToken -passwordResetExpires")
      .populate("premiumPackage", "name")
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limitNum)
      .lean(),

    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
    users,
  });
});

// ─────────────────────────────────────────────────────────────
// @route   GET /api/admin/users/:id
// ─────────────────────────────────────────────────────────────
exports.getUserDetail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select("-password -passwordResetToken -passwordResetExpires")
    .populate("premiumPackage", "name duration price features")
    .lean();

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  const payments = await Payment.find({ userId: user._id })
    .populate("packageId", "name price")
    .sort("-createdAt")
    .lean();

  res.status(200).json({
    success: true,
    data: { user, payments },
  });
});

// ─────────────────────────────────────────────────────────────
// Approve User
// ─────────────────────────────────────────────────────────────
exports.approveUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isApproved: true, rejectionReason: null },
    { new: true }
  ).select("-password");

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  res.json({ success: true, message: "User approved", user });
});

// ─────────────────────────────────────────────────────────────
// Reject User
// ─────────────────────────────────────────────────────────────
exports.rejectUser = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const user = await User.findByIdAndUpdate(
    req.params.id,
    {
      isApproved: false,
      rejectionReason: reason || "Profile rejected by admin",
    },
    { new: true }
  ).select("-password");

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  res.json({ success: true, message: "User rejected", user });
});

// ─────────────────────────────────────────────────────────────
// Toggle Active / Block
// ─────────────────────────────────────────────────────────────
exports.toggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  user.isActive = !user.isActive;
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: `User ${user.isActive ? "activated" : "blocked"}`,
    isActive: user.isActive,
  });
});

// ─────────────────────────────────────────────────────────────
// Delete User
// ─────────────────────────────────────────────────────────────
exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  if (user.role === "admin") {
    return res.status(403).json({
      success: false,
      message: "Cannot delete admin account",
    });
  }

  // TODO: delete images from cloudinary here

  await user.deleteOne();

  res.json({
    success: true,
    message: "User deleted successfully",
  });
});
