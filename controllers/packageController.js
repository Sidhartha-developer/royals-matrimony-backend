const Package = require("../models/Package");
const { normalizeFeatures } = require("../utils/planPolicy");

// ─────────────────────────────────────────────
// 🔥 FEATURE VALIDATOR (CRITICAL)
// ─────────────────────────────────────────────
const validateFeatures = (features = {}) => {
  return normalizeFeatures(features, {
    access: {
      image_access: false,
      contact_access: false,
    },
    limits: {
      interests_per_day: 5,
      profile_views_per_day: 10,
      shortlist_limit: 5,
      photo_upload_limit: 3,
      contact_limit: -1,
    },
    boosts: {
      highlight: false,
      priority: false,
      verified_badge: false,
      top_search: false,
      personal_assistance: false,
      video_profile: false,
    },
  });
};

// ─────────────────────────────────────────────
// @route   GET /api/packages (PUBLIC)
// ─────────────────────────────────────────────
exports.getAllPackages = async (req, res, next) => {
  try {
    const packages = await Package.find({
      isActive: true,
      deletedAt: null,
    })
      .sort({ sortOrder: 1, price: 1 })
      .lean();

    res.status(200).json({
      success: true,
      count: packages.length,
      packages,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @route   GET /api/packages/:id
// ─────────────────────────────────────────────
exports.getPackageById = async (req, res, next) => {
  try {
    const pkg = await Package.findOne({
      _id: req.params.id,
      deletedAt: null,
    }).lean();

    if (!pkg) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    res.status(200).json({
      success: true,
      package: pkg,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @route   GET /api/admin/packages
// ─────────────────────────────────────────────
exports.getAllPackagesAdmin = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;

    const packages = await Package.find()
      .sort({ sortOrder: 1, price: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    const total = await Package.countDocuments();

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      count: packages.length,
      packages,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @route   POST /api/admin/packages
// ─────────────────────────────────────────────
exports.createPackage = async (req, res, next) => {
  try {
    let { name, price, duration, features, sortOrder } = req.body;

    // ✅ VALIDATION
    if (!name || price === undefined || price === null || !duration) {
      return res.status(400).json({
        success: false,
        message: "Name, price and duration are required",
      });
    }

    name = name.trim();
    price = Number(price);
    duration = Number(duration);

    if (isNaN(price) || isNaN(duration)) {
      return res.status(400).json({
        success: false,
        message: "Invalid price or duration",
      });
    }

    // 🔥 VALIDATE FEATURES
    const finalFeatures = validateFeatures(features);

    // 🚫 DUPLICATE CHECK
    const existing = await Package.findOne({ name });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Package already exists",
      });
    }

    const pkg = await Package.create({
      name,
      price,
      duration,
      features: finalFeatures,
      sortOrder,
      createdBy: req.user?._id,
    });

    res.status(201).json({
      success: true,
      message: "Package created",
      package: pkg,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @route   PUT /api/admin/packages/:id
// ─────────────────────────────────────────────
exports.updatePackage = async (req, res, next) => {
  try {
    const { name, price, duration, features, sortOrder, isActive } = req.body;

    const updates = {};

    // ✅ NAME CHECK
    if (name) {
      const existing = await Package.findOne({
        name,
        _id: { $ne: req.params.id },
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: "Package name already exists",
        });
      }

      updates.name = name.trim();
    }

    if (price !== undefined) updates.price = Number(price);
    if (duration !== undefined) updates.duration = Number(duration);
    if (features) updates.features = validateFeatures(features);
    if (sortOrder !== undefined) updates.sortOrder = sortOrder;
    if (isActive !== undefined) updates.isActive = isActive;

    updates.updatedBy = req.user?._id;

    const pkg = await Package.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!pkg) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Package updated",
      package: pkg,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @route   PATCH /api/admin/packages/:id/toggle
// ─────────────────────────────────────────────
exports.togglePackageStatus = async (req, res, next) => {
  try {
    const pkg = await Package.findById(req.params.id);

    if (!pkg) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    pkg.isActive = !pkg.isActive;
    pkg.updatedBy = req.user?._id;

    await pkg.save();

    res.status(200).json({
      success: true,
      message: "Status updated",
      package: pkg,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @route   DELETE /api/admin/packages/:id (SOFT DELETE)
// ─────────────────────────────────────────────
exports.deletePackage = async (req, res, next) => {
  try {
    const pkg = await Package.findById(req.params.id);

    if (!pkg) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    pkg.deletedAt = new Date();
    pkg.isActive = false;
    pkg.updatedBy = req.user?._id;

    await pkg.save();

    res.status(200).json({
      success: true,
      message: "Package deleted (soft delete)",
    });
  } catch (error) {
    next(error);
  }
};
