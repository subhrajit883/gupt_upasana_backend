import mongoose from "mongoose";
import Diety from "../models/Diety.js";
import deleteFromCloudinary from "../utils/deleteFromCloudinary.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateText(value, fieldName) {
  if (typeof value !== "string" || !value.trim()) {
    throw badRequest(`${fieldName} is required.`);
  }
  return value.trim();
}

function parseDietyImg(value, file, required = false) {
  if (file) {
    return { url: file.path, publicId: file.filename };
  }

  if (typeof value === "string" && value.trim()) {
    return { url: value.trim(), publicId: "" };
  }

  if (value && typeof value === "object" && !Array.isArray(value)) {
    if (typeof value.url !== "string" || !value.url.trim()) {
      throw badRequest("dietyImg must include a non-empty url.");
    }
    return {
      url: value.url.trim(),
      publicId: typeof value.publicId === "string" ? value.publicId.trim() : "",
    };
  }

  if (required) {
    throw badRequest("dietyImg is required.");
  }
  return null;
}

export const getDieties = async (_req, res, next) => {
  try {
    const dieties = await Diety.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: dieties.length, data: dieties });
  } catch (error) {
    next(error);
  }
};

export const getDietyById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw badRequest("Invalid diety ID.");
    }

    const diety = await Diety.findById(req.params.id);
    if (!diety) {
      return res.status(404).json({ success: false, message: "Diety not found." });
    }

    res.status(200).json({ success: true, data: diety });
  } catch (error) {
    next(error);
  }
};

export const createDiety = async (req, res, next) => {
  try {
    const { dietyDescription, dietyName } = req.body || {};
    const diety = await Diety.create({
      dietyImg: parseDietyImg(req.body?.dietyImg, req.file, true),
      dietyDescription: validateText(dietyDescription, "dietyDescription"),
      dietyName: validateText(dietyName, "dietyName"),
    });

    res.status(201).json({
      success: true,
      message: "Diety created successfully.",
      data: diety,
    });
  } catch (error) {
    next(error);
  }
};

export const updateDiety = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw badRequest("Invalid diety ID.");
    }

    const diety = await Diety.findById(req.params.id);
    if (!diety) {
      return res.status(404).json({ success: false, message: "Diety not found." });
    }

    const { dietyDescription, dietyName } = req.body || {};
    if (dietyDescription !== undefined) {
      diety.dietyDescription = validateText(dietyDescription, "dietyDescription");
    }
    if (dietyName !== undefined) {
      diety.dietyName = validateText(dietyName, "dietyName");
    }

    const updatedImage = parseDietyImg(req.body?.dietyImg, req.file);
    const previousPublicId = diety.dietyImg.publicId;
    if (updatedImage) {
      diety.dietyImg = updatedImage;
    }

    await diety.save();
    if (updatedImage && previousPublicId && previousPublicId !== updatedImage.publicId) {
      await deleteFromCloudinary(previousPublicId);
    }

    res.status(200).json({
      success: true,
      message: "Diety updated successfully.",
      data: diety,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteDiety = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw badRequest("Invalid diety ID.");
    }

    const diety = await Diety.findById(req.params.id);
    if (!diety) {
      return res.status(404).json({ success: false, message: "Diety not found." });
    }

    await diety.deleteOne();
    if (diety.dietyImg.publicId) {
      await deleteFromCloudinary(diety.dietyImg.publicId);
    }

    res.status(200).json({ success: true, message: "Diety deleted successfully." });
  } catch (error) {
    next(error);
  }
};
