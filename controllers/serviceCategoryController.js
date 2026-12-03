import mongoose from "mongoose";
import ServiceCategory from "../models/ServiceCategory.js";
import ServicePackage from "../models/ServicePackage.js";
import ServiceSubCategory from "../models/ServiceSubCategory.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function categoryInUseResponse(res) {
  return res.status(409).json({
    success: false,
    message: "Cannot change or delete a service category that is used by a service package or subcategory",
  });
}

async function categoryInUse(name) {
  return Boolean(
    await ServicePackage.exists({ serviceCategory: name }) ||
    await ServiceSubCategory.exists({ serviceCategory: name }),
  );
}

export async function listServiceCategories(_req, res) {
  const serviceCategories = await ServiceCategory.find().sort({ name: 1 });
  res.json({ success: true, count: serviceCategories.length, serviceCategories });
}

export async function createServiceCategory(req, res) {
  const { name } = req.body || {};
  if (typeof name !== "string" || !name.trim()) {
    throw badRequest("name is required");
  }
  const normalizedName = name.trim();
  if (await ServiceCategory.exists({ name: normalizedName })) {
    return res.status(409).json({ success: false, message: "Service category already exists" });
  }
  const serviceCategory = await ServiceCategory.create({ name: normalizedName });
  res.status(201).json({ success: true, serviceCategory });
}

export async function updateServiceCategory(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid service category ID" });
  }
  const serviceCategory = await ServiceCategory.findById(req.params.id);
  if (!serviceCategory) {
    return res.status(404).json({ success: false, message: "Service category not found" });
  }

  const { name } = req.body || {};
  if (typeof name !== "string" || !name.trim()) {
    throw badRequest("name must be a non-empty string");
  }
  const normalizedName = name.trim();
  if (normalizedName === serviceCategory.name) {
    return res.json({ success: true, serviceCategory });
  }
  if (await categoryInUse(serviceCategory.name)) return categoryInUseResponse(res);
  if (await ServiceCategory.exists({ _id: { $ne: serviceCategory._id }, name: normalizedName })) {
    return res.status(409).json({ success: false, message: "Service category already exists" });
  }

  serviceCategory.name = normalizedName;
  await serviceCategory.save();
  res.json({ success: true, serviceCategory });
}

export async function deleteServiceCategory(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid service category ID" });
  }
  const serviceCategory = await ServiceCategory.findById(req.params.id);
  if (!serviceCategory) {
    return res.status(404).json({ success: false, message: "Service category not found" });
  }
  if (await categoryInUse(serviceCategory.name)) return categoryInUseResponse(res);

  await serviceCategory.deleteOne();
  res.json({ success: true, message: "Service category deleted" });
}
