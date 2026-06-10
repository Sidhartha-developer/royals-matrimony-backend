const User = require("../models/User");
const { deleteImage } = require("../config/cloudinary");
const ContactView = require("../models/ContactView");
const ProfileView = require("../models/ProfileView")
const {
  LOCKED_FEATURES,
  getActivePlanForUser,
} = require("../utils/planPolicy");
const { calculateProfileCompletion } = require("../utils/profileCompletion");


// ─────────────────────────────────────────────
// 🧠 HELPER: Remove restricted fields
// ─────────────────────────────────────────────
const removeRestrictedFields = (body) => {
  const restricted = [
    "password", "role", "isApproved", "isPremium",
    "premiumPackage", "premiumExpiresAt", "isActive",
    "otp", "otpExpires",
  ];

  restricted.forEach((field) => delete body[field]);
};

// ─────────────────────────────────────────────
// @route   GET /api/users/profile
// ─────────────────────────────────────────────
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "premiumPackage",
      "name duration features price"
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const completion = calculateProfileCompletion(user);

    res.status(200).json({
      success: true,
      user: user.toSafeObject(),
      profileCompletion: completion.percentage,
      completion,
      stats: user.stats, 
    });
  } catch (error) {
    next(error);
  }
};

const validateProfileData = (body) => {
  const errors = [];

  // BASIC INFO
  if (body.basicInfo) {
    const { gender, dateOfBirth } = body.basicInfo;

    if (gender && !["male", "female", "other"].includes(gender)) {
      errors.push("Invalid gender value");
    }

    if (dateOfBirth) {
      const age =
        (Date.now() - new Date(dateOfBirth)) /
        (1000 * 60 * 60 * 24 * 365);

      if (age < 18) {
        errors.push("User must be at least 18 years old");
      }
    }
  }

  // PHYSICAL
  if (body.physical?.weight && body.physical.weight < 20) {
    errors.push("Weight seems invalid");
  }

  return errors;
};

// ─────────────────────────────────────────────
// @route   PUT /api/users/profile
// 🔥 FULLY DYNAMIC SECTION UPDATE
// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
// @route   PUT /api/users/profile
// 🔥 FINAL CLEAN VERSION
// ─────────────────────────────────────────────
exports.updateProfile = async (req, res, next) => {
  try {
    // ✅ VALIDATION
    const errors = validateProfileData(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
      });
    }

    // ✅ REMOVE RESTRICTED FIELDS
    removeRestrictedFields(req.body);

    // ✅ FIND USER
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const updateFields = {};

    // ✅ ALL SECTIONS
    const sections = [
      "basicInfo",
      "religionInfo",
      "physical",
      "professional",
      "family",
      "lifestyle",
      "partnerPreferences",
      "presentAddress",
      "permanentAddress",
      "personality",
      "residency",
      "language",
      "hobbies",
      "horoscope",
    ];

    // ✅ MERGE SECTIONS SAFELY
    sections.forEach((section) => {
      if (req.body[section]) {
        updateFields[section] = {
          ...(user[section] || {}),
          ...(req.body[section] || {}),
        };
      }
    });

    // ✅ ARRAYS (REPLACE)
    if (req.body.education) updateFields.education = req.body.education;
    if (req.body.career) updateFields.career = req.body.career;

    // ✅ SIMPLE FIELDS
    if (req.body.introduction !== undefined) {
      updateFields.introduction = req.body.introduction;
    }

    if (req.body.name !== undefined) {
      updateFields.name = req.body.name;
    }

    // ✅ UPDATE USER
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).populate("premiumPackage", "name duration features");

    // ✅ PROFILE COMPLETION
    const completion = calculateProfileCompletion(updatedUser);

    updatedUser.profileCompletion = completion.percentage;
    await updatedUser.save();

    // ✅ SINGLE RESPONSE ONLY (IMPORTANT)
    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: updatedUser.toSafeObject(),
      profileCompletion: completion.percentage,
      completion,
    });

  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @route   POST /api/users/upload-images
// ─────────────────────────────────────────────
exports.uploadImages = async (req, res, next) => {
  try {
    // 🔒 no files
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No images uploaded.",
      });
    }

    const user = await User.findById(req.user._id).select("images");
    if (!user) {
      // cleanup just in case
      for (const file of req.files) {
        await deleteImage(file.filename);
      }
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // 🔥 Plan limit from snapshot (0 = unlimited)
    const planLimit =
      req.plan?.features?.limits?.photo_upload_limit ?? 3;

    const currentCount = user.images.length;
    const incomingCount = req.files.length;
    const totalAfterUpload = currentCount + incomingCount;

    // 🚫 If limited plan and exceeding limit
    if (planLimit !== 0 && totalAfterUpload > planLimit) {
      // how many can we actually accept?
      const remainingSlots = Math.max(planLimit - currentCount, 0);

      // nothing can be accepted → delete all uploaded files
      if (remainingSlots === 0) {
        for (const file of req.files) {
          await deleteImage(file.filename);
        }
        return res.status(400).json({
          success: false,
          message: `Max ${planLimit} images allowed. You already have ${currentCount}.`,
        });
      }

      // partial accept: keep only allowed files, delete rest
      const allowedFiles = req.files.slice(0, remainingSlots);
      const extraFiles = req.files.slice(remainingSlots);

      for (const file of extraFiles) {
        await deleteImage(file.filename);
      }

      const newImages = allowedFiles.map((file) => ({
        url: file.path,
        publicId: file.filename,
      }));

      user.images.push(...newImages);
      await user.save();

      return res.status(200).json({
        success: true,
        message: `Only ${remainingSlots} image(s) uploaded. Limit is ${planLimit}.`,
        images: user.images,
      });
    }

    // ✅ Within limit OR unlimited
    const newImages = req.files.map((file) => ({
      url: file.path,
      publicId: file.filename,
    }));

    user.images.push(...newImages);
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Images uploaded successfully.",
      images: user.images,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @route   DELETE /api/users/images/:publicId
// ─────────────────────────────────────────────
exports.deleteImage = async (req, res, next) => {
  try {
    const publicId = decodeURIComponent(req.params.publicId);

    const user = await User.findById(req.user._id);
    const index = user.images.findIndex((img) => img.publicId === publicId);

    if (index === -1) {
      return res.status(404).json({ success: false, message: "Image not found." });
    }

    await deleteImage(publicId);

    user.images.splice(index, 1);
    await user.save();

    res.status(200).json({
      success: true,
      message: "Image deleted.",
      images: user.images,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @route   GET /api/users/:id
// ─────────────────────────────────────────────
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findOne({
      _id: req.params.id,
      role: "user",
      isApproved: true,
      isActive: true,
    }).select("-password -passwordResetToken -passwordResetExpires");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Profile not found.",
      });
    }

    const userObj = user.toObject();

    // 🔥 PLAN FEATURES (from snapshot)
    const canViewContact =
      req.plan?.features?.access?.contact_access ||
      req.user.role === "admin";

    const canViewImages =
      req.plan?.features?.access?.image_access ||
      req.user.role === "admin";

    // 🔒 CONTACT LOCK
    if (!canViewContact) {
      delete userObj.email;
      delete userObj.mobile;
    }

    // 🔒 IMAGE LOCK
    if (!canViewImages) {
      userObj.images = (userObj.images || []).map(() => ({
        url: "/locked-image.png",
        locked: true,
      }));
    }

    res.status(200).json({
      success: true,
      user: userObj,
    });
  } catch (error) {
    next(error);
  }
};

exports.sendInterest = async (req, res, next) => {
  try {
    const { targetUserId } = req.body;

    const user = await User.findById(req.user._id);

    // ❌ No interests left
    if (user.stats.interestsRemaining <= 0) {
      return res.status(400).json({
        success: false,
        message: "No interests remaining. Upgrade your plan.",
      });
    }

    // ❌ Prevent self interest
    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({
        success: false,
        message: "You cannot send interest to yourself",
      });
    }

    // 🔥 Add interest (simple version)
    user.activity = user.activity || {};
    user.activity.interestsSent = user.activity.interestsSent || [];

    user.activity.interestsSent.push({
      user: targetUserId,
      status: "pending",
    });

    // 🔥 DECREMENT
    user.stats.interestsRemaining -= 1;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Interest sent successfully",
      remaining: user.stats.interestsRemaining,
    });

  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────
// 👀 VIEW PROFILE
// ─────────────────────────────

exports.viewProfile = async (req, res, next) => {
  try {
    const viewerId = req.user._id;
    const targetUserId = req.params.targetUserId;

    if (viewerId.toString() === targetUserId) {
      return res.status(400).json({
        success: false,
        message: "You cannot view your own profile",
      });
    }

    const user = await User.findById(targetUserId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    // 🔥 CHECK IF ALREADY VIEWED TODAY
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const alreadyViewed = await ProfileView.findOne({
      viewer: viewerId,
      viewedUser: targetUserId,
      createdAt: { $gte: startOfDay },
    });

    // 🔥 ONLY CREATE IF NOT VIEWED TODAY
    if (!alreadyViewed) {
      await ProfileView.create({
        viewer: viewerId,
        viewedUser: targetUserId,
      });
    }

    res.status(200).json({
      success: true,
      user,
    });

  } catch (err) {
    next(err);
  }
};
// ─────────────────────────────
// 📞 VIEW CONTACT
// ─────────────────────────────
exports.viewContact = async (req, res, next) => {
  try {
    const { targetUserId } = req.params;

    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({
        success: false,
        message: "You cannot view your own contact",
      });
    }

    const target = await User.findById(targetUserId).select("mobile email");

    if (!target) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await ContactView.updateOne(
      {
        viewer: req.user._id,
        viewedUser: targetUserId,
      },
      {
        $setOnInsert: {
          viewer: req.user._id,
          viewedUser: targetUserId,
        },
      },
      { upsert: true }
    );

    res.status(200).json({
      success: true,
      contact: {
        mobile: target.mobile,
        email: target.email,
      },
    });

  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// 🔍 GET ALL USERS (FOR BROWSE)
// @route   GET /api/users
// ─────────────────────────────────────────────
exports.getAllUsers = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user._id);

    // ❌ If gender not set → block
    if (!currentUser.basicInfo?.gender) {
      return res.status(400).json({
        success: false,
        message: "Please complete your profile first",
      });
    }

    const users = await User.find({
      _id: { $ne: req.user._id }, // exclude self
      role: "user",
      isActive: true,
      isApproved: true,

      // 🔥 Opposite gender filter
      "basicInfo.gender": {
        $ne: currentUser.basicInfo.gender,
      },
    }).select("name images basicInfo presentAddress");

    const canViewImages =
      req.plan?.features?.access?.image_access ||
      req.user.role === "admin";

    const safeUsers = users.map((user) => {
      const userObj = user.toObject();

      if (!canViewImages) {
        userObj.images = (userObj.images || []).map(() => ({
          url: "/locked-image.png",
          locked: true,
        }));
      }

      return userObj;
    });

    res.status(200).json({
      success: true,
      count: safeUsers.length,
      users: safeUsers,
    });

  } catch (error) {
    next(error);
  }
};

// 🔥 GET PREMIUM / NEW MEMBERS (WITH IMAGES ONLY)
exports.getFeaturedUsers = async (req, res, next) => {
  try {
    const users = await User.find({
      role: "user",
      isActive: true,
      isApproved: true,
      images: { $exists: true, $ne: [] }, // ✅ ONLY USERS WITH IMAGES
    })
      .sort({ createdAt: -1 }) // 🔥 newest first
      .limit(20) // keep it light
      .select("name userId images");

    res.status(200).json({
      success: true,
      users,
    });
  } catch (err) {
    next(err);
  }
};

exports.getUsageStats = async (req, res, next) => {
  try {
    const {
      getTodayInterestCount,
      getContactViewCount,
      getTodayProfileViewCount,
      getShortlistCount,
      getImageCount,
    } = require("../utils/usage");

    const activePlan = await getActivePlanForUser(req.user);
    const features = activePlan?.plan?.features || LOCKED_FEATURES;

    const [
      interestsUsed,
      contactViewsUsed,
      profileViewsUsed,
      shortlistUsed,
      imageCount,
    ] = await Promise.all([
      getTodayInterestCount(req),
      getContactViewCount(req),
      getTodayProfileViewCount(req),
      getShortlistCount(req),
      getImageCount(req),
    ]);

    res.status(200).json({
      success: true,
      isPremium: !!activePlan?.plan,
      plan: activePlan?.plan || null,
      access: features.access,
      limits: features.limits,
      usage: {
        interestsUsed,
        contactViewsUsed,
        profileViewsUsed,
        shortlistUsed,
        imageCount,
      },
    });
  } catch (error) {
    next(error);
  }
};


