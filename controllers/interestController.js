const Interest = require("../models/Interest");
const User = require("../models/User");
const sanitizeUserForPlan = (user, req) => {
  if (!user) return user;

  const canViewImages =
    req.plan?.features?.access?.image_access ||
    req.user.role === "admin";

  const userObj = typeof user.toObject === "function" ? user.toObject() : user;

  if (!canViewImages) {
    userObj.images = (userObj.images || []).map(() => ({
      url: "/locked-image.png",
      locked: true,
    }));
  }

  return userObj;
};


// ─────────────────────────────────────────────
// 💘 SEND INTEREST
// ─────────────────────────────────────────────
exports.sendInterest = async (req, res, next) => {
  try {
    const fromUser = req.user._id;
    const { toUserId } = req.body;

    if (!toUserId) {
      return res.status(400).json({
        success: false,
        message: "Target user is required",
      });
    }

    if (fromUser.toString() === toUserId) {
      return res.status(400).json({
        success: false,
        message: "You cannot send interest to yourself",
      });
    }

    // 🔍 Check duplicate
    const existing = await Interest.findOne({
      fromUser,
      toUser: toUserId,
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Interest already sent",
      });
    }

    // 💎 Future: check plan limits here

    const interest = await Interest.create({
      fromUser,
      toUser: toUserId,
    });

    res.status(201).json({
      success: true,
      message: "Interest sent successfully",
      interest: interest.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};


// ─────────────────────────────────────────────
// 📤 GET SENT INTERESTS
// ─────────────────────────────────────────────
exports.getSentInterests = async (req, res, next) => {
  try {
    const interests = await Interest.find({
      fromUser: req.user._id,
    })
      .populate("toUser", "name email images basicInfo")
      .sort({ createdAt: -1 });

    const safeInterests = interests.map((interest) => {
      const interestObj =
        typeof interest.toObject === "function" ? interest.toObject() : interest;
      interestObj.toUser = sanitizeUserForPlan(interestObj.toUser, req);
      return interestObj;
    });

    res.status(200).json({
      success: true,
      count: safeInterests.length,
      interests: safeInterests,
    });
  } catch (error) {
    next(error);
  }
};


// ─────────────────────────────────────────────
// 📥 GET RECEIVED INTERESTS
// ─────────────────────────────────────────────
exports.getReceivedInterests = async (req, res, next) => {
  try {
    const interests = await Interest.find({
      toUser: req.user._id,
    })
      .populate("fromUser", "name email images basicInfo")
      .sort({ createdAt: -1 });

    const safeInterests = interests.map((interest) => {
      const interestObj =
        typeof interest.toObject === "function" ? interest.toObject() : interest;
      interestObj.fromUser = sanitizeUserForPlan(interestObj.fromUser, req);
      return interestObj;
    });

    res.status(200).json({
      success: true,
      count: safeInterests.length,
      interests: safeInterests,
    });
  } catch (error) {
    next(error);
  }
};


// ─────────────────────────────────────────────
// 🔁 ACCEPT / REJECT
// ─────────────────────────────────────────────
exports.updateInterestStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const interest = await Interest.findById(id);

    if (!interest) {
      return res.status(404).json({
        success: false,
        message: "Interest not found",
      });
    }

    // 🔐 Only receiver can accept/reject
    if (interest.toUser.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    interest.status = status;
    await interest.save();

    res.status(200).json({
      success: true,
      message: `Interest ${status}`,
      interest,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMatches = async (req, res, next) => {
  try {
    console.log("MATCH API HIT");
    const userId = req.user._id;

    const interests = await Interest.find({
      status: "accepted",
      $or: [
        { fromUser: userId },
        { toUser: userId },
      ],
    })
      .populate("fromUser", "name email images basicInfo")
      .populate("toUser", "name email images basicInfo")
      .sort({ updatedAt: -1 });

    // 🎯 Get the "other person"
    const matches = interests.map((i) => {
      const match = i.fromUser._id.toString() === userId.toString()
        ? i.toUser
        : i.fromUser;

      return sanitizeUserForPlan(match, req);
    });

    res.status(200).json({
      success: true,
      count: matches.length,
      matches,
    });
  } catch (error) {
    next(error);
  }
};
