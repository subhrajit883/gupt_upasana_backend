import mongoose from "mongoose";
import ServicePackage from "../models/ServicePackage.js";
import ServiceCategory from "../models/ServiceCategory.js";
import ServiceSubCategory from "../models/ServiceSubCategory.js";
import deleteFromCloudinary from "../utils/deleteFromCloudinary.js";
import {
  isServicePackageActive,
  servicePackageAvailabilityFilter,
} from "../utils/servicePackageAvailability.js";

const packageStatuses = ["draft", "published", "archived"];
const packageCategories = ["static", "dynamic"];
const packageFields = new Set([
  "serviceName",
  "category",
  "serviceCategory",
  "serviceDescription",
  "serviceImg",
  "status",
  "order",
  "serviceAmounts",
  "serviceBenefits",
  "serviceRules",
  "startDate",
  "endDate",
  "active",
]);
const jsonArrayFields = new Set(["serviceAmounts", "serviceBenefits", "serviceRules"]);
const dateFields = new Set(["startDate", "endDate"]);

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function pickServicePackageFields(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw badRequest("Request body must be an object");
  }
  const packageData = {};

  for (const [field, value] of Object.entries(data)) {
    if (!packageFields.has(field)) continue;

    if (jsonArrayFields.has(field) && typeof value === "string") {
      try {
        packageData[field] = JSON.parse(value);
      } catch {
        throw badRequest(`${field} must be valid JSON`);
      }
      continue;
    }

    if (field === "active") {
      if (![true, false, "true", "false", "1", "0", 1, 0].includes(value)) {
        throw badRequest("active must be a boolean");
      }
      packageData[field] = value === true || value === "true" || value === "1" || value === 1;
      continue;
    }

    if (field === "category") {
      if (!packageCategories.includes(value)) {
        throw badRequest(`category must be one of: ${packageCategories.join(", ")}`);
      }
      packageData[field] = value;
      continue;
    }

    if (dateFields.has(field)) {
      if (value === "" || value == null) {
        packageData[field] = undefined;
        continue;
      }
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        throw badRequest(`${field} must be a valid date`);
      }
      packageData[field] = date;
      continue;
    }

    if (field === "serviceCategory") {
      if (typeof value !== "string" || !value.trim()) {
        throw badRequest("serviceCategory must be a non-empty category name");
      }
      packageData[field] = value.trim();
      continue;
    }

    if (field === "status" && !packageStatuses.includes(value)) {
      throw badRequest(`status must be one of: ${packageStatuses.join(", ")}`);
    }

    if (field === "order") {
      const orderValue = typeof value === "string" ? value.trim() : value;
      const order = Number(orderValue);
      if ((typeof value !== "number" && typeof value !== "string") ||
          orderValue === "" ||
          !Number.isInteger(order) ||
          order < 0) {
        throw badRequest("order must be a non-negative integer");
      }
      packageData.order = order;
      continue;
    }

    if (field === "serviceImg") {
      let images = value;
      try {
        if (typeof value === "string") images = JSON.parse(value);
      } catch {
        images = [{ url: value }];
      }
      if (images && !Array.isArray(images)) images = [images];
      if (!Array.isArray(images)) {
        throw badRequest("serviceImg must be an array of images");
      }
      if (images.length > 5) {
        throw badRequest("A maximum of 5 service images are allowed");
      }
      packageData[field] = images.map(image => {
        if (typeof image === "string") return { url: image };
        if (!image || typeof image !== "object" || Array.isArray(image)) {
          throw badRequest("Each service image must be an object");
        }
        return image;
      });
      continue;
    }

    packageData[field] = value;
  }

  if (packageData.serviceAmounts !== undefined) {
    if (!Array.isArray(packageData.serviceAmounts)) {
      throw badRequest("serviceAmounts must be an array");
    }
    packageData.serviceAmounts = packageData.serviceAmounts.map(option => {
      if (!option || typeof option !== "object" || Array.isArray(option)) {
        throw badRequest("Each service amount must be an object");
      }
      const { amount, label, frequency, serviceSubCategory } = option;
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount < 1) {
        throw badRequest("Each service amount must be a number greater than or equal to 1");
      }
      if (!mongoose.isValidObjectId(serviceSubCategory)) {
        throw badRequest("Each service amount must include a valid serviceSubCategory ID");
      }
      return {
        amount: numericAmount,
        ...(label !== undefined && { label }),
        ...(frequency !== undefined && { frequency }),
        serviceSubCategory,
      };
    });
  }

  for (const field of ["serviceBenefits", "serviceRules"]) {
    if (packageData[field] !== undefined && !Array.isArray(packageData[field])) {
      throw badRequest(`${field} must be an array`);
    }
  }

  return packageData;
}

async function validateServiceAmountSubCategories(serviceCategory, serviceAmounts) {
  if (!Array.isArray(serviceAmounts) || !serviceAmounts.length) {
    throw badRequest("Add at least one service amount");
  }
  const subCategoryIds = serviceAmounts.map(option => {
    if (!option?.serviceSubCategory) {
      throw badRequest("Each service amount must include a serviceSubCategory ID");
    }
    return option.serviceSubCategory.toString();
  });
  const uniqueIds = [...new Set(subCategoryIds)];
  const subCategories = await ServiceSubCategory.find({
    _id: { $in: uniqueIds },
    serviceCategory,
  }).select("_id");

  if (subCategories.length !== uniqueIds.length) {
    throw badRequest("Each service amount must use a subcategory from its service category");
  }
}

export async function listServicePackages(req, res) {
  const now = new Date();
  const filter = req.user?.role === "admin"
    ? {}
    : { ...servicePackageAvailabilityFilter(now), status: "published" };
  const packages = await ServicePackage.find(filter)
    .populate("serviceAmounts.serviceSubCategory", "name serviceCategory")
    .sort({ order: 1, createdAt: -1 });
  packages.forEach(item => { item.active = isServicePackageActive(item, now); });
  res.json({ success: true, packages });
}

export async function listAllServicePackages(_req, res) {
  const now = new Date();
  const packages = await ServicePackage.find()
    .populate("serviceAmounts.serviceSubCategory", "name serviceCategory")
    .sort({ order: 1, createdAt: -1 });
  packages.forEach(item => { item.active = isServicePackageActive(item, now); });
  res.json({ success: true, count: packages.length, packages });
}

export async function getServicePackage(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid service package ID" });
  }
  const item = await ServicePackage.findById(req.params.id)
    .populate("serviceAmounts.serviceSubCategory", "name serviceCategory");
  if (!item) return res.status(404).json({ success: false, message: "Service package not found" });
  item.active = isServicePackageActive(item);
  if (!req.admin && req.user?.role !== "admin" && (!item.active || item.status !== "published")) {
    return res.status(404).json({ success: false, message: "Service package not available" });
  }
  res.json({ success: true, servicePackage: item });
}

export async function createServicePackage(req, res) {
  const packageData = pickServicePackageFields(req.body);
  if ((packageData.category || "static") === "static") {
    delete packageData.startDate;
    delete packageData.endDate;
  }
  if (!await ServiceCategory.exists({ name: packageData.serviceCategory })) {
    throw badRequest("serviceCategory must be an existing service category name");
  }
  await validateServiceAmountSubCategories(packageData.serviceCategory, packageData.serviceAmounts);
  const uploadedFiles = req.files || [];
  const uploadedImages = uploadedFiles.map(file => ({ url: file.path, publicId: file.filename }));
  packageData.serviceImg = [...(packageData.serviceImg || []), ...uploadedImages];
  if (packageData.order === undefined) {
    const previousPackage = await ServicePackage.findOne()
      .sort({ order: -1 })
      .select("order")
      .lean();
    packageData.order = (previousPackage?.order ?? 0) + 1;
  }
  if (packageData.serviceImg.length > 5) {
    await Promise.all(uploadedFiles.map(file => deleteFromCloudinary(file.filename)));
    throw badRequest("A maximum of 5 service images are allowed");
  }
  const item = await ServicePackage.create(packageData);
  res.status(201).json({ success: true, servicePackage: item });
}

export async function updateServicePackage(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid service package ID" });
  }
  const item = await ServicePackage.findById(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: "Service package not found" });

  const packageData = pickServicePackageFields(req.body);
  if ((packageData.category || item.category) === "static") {
    delete packageData.startDate;
    delete packageData.endDate;
    item.startDate = undefined;
    item.endDate = undefined;
  }
  if (packageData.serviceCategory !== undefined &&
      !await ServiceCategory.exists({ name: packageData.serviceCategory })) {
    throw badRequest("serviceCategory must be an existing service category name");
  }
  if (packageData.serviceAmounts !== undefined || packageData.serviceCategory !== undefined) {
    await validateServiceAmountSubCategories(
      packageData.serviceCategory || item.serviceCategory,
      packageData.serviceAmounts || item.serviceAmounts,
    );
  }
  const previousImagePublicIds = item.serviceImg.map(image => image.publicId).filter(Boolean);
  const requestedImages = packageData.serviceImg;
  const currentImages = requestedImages || item.serviceImg;
  const uploadedFiles = req.files || [];
  const uploadedImages = uploadedFiles.map(file => ({ url: file.path, publicId: file.filename }));
  const updatedImages = [...currentImages, ...uploadedImages];
  if (updatedImages.length > 5) {
    await Promise.all(uploadedFiles.map(file => deleteFromCloudinary(file.filename)));
    throw badRequest("A maximum of 5 service images are allowed");
  }
  item.set(packageData);
  item.serviceImg = updatedImages;
  await item.save();
  item.active = isServicePackageActive(item);

  const retainedPublicIds = new Set(item.serviceImg.map(image => image.publicId).filter(Boolean));
  const removedPublicIds = previousImagePublicIds.filter(publicId => !retainedPublicIds.has(publicId));
  if (removedPublicIds.length) {
    await Promise.all(removedPublicIds.map(publicId => deleteFromCloudinary(publicId)));
  }
  res.json({ success: true, servicePackage: item });
}

export async function deleteServicePackage(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid service package ID" });
  }
  const item = await ServicePackage.findById(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: "Service package not found" });
  await item.deleteOne();
  await Promise.all(item.serviceImg.map(image => image.publicId).filter(Boolean).map(publicId =>
    deleteFromCloudinary(publicId)
  ));
  res.json({ success: true, message: "Service package deleted" });
}
