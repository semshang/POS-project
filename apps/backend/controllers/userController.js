const createHttpError = require("http-errors");
const User = require("../models/userModel");
const Outlet = require("../models/outletModel");
const Role = require("../models/roleModel");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const config = require("../config/config");
const mongoose = require("mongoose");
const { OAuth2Client } = require("google-auth-library");


const register = async (req, res, next) => {
    try {
        const { 
            name, phone, email, password, username, role,
            profilePicture, gender, dateOfBirth, address, emergencyContact,
            department, monthlySalary, joiningDate, workingHours, shiftTimings
        } = req.body;

        const isUserPresent = await User.findOne({ $or: [{ email }, { username }] });
        if (isUserPresent) {
            return next(createHttpError(400, "User with this email or username already exists!"));
        }

        if (!req.user.outlet) {
            return next(createHttpError(400, "User is not assigned to an outlet."));
        }

        // A tenant administrator may create staff only in their own outlet and
        // may assign only roles from that outlet (or a shared system role).
        const roleQuery = {
            $or: [{ outlet: req.user.outlet }, { isSystem: true }]
        };
        if (mongoose.Types.ObjectId.isValid(role)) {
            roleQuery._id = role;
        } else {
            roleQuery.name = role;
        }
        const roleObj = await Role.findOne(roleQuery);
        if (!roleObj) {
            return next(createHttpError(400, "Role not found or not authorized for this outlet."));
        }

        const newUser = new User({ 
            name, phone, email, password, username, role: roleObj._id, outlet: req.user.outlet,
            profilePicture, gender, dateOfBirth, address, emergencyContact,
            department, monthlySalary, joiningDate, workingHours, shiftTimings
        });
        await newUser.save();

        const userResponse = newUser.toObject();
        delete userResponse.password; // never expose the password hash in responses/events

        if (req.app.get("io")) {
            const outletId = req.user.outlet;
            req.app.get("io").to(outletId.toString()).emit("staffUpdated", userResponse);
        }

        res.status(201).json({ success: true, message: "New staff created!", data: userResponse });


    } catch (error) {
        next(error);
    }
}


const login = async (req, res, next) => {

    try {
        
        const { email, password } = req.body;

        if(!email || !password) {
            const error = createHttpError(400, "All fields are required!");
            return next(error);
        }

        const isUserPresent = await User.findOne({email}).select('+password').populate('role');
        if(!isUserPresent){
            console.log(`[LOGIN ERROR] User not found for email: ${email}`);
            const error = createHttpError(401, "Invalid Credentials");
            return next(error);
        }

        const isMatch = await bcrypt.compare(password, isUserPresent.password);
        if(!isMatch){
            console.log(`[LOGIN ERROR] Password mismatch for email: ${email}`);
            const error = createHttpError(401, "Invalid Credentials");
            return next(error);
        }

        if(!isUserPresent.isEnabled) {
            return next(createHttpError(403, "Account has been disabled by the administrator."));
        }


        const accessToken = jwt.sign({_id: isUserPresent._id}, config.accessTokenSecret, {
            expiresIn : '1d'
        });

        res.cookie('accessToken', accessToken, {
            maxAge: 1000 * 60 * 60 * 24 * 30,
            httpOnly: true,
            sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
            secure: config.nodeEnv === 'production'
        })

        const userData = isUserPresent.toObject();
        delete userData.password; // never expose the password hash in responses
        if (userData.role && typeof userData.role === 'object') {
            userData.roleName = userData.role.name;
            // Convert Map to plain object for JSON serialization
            userData.permissions = userData.role.permissions instanceof Map ? 
                                   Object.fromEntries(userData.role.permissions) : 
                                   userData.role.permissions;
        }

        res.status(200).json({success: true, message: "User login successfully!", 
            data: userData, token: accessToken
        });


    } catch (error) {
        next(error);
    }

}

const googleLogin = async (req, res, next) => {
    try {
        const { token } = req.body;
        if (!token) return next(createHttpError(400, "Token is required."));

        const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID, 
        });

        const payload = ticket.getPayload();
        const { email, sub: googleId, name, picture } = payload;

        let user = await User.findOne({ email }).populate('role');

        if (user) {
            if (!user.googleId) {
                user.googleId = googleId;
                if (!user.profilePicture) user.profilePicture = picture;
                await user.save();
            }

            if (!user.isEnabled) {
                return next(createHttpError(403, "Account has been disabled by the administrator."));
            }

            const accessToken = jwt.sign({ _id: user._id }, config.accessTokenSecret, {
                expiresIn: '1d'
            });

            res.cookie('accessToken', accessToken, {
                maxAge: 1000 * 60 * 60 * 24 * 30,
                httpOnly: true,
                sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
                secure: config.nodeEnv === 'production'
            });

            const userData = user.toObject();
            if (userData.role && typeof userData.role === 'object') {
                userData.roleName = userData.role.name;
                userData.permissions = userData.role.permissions instanceof Map ?
                    Object.fromEntries(userData.role.permissions) :
                    userData.role.permissions;
            }

            return res.status(200).json({
                success: true,
                message: "Google login successful!",
                data: userData,
                token: accessToken
            });
        } else {
            return res.status(202).json({
                success: true,
                action: "REQUIRES_ONBOARDING",
                data: { email, name, googleId, picture }
            });
        }
    } catch (error) {
        console.error("Google verify token error:", error);
        next(createHttpError(401, "Invalid Google token"));
    }
};

const getUserData = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id).populate("outlet").populate("role");
        const userData = user.toObject();
        if (userData.role && typeof userData.role === 'object') {
            userData.roleName = userData.role.name;
            userData.permissions = userData.role.permissions;
        }

        res.status(200).json({success: true, data: userData});

    } catch (error) {
        next(error);
    }
}

const logout = async (req, res, next) => {
    try {
        res.clearCookie('accessToken');
        res.status(200).json({success: true, message: "User logout successfully!"});
    } catch (error) {
        next(error);
    }
}

const getAllStaff = async (req, res, next) => {
    try {
        if (!req.user.outlet) {
            return next(createHttpError(400, "User is not assigned to any outlet."));
        }
        const staff = await User.find({ outlet: req.user.outlet }).select('-password').populate('outlet');
        res.status(200).json({ success: true, data: staff });
    } catch (error) {
        next(error);
    }
}

const updateStaff = async (req, res, next) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        if (updates.password) delete updates.password; // use reset password endpoint
        if (updates.outlet) delete updates.outlet; // block moving staff between outlets
        
        if (updates.role && req.user.roleName !== 'Owner') {
            return next(createHttpError(403, "Not authorized to modify roles."));
        }
        
        if (updates.role) {
            const roleQuery = {
                $or: [{ outlet: req.user.outlet }, { isSystem: true }]
            };
            
            if (mongoose.Types.ObjectId.isValid(updates.role)) {
                roleQuery._id = updates.role;
            } else {
                roleQuery.name = updates.role;
            }

            const roleObj = await Role.findOne(roleQuery);
            if (!roleObj) {
                return next(createHttpError(400, `Invalid role provided or role does not belong to your outlet.`));
            }
            updates.role = roleObj._id;
        }

        if (!req.user.outlet) return next(createHttpError(400, "User is not assigned to any outlet."));

        const user = await User.findById(id);
        if (!user) return next(createHttpError(404, "Staff not found"));
        if (user.outlet?.toString() !== req.user.outlet.toString()) {
            return next(createHttpError(403, "Not authorized to modify this staff member."));
        }

        const updatedUser = await User.findByIdAndUpdate(id, updates, { new: true }).select('-password');
        
        if (req.app.get("io") && updatedUser) {
            const outletId = updatedUser.outlet || 'global';
            req.app.get("io").to(outletId.toString()).emit("staffUpdated", updatedUser);
        }

        res.status(200).json({ success: true, message: "Staff updated", data: updatedUser });
    } catch (error) {
        next(error);
    }
}

const deleteStaff = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!req.user.outlet) return next(createHttpError(400, "User is not assigned to any outlet."));

        const staffToDel = await User.findById(id);
        if (!staffToDel) return next(createHttpError(404, "Staff not found"));
        if (staffToDel.outlet?.toString() !== req.user.outlet.toString()) {
            return next(createHttpError(403, "Not authorized to delete this staff member."));
        }

        const user = await User.findByIdAndDelete(id);
        
        if (req.app.get("io") && user) {
            const outletId = user.outlet || 'global';
            req.app.get("io").to(outletId.toString()).emit("staffUpdated", { _id: id, deleted: true });
        }

        res.status(200).json({ success: true, message: "Staff deleted successfully" });
    } catch (error) {
        next(error);
    }
}

const resetPassword = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { newPassword } = req.body;
        
        const user = await User.findById(id);
        if(!user) return next(createHttpError(404, "Not found"));
        if (user.outlet?.toString() !== req.user.outlet?.toString()) {
            return next(createHttpError(403, "Not authorized to modify this resource."));
        }

        user.password = newPassword; // Pre-save hook will hash it
        await user.save();

        res.status(200).json({ success: true, message: "Password reset successfully" });
    } catch (error) {
        next(error);
    }
}

const toggleStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const user = await User.findById(id);
        if(!user) return next(createHttpError(404, "Not found"));
        if (user.outlet?.toString() !== req.user.outlet?.toString()) {
            return next(createHttpError(403, "Not authorized to modify this resource."));
        }

        user.isEnabled = !user.isEnabled;
        await user.save();

        res.status(200).json({ success: true, message: `Account ${user.isEnabled ? 'enabled' : 'disabled'}`, data: user });
    } catch (error) {
        next(error);
    }
}

module.exports = { register, login, googleLogin, getUserData, logout, getAllStaff, updateStaff, deleteStaff, resetPassword, toggleStatus }
