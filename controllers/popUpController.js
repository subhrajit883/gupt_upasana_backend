
import mongoose from "mongoose";
import Popup, { popupPageOptions } from "../models/PopUp.js";
import deleteFromCloudinary from "../utils/deleteFromCloudinary.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

const validPages = popupPageOptions;

function normalizePages(pageName) {
  const pages = Array.isArray(pageName) ? pageName : [pageName];
  if (!pages.length || pages.some((page) => typeof page !== "string" || !page.trim())) {
    throw badRequest("At least one valid page name is required.");
  }
  const normalized = [...new Set(pages.map((page) => page.trim().toLowerCase()))];
  if (normalized.some((page) => !validPages.includes(page))) {
    throw badRequest("Invalid page name.");
  }
  return normalized;
}

function parsePhoto(body, file) {
  if (file) return { url: file.path, publicId: file.filename };
  if (body?.photo && typeof body.photo === "object") return body.photo;
  if (typeof body?.photo === "string" && body.photo.trim()) {
    return { url: body.photo.trim(), publicId: "" };
  }
  return null;
}

function getUploadedPhoto(req) {
  return req.files?.popupPhoto?.[0] ||
    req.files?.photo?.[0] ||
    req.files?.image?.[0];
}

// Get all popups
export const getPopups = async (req, res, next) => {
  try {
    const popup = await Popup.findOne({sort: { createdAt: 1 }});

    res.status(200).json({
      success: true,
      data: popup?.popups || [],
    });
  } catch (error) {
    next(error);
  }
};

// Get active popups applicable to a particular page
export const getPopupsByPage = async (req, res, next) => {
  try {
    const { pageName } = req.params;

    if (!validPages.includes(pageName)) {
      throw badRequest("Invalid page name.");
    }

    const popup = await Popup.findOne();

    const filteredPopups = popup
      ? popup.popups.filter(
          (item) =>
            item.isActive &&
            ((Array.isArray(item.pageName) && (item.pageName.includes("all") || item.pageName.includes(pageName))) ||
              (typeof item.pageName === "string" && (item.pageName === "all" || item.pageName === pageName)))
        )
      : [];

    res.status(200).json({
      success: true,
      data: filteredPopups,
    });
  } catch (error) {
    next(error);
  }
};

// Create a new popup
export const createPopup = async (req, res, next) => {
  try {
    const { pageName, url, isActive } = req.body;
    const photo = parsePhoto(req.body, getUploadedPhoto(req));

    if (!photo?.url) {
      throw badRequest("Photo is required.");
    }

    const pages = normalizePages(pageName);
    const active = isActive === undefined
      ? true
      : isActive === true || isActive === "true" || isActive === "1";

    let popup = await Popup.findOne();

    if (!popup) {
      popup = await Popup.create({
        popups: [{ photo, pageName: pages, url, isActive: active }],
      });
    } else {
      popup.popups.push({ photo, pageName: pages, url, isActive: active });
      await popup.save();
    }

    res.status(201).json({
      success: true,
      message: "Popup created successfully.",
      data: popup,
    });
  } catch (error) {
    next(error);
  }
};

// Update a specific popup
export const updatePopup = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { pageName, url, isActive } = req.body;
    const photo = parsePhoto(req.body, getUploadedPhoto(req));

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw badRequest("Invalid popup ID.");
    }

    if (pageName !== undefined) normalizePages(pageName);

    const popup = await Popup.findOne();

    if (!popup) {
      return res.status(404).json({
        success: false,
        message: "Popup configuration not found.",
      });
    }

    const popupItem = popup.popups.id(id);

    if (!popupItem) {
      return res.status(404).json({
        success: false,
        message: "Popup not found.",
      });
    }

    if (photo) {
      if (popupItem.photo?.publicId) {
        await deleteFromCloudinary(popupItem.photo.publicId);
      }
      popupItem.photo = photo;
    }
    if (pageName !== undefined) popupItem.pageName = normalizePages(pageName);
    if (url !== undefined) popupItem.url = url;
    if (isActive !== undefined) {
      if (typeof isActive === "boolean") {
        popupItem.isActive = isActive;
      } else if (isActive === "true" || isActive === "1") {
        popupItem.isActive = true;
      } else if (isActive === "false" || isActive === "0") {
        popupItem.isActive = false;
      } else {
        throw badRequest("isActive must be a boolean.");
      }
    }

    await popup.save();

    res.status(200).json({
      success: true,
      message: "Popup updated successfully.",
      data: popup,
    });
  } catch (error) {
    next(error);
  }
};

// Delete a specific popup
export const deletePopup = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw badRequest("Invalid popup ID.");
    }

    const popup = await Popup.findOne();

    if (!popup) {
      return res.status(404).json({
        success: false,
        message: "Popup configuration not found.",
      });
    }

    const popupItem = popup.popups.id(id);

    if (!popupItem) {
      return res.status(404).json({
        success: false,
        message: "Popup not found.",
      });
    }

    if (popupItem.photo?.publicId) {
      await deleteFromCloudinary(popupItem.photo.publicId);
    }
    popup.popups.pull(popupItem._id);
    await popup.save();

    res.status(200).json({
      success: true,
      message: "Popup deleted successfully.",
      data: popup,
    });
  } catch (error) {
    next(error);
  }
};

// Toggle individual popup active status
export const togglePopupStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw badRequest("Invalid popup ID.");
    }

    const popup = await Popup.findOne();

    if (!popup) {
      return res.status(404).json({
        success: false,
        message: "Popup configuration not found.",
      });
    }

    const popupItem = popup.popups.id(id);

    if (!popupItem) {
      return res.status(404).json({
        success: false,
        message: "Popup not found.",
      });
    }

    popupItem.isActive = !popupItem.isActive;

    await popup.save();

    res.status(200).json({
      success: true,
      message: `Popup ${popupItem.isActive ? "activated" : "deactivated"} successfully.`,
      data: popupItem,
    });
  } catch (error) {
    next(error);
  }
};
