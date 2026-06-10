const HappyStory = require("../models/HappyStory");
const { deleteImage } = require("../config/cloudinary");

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/stories
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.getAllStories = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [stories, total] = await Promise.all([
      HappyStory.find({ isPublished: true })
        .sort("-createdAt")
        .skip(skip)
        .limit(Number(limit)),
      HappyStory.countDocuments({ isPublished: true }),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      stories,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/stories/:id
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.getStoryById = async (req, res, next) => {
  try {
    const story = await HappyStory.findOne({ _id: req.params.id, isPublished: true });
    if (!story) {
      return res.status(404).json({ success: false, message: "Story not found." });
    }
    res.status(200).json({ success: true, story });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/admin/stories
// @access  Admin
// ─────────────────────────────────────────────────────────────────────────────
exports.createStory = async (req, res, next) => {
  try {
    const { title, description, coupleName, marriageDate, location, isPublished } = req.body;

    const images = (req.files || []).map((file) => ({
      url: file.path,
      publicId: file.filename,
    }));

    const story = await HappyStory.create({
      title,
      description,
      coupleName,
      marriageDate,
      location,
      isPublished: isPublished !== undefined ? isPublished : true,
      images,
    });

    res.status(201).json({ success: true, message: "Story created.", story });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PUT /api/admin/stories/:id
// @access  Admin
// ─────────────────────────────────────────────────────────────────────────────
exports.updateStory = async (req, res, next) => {
  try {
    const story = await HappyStory.findById(req.params.id);
    if (!story) {
      return res.status(404).json({ success: false, message: "Story not found." });
    }

    const { title, description, coupleName, marriageDate, location, isPublished } = req.body;

    if (title) story.title = title;
    if (description) story.description = description;
    if (coupleName) story.coupleName = coupleName;
    if (marriageDate) story.marriageDate = marriageDate;
    if (location) story.location = location;
    if (isPublished !== undefined) story.isPublished = isPublished;

    // Append new images if any
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map((f) => ({ url: f.path, publicId: f.filename }));
      story.images.push(...newImages);
    }

    await story.save();

    res.status(200).json({ success: true, message: "Story updated.", story });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   DELETE /api/admin/stories/:id
// @access  Admin
// ─────────────────────────────────────────────────────────────────────────────
exports.deleteStory = async (req, res, next) => {
  try {
    const story = await HappyStory.findById(req.params.id);
    if (!story) {
      return res.status(404).json({ success: false, message: "Story not found." });
    }

    // Remove all images from Cloudinary
    for (const img of story.images) {
      await deleteImage(img.publicId);
    }

    await HappyStory.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: "Story deleted successfully." });
  } catch (error) {
    next(error);
  }
};
