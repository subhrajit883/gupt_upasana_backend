import mongoose from "mongoose";
import Blog from "../models/Blog.js";
import BlogCategory from "../models/BlogCategories.js";
import deleteFromCloudinary from "../utils/deleteFromCloudinary.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function parseBoolean(value, fieldName) {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  throw badRequest(`${fieldName} must be a boolean.`);
}

function parsePhoto(body, file) {
  if (file) return { url: file.path, publicId: file.filename };
  if (body?.photo && typeof body.photo === "object") return body.photo;
  if (typeof body?.photo === "string" && body.photo.trim()) {
    return { url: body.photo.trim(), publicId: "" };
  }
  return null;
}

async function validateCategory(categoryId) {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw badRequest("A valid category is required.");
  }
  const category = await BlogCategory.findById(categoryId);
  if (!category) throw badRequest("Blog category not found.");
  if (!category.isActive) throw badRequest("Blog category is inactive.");
  return category;
}

export const getBlogs = async (_req, res, next) => {
  try {
    const blogs = await Blog.find({ isActive: true })
      .populate("category", "name isActive")
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: blogs.length, data: blogs });
  } catch (error) {
    next(error);
  }
};

export const getAllBlogs = async (_req, res, next) => {
  try {
    const blogs = await Blog.find()
      .populate("category", "name isActive")
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: blogs.length, data: blogs });
  } catch (error) {
    next(error);
  }
};

export const getBlogById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw badRequest("Invalid blog ID.");
    }
    const blog = await Blog.findOne({ _id: req.params.id, isActive: true })
      .populate("category", "name isActive");
    if (!blog) {
      return res.status(404).json({ success: false, message: "Blog not found." });
    }
    res.status(200).json({ success: true, data: blog });
  } catch (error) {
    next(error);
  }
};

export const createBlog = async (req, res, next) => {
  try {
    const { title, category, content, isActive } = req.body;
    const photo = parsePhoto(req.body, req.file);
    if (!photo?.url) throw badRequest("Photo is required.");
    if (typeof title !== "string" || !title.trim()) throw badRequest("Title is required.");
    if (typeof content !== "string" || !content.trim()) throw badRequest("Content is required.");
    await validateCategory(category);

    const blog = await Blog.create({
      photo,
      title: title.trim(),
      category,
      content: content.trim(),
      isActive: isActive === undefined ? true : parseBoolean(isActive, "isActive"),
    });
    await blog.populate("category", "name isActive");
    res.status(201).json({ success: true, message: "Blog created successfully.", data: blog });
  } catch (error) {
    next(error);
  }
};

export const updateBlog = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw badRequest("Invalid blog ID.");
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ success: false, message: "Blog not found." });

    const { title, category, content, isActive } = req.body;
    const photo = parsePhoto(req.body, req.file);
    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) throw badRequest("Title must be a non-empty string.");
      blog.title = title.trim();
    }
    if (content !== undefined) {
      if (typeof content !== "string" || !content.trim()) throw badRequest("Content must be a non-empty string.");
      blog.content = content.trim();
    }
    if (category !== undefined) {
      await validateCategory(category);
      blog.category = category;
    }
    if (isActive !== undefined) blog.isActive = parseBoolean(isActive, "isActive");
    if (photo) {
      if (blog.photo?.publicId) await deleteFromCloudinary(blog.photo.publicId);
      blog.photo = photo;
    }

    await blog.save();
    await blog.populate("category", "name isActive");
    res.status(200).json({ success: true, message: "Blog updated successfully.", data: blog });
  } catch (error) {
    next(error);
  }
};

export const toggleBlogStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw badRequest("Invalid blog ID.");
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ success: false, message: "Blog not found." });
    blog.isActive = !blog.isActive;
    await blog.save();
    res.status(200).json({
      success: true,
      message: `Blog ${blog.isActive ? "activated" : "deactivated"} successfully.`,
      data: blog,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteBlog = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw badRequest("Invalid blog ID.");
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ success: false, message: "Blog not found." });
    if (blog.photo?.publicId) await deleteFromCloudinary(blog.photo.publicId);
    await blog.deleteOne();
    res.status(200).json({ success: true, message: "Blog deleted successfully." });
  } catch (error) {
    next(error);
  }
};
