import { Router } from "express";
import { protectAdmin, adminOnly } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import {
  getBlogs,
  getAllBlogs,
  getBlogById,
  createBlog,
  updateBlog,
  deleteBlog,
  toggleBlogStatus,
} from "../controllers/blogController.js";

const router = Router();

router.get("/", getBlogs);
router.get("/all", protectAdmin, adminOnly, getAllBlogs);
router.get("/:id", getBlogById);
router.post("/", protectAdmin, adminOnly, upload.single("blogImg"), createBlog);
router.patch("/:id", protectAdmin, adminOnly, upload.single("blogImg"), updateBlog);
router.patch("/:id/toggle", protectAdmin, adminOnly, toggleBlogStatus);
router.delete("/:id", protectAdmin, adminOnly, deleteBlog);

export default router;