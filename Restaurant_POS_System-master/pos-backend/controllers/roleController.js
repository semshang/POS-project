const Role = require("../models/roleModel");
const User = require("../models/userModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");
const logActivity = require("../utils/activityLogger");

const getRoles = async (req, res, next) => {
    try {
        const filter = {};
        if (req.user.roleName !== "Owner" && req.user.roleName !== "Admin" && req.user.outlet) {
            filter.outlet = req.user.outlet;
        }

        const roles = await Role.find(filter).sort({ isSystem: -1, name: 1 });
        res.status(200).json({ success: true, data: roles });
    } catch (error) {
        next(error);
    }
};

const getRoleById = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

        const role = await Role.findById(id);
        if (!role) return next(createHttpError(404, "Role not found!"));

        res.status(200).json({ success: true, data: role });
    } catch (error) {
        next(error);
    }
};

const addRole = async (req, res, next) => {
    try {
        const outletId = req.user.outlet || req.body.outlet;
        const newRole = new Role({
            ...req.body,
            outlet: outletId
        });

        await newRole.save();
        await logActivity(req, 'ROLE_CREATED', `Created new custom role: ${newRole.name}`, 'HR');

        if (req.app.get("io")) {
            req.app.get("io").emit("roleUpdated", newRole);
        }

        res.status(201).json({ success: true, message: "Role created successfully!", data: newRole });
    } catch (error) {
        if (error.code === 11000) return next(createHttpError(400, "A role with this name already exists."));
        next(error);
    }
};

const updateRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

        const role = await Role.findById(id);
        if (!role) return next(createHttpError(404, "Role not found!"));

        // We allow updating permissions of System Roles, but not their names or deletion
        if (role.isSystem && req.body.name && req.body.name !== role.name) {
            return next(createHttpError(403, "Cannot change the name of a core System Role."));
        }

        const updatedRole = await Role.findByIdAndUpdate(id, req.body, { new: true });
        
        // Broadcast the role update if sockets exist so users' apps can refresh permissions
        if (req.app.get("io")) {
            req.app.get("io").emit("roleUpdated", updatedRole);
        }

        await logActivity(req, 'ROLE_UPDATED', `Updated permissions for role: ${updatedRole.name}`, 'HR');

        res.status(200).json({ success: true, message: "Role updated successfully!", data: updatedRole });
    } catch (error) {
        next(error);
    }
};

const deleteRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

        const role = await Role.findById(id);
        if (!role) return next(createHttpError(404, "Role not found!"));

        if (role.isSystem) {
            return next(createHttpError(403, "Cannot delete a core System Role."));
        }

        // Check if any users are currently assigned to this role
        const usersWithRole = await User.countDocuments({ role: id });
        if (usersWithRole > 0) {
            return next(createHttpError(400, `Cannot delete role. There are ${usersWithRole} users assigned to it. Reassign them first.`));
        }

        await Role.findByIdAndDelete(id);
        await logActivity(req, 'ROLE_DELETED', `Deleted role: ${role.name}`, 'HR');

        if (req.app.get("io")) {
            req.app.get("io").emit("roleUpdated", { _id: id, deleted: true });
        }

        res.status(200).json({ success: true, message: "Role deleted successfully!" });
    } catch (error) {
        next(error);
    }
};

module.exports = { getRoles, getRoleById, addRole, updateRole, deleteRole };
