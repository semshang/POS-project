const Outlet = require("../models/outletModel");
const createHttpError = require("http-errors");

// Create Outlet
const createOutlet = async (req, res, next) => {
  try {
    const { name, type, location, operatingHours, taxProfile, printerConfig } = req.body;

    const existingOutlet = await Outlet.findOne({ name });
    if (existingOutlet) {
      return next(createHttpError(400, "Outlet with this name already exists."));
    }

    const outlet = new Outlet({
      name,
      type,
      location,
      operatingHours,
      taxProfile,
      printerConfig
    });

    await outlet.save();
    res.status(201).json({ success: true, message: "Outlet created successfully!", data: outlet });
  } catch (error) {
    next(error);
  }
};

// Get All Outlets
const getOutlets = async (req, res, next) => {
  try {
    const query = req.user.roleName === 'Admin' ? {} : { _id: req.user.outlet };
    const outlets = await Outlet.find(query);
    res.status(200).json({ success: true, data: outlets });
  } catch (error) {
    next(error);
  }
};

// Get Outlet by ID
const getOutletById = async (req, res, next) => {
  try {
    if (req.user.roleName !== 'Admin' && req.user.outlet?.toString() !== req.params.id) {
      return next(createHttpError(403, "Not authorized to access this outlet."));
    }
    const outlet = await Outlet.findById(req.params.id);
    if (!outlet) {
      return next(createHttpError(404, "Outlet not found."));
    }
    res.status(200).json({ success: true, data: outlet });
  } catch (error) {
    next(error);
  }
};

// Update Outlet
const updateOutlet = async (req, res, next) => {
  try {
    const { name, type, location, operatingHours, taxProfile, printerConfig } = req.body;
    
    const outlet = await Outlet.findById(req.params.id);
    if (!outlet) {
      return next(createHttpError(404, "Outlet not found."));
    }

    if (req.user.roleName !== 'Admin' && req.user.outlet?.toString() !== outlet._id.toString()) return next(createHttpError(403, "Not authorized to modify this outlet."));

    if (name) outlet.name = name;
    if (type) outlet.type = type;
    if (location !== undefined) outlet.location = location;
    if (operatingHours) outlet.operatingHours = { ...outlet.operatingHours, ...operatingHours };
    if (taxProfile) outlet.taxProfile = { ...outlet.taxProfile, ...taxProfile };
    if (printerConfig) outlet.printerConfig = { ...outlet.printerConfig, ...printerConfig };

    await outlet.save();
    res.status(200).json({ success: true, message: "Outlet updated successfully!", data: outlet });
  } catch (error) {
    next(error);
  }
};

// Delete Outlet
const deleteOutlet = async (req, res, next) => {
  try {
    const outlet = await Outlet.findById(req.params.id);
    if (!outlet) {
      return next(createHttpError(404, "Outlet not found."));
    }

    // Deleting an entire outlet is destructive and cross-tenant-capable, so it is
    // restricted to the platform super-admin. The route is already Admin-only;
    // this guard fails closed if the route is ever changed, ensuring a tenant
    // Owner can never delete another tenant's outlet (or orphan their own) by id.
    if (req.user.roleName !== 'Admin') {
      return next(createHttpError(403, "Not authorized to delete this outlet."));
    }

    await outlet.deleteOne();
    res.status(200).json({ success: true, message: "Outlet deleted successfully!" });
  } catch (error) {
    next(error);
  }
};

// Get Outlet Settings (Current Tenant)
const getOutletSettings = async (req, res, next) => {
  try {
    if (!req.user.outlet) {
      return next(createHttpError(400, "User is not assigned to any outlet."));
    }
    const outlet = await Outlet.findById(req.user.outlet);
    if (!outlet) {
      return next(createHttpError(404, "Outlet not found."));
    }
    res.status(200).json({
      success: true,
      data: {
        name: outlet.name,
        taxProfile: outlet.taxProfile,
        ...outlet.settings.toObject()
      }
    });
  } catch (error) {
    next(error);
  }
};

// Update Outlet Settings
const updateOutletSettings = async (req, res, next) => {
  try {
    if (!req.user.outlet) {
      return next(createHttpError(400, "User is not assigned to any outlet."));
    }
    const outlet = await Outlet.findById(req.user.outlet);
    if (!outlet) {
      return next(createHttpError(404, "Outlet not found."));
    }
    
    // Deep merge settings
    if (req.body.theme) outlet.settings.theme = { ...outlet.settings.theme, ...req.body.theme };
    if (req.body.branding) outlet.settings.branding = { ...outlet.settings.branding, ...req.body.branding };
    if (req.body.features) outlet.settings.features = { ...outlet.settings.features, ...req.body.features };
    
    await outlet.save();
    res.status(200).json({ success: true, message: "Settings updated successfully", data: outlet.settings });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOutlet,
  getOutlets,
  getOutletById,
  updateOutlet,
  deleteOutlet,
  getOutletSettings,
  updateOutletSettings
};
