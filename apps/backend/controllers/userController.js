const createHttpError = require("http-errors");
const User = require("../models/userModel");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const config = require("../config/config");
const { OAuth2Client } = require("google-auth-library");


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
            // Convert Map to plain object for JSON serialization (mirrors login())
            userData.permissions = userData.role.permissions instanceof Map ?
                                   Object.fromEntries(userData.role.permissions) :
                                   userData.role.permissions;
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

module.exports = { login, googleLogin, getUserData, logout };
