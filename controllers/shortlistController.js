// controllers/shortlistController.js

const Shortlist = require("../models/Shortlist");
const User = require("../models/User");

// ─────────────────────────────────────────────
// ➕ ADD TO SHORTLIST
// ─────────────────────────────────────────────
exports.addToShortlist = async (req, res, next) => {
  try {
    const targetUserId = req.params.id || req.body.targetUserId;

    if (!targetUserId) {
      return res.status(400).json({
        success: false,
        message: "Target user is required",
      });
    }

    // ❌ prevent self
    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({
        success: false,
        message: "You cannot shortlist yourself",
      });
    }

    // 🔥 check duplicate
    const existing = await Shortlist.findOne({
      user: req.user._id,
      shortlistedUser: targetUserId,
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Already shortlisted",
      });
    }

    await Shortlist.create({
      user: req.user._id,
      shortlistedUser: targetUserId,
    });

    res.status(200).json({
      success: true,
      message: "Added to shortlist",
    });

  } catch (error) {
    next(error);
  }
};


// ─────────────────────────────────────────────
// 📥 GET SHORTLIST
// ─────────────────────────────────────────────
exports.getShortlist = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const list = await Shortlist.find({
      user: userId,
      isActive: true,
    })
      .populate("shortlistedUser", "name email images basicInfo presentAddress")
      .sort({ createdAt: -1 })
      .lean();

    const users = list.map((item) => item.shortlistedUser);
    const canViewImages =
      req.plan?.features?.access?.image_access ||
      req.user.role === "admin";

    const safeUsers = users.filter(Boolean).map((user) => {
      if (canViewImages) return user;

      return {
        ...user,
        images: (user.images || []).map(() => ({
          url: "/locked-image.png",
          locked: true,
        })),
      };
    });

    return res.status(200).json({
      success: true,
      count: safeUsers.length,
      shortlist: safeUsers,
    });

  } catch (error) {
    next(error);
  }
};


// ─────────────────────────────────────────────
// ❌ REMOVE FROM SHORTLIST
// ─────────────────────────────────────────────
exports.removeFromShortlist = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { id: targetUserId } = req.params;

    const item = await Shortlist.findOneAndDelete({
      user: userId,
      shortlistedUser: targetUserId,
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Shortlist item not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Removed from shortlist",
    });

  } catch (error) {
    next(error);
  }
};


// ─────────────────────────────────────────────
// 🔍 CHECK IF USER IS SHORTLISTED
// ─────────────────────────────────────────────
exports.checkShortlisted = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { id: targetUserId } = req.params;

    const exists = await Shortlist.exists({
      user: userId,
      shortlistedUser: targetUserId,
    });

    return res.status(200).json({
      success: true,
      shortlisted: !!exists,
    });

  } catch (error) {
    next(error);
  }
};
