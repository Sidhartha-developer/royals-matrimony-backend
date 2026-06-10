const Review = require("../models/Review");
const { deleteImage } = require("../config/cloudinary");

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/reviews
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.getAllReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 12 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [reviews, total] = await Promise.all([
      Review.find({ status: "approved" })
        .sort("-createdAt")
        .skip(skip)
        .limit(Number(limit)),
      Review.countDocuments({ status: "approved" }),
    ]);

    const avgRating = await Review.aggregate([
      { $match: { status: "approved" } },
      { $group: { _id: null, avg: { $avg: "$rating" } } },
    ]);

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      averageRating: avgRating[0]?.avg?.toFixed(1) || "5.0",
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/admin/reviews
// @access  Admin
// ─────────────────────────────────────────────────────────────────────────────
exports.createReview = async (req, res, next) => {
  try {
    const { name, reviewText, rating, designation, isPublished } = req.body;

    const image = req.file
      ? { url: req.file.path, publicId: req.file.filename }
      : { url: null, publicId: null };

    const review = await Review.create({
      name,
      reviewText,
      rating,
      designation,
      image,
      status: "approved", 
      isPublished: isPublished !== undefined ? isPublished : true,
    });

    res.status(201).json({ success: true, message: "Review added.", review });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PUT /api/admin/reviews/:id
// @access  Admin
// ─────────────────────────────────────────────────────────────────────────────
exports.updateReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }

    const { name, reviewText, rating, designation, isPublished } = req.body;

    if (name) review.name = name;
    if (reviewText) review.reviewText = reviewText;
    if (rating) review.rating = rating;
    if (designation) review.designation = designation;
    if (isPublished !== undefined) review.isPublished = isPublished;

    if (req.file) {
      if (review.image?.publicId) {
        await deleteImage(review.image.publicId);
      }
      review.image = { url: req.file.path, publicId: req.file.filename };
    }

    await review.save();

    res.status(200).json({ success: true, message: "Review updated.", review });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   DELETE /api/admin/reviews/:id
// @access  Admin
// ─────────────────────────────────────────────────────────────────────────────
exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }

    if (review.image?.publicId) {
      await deleteImage(review.image.publicId);
    }

    await Review.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: "Review deleted successfully." });
  } catch (error) {
    next(error);
  }
};

exports.submitReview = async (req, res, next) => {
  try {
    const { name, reviewText, rating } = req.body;

    console.log("BODY:", req.body);
    console.log("FILE:", req.file);

    const review = await Review.create({
      name: name || req.user?.name,
      reviewText,
      rating,
      createdBy: req.user?._id,

      image: req.file
        ? {
            url: req.file.path,
            publicId: req.file.filename,
          }
        : { url: null, publicId: null },

      status: "pending",
    });

    res.status(201).json({
      success: true,
      message: "Review submitted",
      review,
    });

  } catch (err) {
    next(err);
  }
};

exports.getAllReviewsAdmin = async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate("createdBy", "name email")
      .sort("-createdAt");

    res.json({
      success: true,
      reviews,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateReviewStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    res.json({
      success: true,
      message: `Review ${status}`,
      review,
    });
  } catch (err) {
    next(err);
  }
};

