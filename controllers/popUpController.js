
import mongoose from "mongoose";
import Popup from "../models/PopUp.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

const validPages = [
  "home",
  "about",
  "puja",
  "bookvisit",
  "seva",
  "donate",
  "all",
];

// Get all popups
export const getPopups = async (req, res, next) => {
  try {
    const popup = await Popup.findOne();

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
            (item.pageName === "all" ||
              item.pageName === pageName)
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
    const { photo, pageName, url, isActive } = req.body;

    if (!photo?.url || !pageName) {
      throw badRequest("Photo and page name are required.");
    }

    if (!validPages.includes(pageName)) {
      throw badRequest("Invalid page name.");
    }

    let popup = await Popup.findOne();

    if (!popup) {
      popup = await Popup.create({
        popups: [{ photo, pageName, url, isActive }],
      });
    } else {
      popup.popups.push({ photo, pageName, url, isActive });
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
    const { photo, pageName, url, isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw badRequest("Invalid popup ID.");
    }

    if (pageName !== undefined && !validPages.includes(pageName)) {
      throw badRequest("Invalid page name.");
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

    if (photo !== undefined) popupItem.photo = photo;
    if (pageName !== undefined) popupItem.pageName = pageName;
    if (url !== undefined) popupItem.url = url;
    if (isActive !== undefined) popupItem.isActive = isActive;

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

    popupItem.deleteOne();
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
