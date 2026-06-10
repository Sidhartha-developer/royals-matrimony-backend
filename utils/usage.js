// utils/usage.js

const Interest = require("../models/Interest");
const ContactView = require("../models/ContactView");
const ProfileView = require("../models/ProfileView");
const Shortlist = require("../models/Shortlist");

// ─────────────────────────────────────────────
// 📊 COUNT TODAY'S INTERESTS
// ─────────────────────────────────────────────
exports.getTodayInterestCount = async (req) => {
  const userId = req.user._id;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const count = await Interest.countDocuments({
    fromUser: userId,
    createdAt: { $gte: startOfDay },
  });

  return count;
};

// 📊 TOTAL CONTACT VIEWS (lifetime or per plan — we’ll use lifetime for now)
exports.getContactViewCount = async (req) => {
  const userId = req.user._id;

  return await ContactView.countDocuments({
    viewer: userId,
  });
};

exports.getContactViewCountForLimit = async (req) => {
  const userId = req.user._id;
  const viewedUser = req.params.targetUserId || req.params.id;

  if (viewedUser) {
    const alreadyViewed = await ContactView.exists({
      viewer: userId,
      viewedUser,
    });

    if (alreadyViewed) return 0;
  }

  return await ContactView.countDocuments({
    viewer: userId,
  });
};

// 📊 PROFILE VIEWS TODAY (UNIQUE)
exports.getTodayProfileViewCount = async (req) => {
  const userId = req.user._id;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  return await ProfileView.countDocuments({
    viewer: userId,
    createdAt: { $gte: startOfDay },
  });
};

// 📊 TOTAL SHORTLIST COUNT
exports.getShortlistCount = async (req) => {
  return await Shortlist.countDocuments({
    user: req.user._id,
  });
};

// 📊 IMAGE COUNT
exports.getImageCount = async (req) => {
  const User = require("../models/User");

  const user = await User.findById(req.user._id).select("images");

  return user.images.length;
};
