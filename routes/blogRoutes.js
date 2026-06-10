const express = require("express");
const router = express.Router();

const {
  getAllBlogs,
  getBlogBySlug,
  getBlogById,
  getAllBlogsAdmin,
  createBlog,
  updateBlog,
  deleteBlog,
} = require("../controllers/blogController");

const { protect, adminOnly } = require("../middleware/auth");
const { uploadBlogImage } = require("../middleware/upload");

router.get("/admin/all", protect, adminOnly, getAllBlogsAdmin);

router.post(
  "/admin",
  protect,
  adminOnly,
  uploadBlogImage,
  createBlog
);

router.put(
  "/admin/:id",
  protect,
  adminOnly,
  uploadBlogImage,
  updateBlog
);

router.delete("/admin/:id", protect, adminOnly, deleteBlog);

router.get("/", getAllBlogs);
router.get("/slug/:slug", getBlogBySlug);
router.get("/:id", getBlogById);

module.exports = router;
