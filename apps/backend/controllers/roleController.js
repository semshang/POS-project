const Role = require("../models/roleModel");
const User = require("../models/userModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");
const logActivity = require("../utils/activityLogger");

const getRoles = async (req, res, next) => {
    try {
        if (!req.user.outlet) return next(createHttpError(400, "User is not assigned to any outlet."));
        
        const filter = {
            $or: [
                { outlet: req.user.outlet },
                { isSystem: true }
            ]
        };

        const rawRoles = await Role.find(filter).sort({ isSystem: -1, name: 1 });
        
        // Deduplicate: if an outlet has cloned a system role, hide the original system role
        const customClones = rawRoles.filter(r => !r.isSystem && r.clonedFrom);
        const clonedSystemIds = customClones.map(r => r.clonedFrom.toString());
        
        const roles = rawRoles.filter(r => {
            if (r.isSystem && clonedSystemIds.includes(r._id.toString())) return false;
            return true;
        });

        res.status(200).json({ success: true, data: roles });
    } catch (error) {
        next(error);
    }
};

const getRoleById = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

        const role = await Role.findOne({
            _id: id,
            $or: [{ outlet: req.user.outlet }, { isSystem: true }]
        });
        if (!role) return next(createHttpError(404, "Role not found!"));

        res.status(200).json({ success: true, data: role });
    } catch (error) {
        next(error);
    }
};

const addRole = async (req, res, next) => {
    try {
        const outletId = req.user.outlet;
        const newRole = new Role({
            ...req.body,
            outlet: outletId
        });

        await newRole.save();
        await logActivity(req, 'ROLE_CREATED', `Created new custom role: ${newRole.name}`, 'HR');

        if (req.app.get("io")) {
            req.app.get("io").to(outletId.toString()).emit("roleUpdated", newRole);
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
        if (!role) return next(createHttpError(404, "Not found"));

        if (!role.outlet) {
            if (req.user.roleName !== 'Owner') {
                return next(createHttpError(403, "Not authorized to modify this resource."));
            }
        } else if (role.outlet.toString() !== req.user.outlet?.toString()) {
            return next(createHttpError(403, "Not authorized to modify this resource."));
        }

        if (!req.user.outlet) return next(createHttpError(400, "User is not assigned to any outlet."));

        if (role.isSystem) {
            // Clone on first edit
            const clonedRole = new Role({
                name: role.name,
                description: role.description,
                permissions: req.body.permissions || role.permissions,
                isSystem: false,
                outlet: req.user.outlet,
                clonedFrom: role._id
            });
            await clonedRole.save();

            // Migrate all users at this outlet to the new custom clone
            await User.updateMany(
                { role: role._id, outlet: req.user.outlet },
                { $set: { role: clonedRole._id } }
            );

            if (req.app.get("io")) {
                req.app.get("io").to(req.user.outlet.toString()).emit("roleUpdated", clonedRole);
            }
            await logActivity(req, 'ROLE_UPDATED', `Customized system role: ${clonedRole.name}`, 'HR');

            return res.status(200).json({ success: true, message: "System role customized successfully!", data: clonedRole });
        }
        


        const updatedRole = await Role.findByIdAndUpdate(id, req.body, { new: true });
        
        // Broadcast the role update if sockets exist so users' apps can refresh permissions
        if (req.app.get("io")) {
            req.app.get("io").to(req.user.outlet.toString()).emit("roleUpdated", updatedRole);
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
        if (!role) return next(createHttpError(404, "Not found"));

        if (!role.outlet) {
            if (req.user.roleName !== 'Owner') {
                return next(createHttpError(403, "Not authorized to modify this resource."));
            }
        } else if (role.outlet.toString() !== req.user.outlet?.toString()) {
            return next(createHttpError(403, "Not authorized to modify this resource."));
        }

        if (!req.user.outlet) return next(createHttpError(400, "User is not assigned to any outlet."));
        
        if (role.isSystem) {
            return next(createHttpError(403, "Cannot delete a core System Role."));
        }

        if (role.clonedFrom) {
            // Revert to system default: reassign users to the original system role
            await User.updateMany(
                { role: id, outlet: req.user.outlet },
                { $set: { role: role.clonedFrom } }
            );
        } else {
            // Check if any users are currently assigned to this custom role
            const usersWithRole = await User.countDocuments({ role: id });
            if (usersWithRole > 0) {
                return next(createHttpError(400, `Cannot delete role. There are ${usersWithRole} users assigned to it. Reassign them first.`));
            }
        }

        await Role.findByIdAndDelete(id);
        await logActivity(req, 'ROLE_DELETED', `Deleted role: ${role.name}`, 'HR');

        if (req.app.get("io")) {
            req.app.get("io").to(req.user.outlet.toString()).emit("roleUpdated", { _id: id, deleted: true });
        }

        res.status(200).json({ success: true, message: "Role deleted successfully!" });
    } catch (error) {
        next(error);
    }
};

module.exports = { getRoles, getRoleById, addRole, updateRole, deleteRole };
