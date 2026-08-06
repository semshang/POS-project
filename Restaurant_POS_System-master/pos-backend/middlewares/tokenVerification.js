const createHttpError = require("http-errors");
const jwt = require("jsonwebtoken");
const config = require("../config/config");
const User = require("../models/userModel");


const isVerifiedUser = async (req, res, next) => {
    try{
        let accessToken = req.cookies.accessToken;
        if (!accessToken && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
            accessToken = req.headers.authorization.split(' ')[1];
        }
        
        if(!accessToken){
            const error = createHttpError(401, "Please provide token!");
            return next(error);
        }

        const decodeToken = jwt.verify(accessToken, config.accessTokenSecret);

        const user = await User.findById(decodeToken._id).populate('role');
        if(!user){
            const error = createHttpError(401, "User not exist!");
            return next(error);
        }

        req.user = user;
        
        // Handle dynamic roles
        if (user.role && typeof user.role === 'object') {
            req.user.roleName = user.role.name;
            req.user.permissions = user.role.permissions || new Map();
        } else {
            // Fallback for legacy string roles during migration
            req.user.roleName = user.role || 'Staff';
            req.user.permissions = new Map();
        }

        next();

    }catch (error) {
        const err = createHttpError(401, "Invalid Token!");
        next(err);
    }
}

module.exports = { isVerifiedUser };