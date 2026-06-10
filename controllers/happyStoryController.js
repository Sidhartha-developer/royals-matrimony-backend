const HappyStory = require("../models/HappyStory");
const { deleteImage } = require("../config/cloudinary");

// ─────────────────────────────────────────────
// 👤 USER: SUBMIT STORY
// ─────────────────────────────────────────────
const createStory = async (req, res, next) => {
  try {
    const {
      title,
      description,
      coupleName,
      marriageDate,
      location,
    } = req.body;

    // 🔥 get uploaded images from Cloudinary
    const images =
      req.files?.map((file) => ({
        url: file.path,
        publicId: file.filename,
      })) || [];

    const story = await HappyStory.create({
      title,
      description,
      coupleName,
      marriageDate,
      location,
      images,
      createdBy: req.user._id,
      status: "pending",
    });

    res.status(201).json({
      success: true,
      message: "Story submitted for approval ❤️",
      story,
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// 🌐 PUBLIC: GET APPROVED
// ─────────────────────────────────────────────
const getApprovedStories = async (req, res, next) => {
  try {
    const stories = await HappyStory.find({ status: "approved" })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ success: true, stories });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// 👑 ADMIN: GET ALL
// ─────────────────────────────────────────────
const getAllStories = async (req, res, next) => {
  try {
    const stories = await HappyStory.find()
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, stories });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// 👑 ADMIN: APPROVE / REJECT
// ─────────────────────────────────────────────
const updateStoryStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const story = await HappyStory.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    res.json({
      success: true,
      message: `Story ${status}`,
      story,
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// 👑 ADMIN: CREATE STORY
// ─────────────────────────────────────────────
const createByAdmin = async (req, res, next) => {
  try {
    const {
      title,
      description,
      coupleName,
      marriageDate,
      location,
    } = req.body;

    const images =
      req.files?.map((file) => ({
        url: file.path,
        publicId: file.filename,
      })) || [];

    const story = await HappyStory.create({
      title,
      description,
      coupleName,
      marriageDate,
      location,
      images,
      status: "approved",
      isAdminAdded: true,
    });

    res.status(201).json({
      success: true,
      message: "Story published",
      story,
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// 👑 ADMIN: UPDATE STORY (WITH IMAGE REPLACE)
// ─────────────────────────────────────────────
const updateStory = async (req, res, next) => {
  try {
    const story = await HappyStory.findById(req.params.id);

    if (!story) {
      return res.status(404).json({
        success: false,
        message: "Story not found",
      });
    }

    const {
      title,
      description,
      coupleName,
      marriageDate,
      location,
    } = req.body;

    if (title) story.title = title;
    if (description) story.description = description;
    if (coupleName) story.coupleName = coupleName;
    if (marriageDate) story.marriageDate = marriageDate;
    if (location) story.location = location;

    // 🔥 replace images
    if (req.files && req.files.length > 0) {
      // delete old
      for (const img of story.images) {
        if (img.publicId) {
          await deleteImage(img.publicId);
        }
      }

      story.images = req.files.map((file) => ({
        url: file.path,
        publicId: file.filename,
      }));
    }

    await story.save();

    res.json({
      success: true,
      message: "Story updated",
      story,
    });
  } catch (err) {
    next(err);
  }
};

// 👑 ADMIN: DELETE STORY
const deleteStory = async (req, res, next) => {
  try {
    const story = await HappyStory.findById(req.params.id);

    if (!story) {
      return res.status(404).json({
        success: false,
        message: "Story not found",
      });
    }

    // 🔥 delete images from cloudinary
    for (const img of story.images) {
      if (img.publicId) {
        await deleteImage(img.publicId);
      }
    }

    await story.deleteOne();

    res.json({
      success: true,
      message: "Story deleted",
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
module.exports = {
  createStory,
  getApprovedStories,
  getAllStories,
  updateStoryStatus,
  createByAdmin,
  updateStory,
  deleteStory,
};

