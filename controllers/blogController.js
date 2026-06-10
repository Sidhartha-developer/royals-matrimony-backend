const Blog = require("../models/Blog");
const { deleteImage } = require("../config/cloudinary");

// ─────────────────────────────────────────────
// 🌐 PUBLIC: GET BLOGS (LIST)
// ─────────────────────────────────────────────
exports.getAllBlogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, tag, search } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const now = new Date();

    const filter = {
      $and: [
        {
          $or: [
            { status: "published" },
            { status: "scheduled", publishAt: { $lte: now } },
          ],
        },
      ],
    };

    // 🔍 TAG FILTER
    if (tag) {
      filter.tags = tag;
    }

    // 🔍 SEARCH FILTER
    if (search) {
      filter.$and.push({
        $or: [
          { title: { $regex: search, $options: "i" } },
          { excerpt: { $regex: search, $options: "i" } },
        ],
      });
    }

    const [blogs, total] = await Promise.all([
      Blog.find(filter)
        .select("-content") // hide full content in list
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),

      Blog.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      blogs,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// 🌐 PUBLIC: GET SINGLE BLOG (BY SLUG)
// ─────────────────────────────────────────────
exports.getBlogBySlug = async (req, res, next) => {
  try {
    const now = new Date();

    const blog = await Blog.findOneAndUpdate(
      {
        slug: req.params.slug,
        $or: [
          { status: "published" },
          { status: "scheduled", publishAt: { $lte: now } },
        ],
      },
      { $inc: { views: 1 } },
      { new: true }
    );

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found.",
      });
    }

    res.status(200).json({ success: true, blog });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// 🌐 PUBLIC: GET BLOG BY ID
// ─────────────────────────────────────────────
exports.getBlogById = async (req, res, next) => {
  try {
    const now = new Date();

    const blog = await Blog.findOneAndUpdate(
      {
        _id: req.params.id,
        $or: [
          { status: "published" },
          { status: "scheduled", publishAt: { $lte: now } },
        ],
      },
      { $inc: { views: 1 } },
      { new: true }
    );

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found.",
      });
    }

    res.status(200).json({ success: true, blog });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// 👑 ADMIN: GET ALL BLOGS (NO FILTER)
// ─────────────────────────────────────────────
exports.getAllBlogsAdmin = async (req, res, next) => {
  try {
    const blogs = await Blog.find()
      .sort({ createdAt: -1 })
      // .populate("createdBy", "name");

    res.status(200).json({
      success: true,
      blogs,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// 👑 ADMIN: CREATE BLOG
// ─────────────────────────────────────────────
exports.createBlog = async (req, res, next) => {
  try {
    const { title, content, excerpt, tags, author, status, publishAt } =
      req.body;

    const image = req.file
      ? { url: req.file.path, publicId: req.file.filename }
      : { url: null, publicId: null };

    const blog = await Blog.create({
      title,
      content,
      excerpt,
      tags: tags
        ? Array.isArray(tags)
          ? tags
          : tags.split(",").map((t) => t.trim())
        : [],
      author,
      image,
      status: status || "draft",
      publishAt: publishAt || null,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Blog created successfully",
      blog,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// 👑 ADMIN: UPDATE BLOG
// ─────────────────────────────────────────────
exports.updateBlog = async (req, res, next) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found.",
      });
    }

    const { title, content, excerpt, tags, author, status, publishAt } =
      req.body;

    if (title) blog.title = title;
    if (content) blog.content = content;
    if (excerpt) blog.excerpt = excerpt;
    if (author) blog.author = author;
    if (status) blog.status = status;
    if (publishAt) blog.publishAt = publishAt;

    if (tags) {
      blog.tags = Array.isArray(tags)
        ? tags
        : tags.split(",").map((t) => t.trim());
    }

    // 🔥 IMAGE UPDATE
    if (req.file) {
      if (blog.image?.publicId) {
        await deleteImage(blog.image.publicId);
      }

      blog.image = {
        url: req.file.path,
        publicId: req.file.filename,
      };
    }

    await blog.save();

    res.status(200).json({
      success: true,
      message: "Blog updated successfully",
      blog,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// 👑 ADMIN: DELETE BLOG
// ─────────────────────────────────────────────
exports.deleteBlog = async (req, res, next) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found.",
      });
    }

    if (blog.image?.publicId) {
      await deleteImage(blog.image.publicId);
    }

    await Blog.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Blog deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};