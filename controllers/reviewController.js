import mongoose from "mongoose";
import Review from "../models/Review.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function parseReviewFields(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw badRequest("Request body must be an object");
  }

  const review = {};
  if (body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      throw badRequest("name must be a non-empty string");
    }
    review.name = body.name.trim();
  }
  if (body.comment !== undefined) {
    if (typeof body.comment !== "string" || !body.comment.trim()) {
      throw badRequest("comment must be a non-empty string");
    }
    review.comment = body.comment.trim();
  }
  if (body.rating !== undefined) {
    if (typeof body.rating !== "number" && typeof body.rating !== "string") {
      throw badRequest("rating must be a number between 1 and 5");
    }
    const rating = Number(body.rating);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      throw badRequest("rating must be a number between 1 and 5");
    }
    review.rating = rating;
  }

  if (partial) {
    if (!Object.keys(review).length) throw badRequest("Provide at least one review field to update");
  } else if (review.name === undefined || review.comment === undefined || review.rating === undefined) {
    throw badRequest("name, comment, and rating are required");
  }

  return review;
}

export async function createReview(req, res) {
  const review = await Review.create(parseReviewFields(req.body));
  res.status(201).json({ success: true, review });
}

export async function updateReview(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid review ID" });
  }
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { $set: parseReviewFields(req.body, { partial: true }) },
    { new: true, runValidators: true },
  );
  if (!review) return res.status(404).json({ success: false, message: "Review not found" });
  res.json({ success: true, review });
}

export async function getAllReviews(_req, res) {
  const reviews = await Review.find().sort({ createdAt: -1 });
  res.json({ success: true, count: reviews.length, reviews });
}

export async function getReviewById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid review ID" });
  }
  const review = await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ success: false, message: "Review not found" });
  res.json({ success: true, review });
}

export async function deleteReview(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid review ID" });
  }
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) return res.status(404).json({ success: false, message: "Review not found" });
  res.json({ success: true, message: "Review deleted" });
}