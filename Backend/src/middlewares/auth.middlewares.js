const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")
const userModel = require("../models/user.model")

async function authUser(req, res, next) {
    const authorization = req.get("authorization") || ""
    const bearerToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : null
    const token = req.cookies?.token || bearerToken
    if (!token) {
        return res.status(401).json({ message: "Access denied. No token provided." })
    }

    try {
        const isTokenBlacklisted = await tokenBlacklistModel.findOne({ token })
        if (isTokenBlacklisted) {
            return res.status(401).json({ message: "Token is invalid. Please login again." })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        // Account delete ho chuka ho, ya password badalne ke baad ka purana token ho, to andar nahi aane denge
        const user = await userModel.findById(decoded.id).select("passwordChangedAt")
        if (!user) {
            return res.status(401).json({ message: "Account no longer exists." })
        }
        if (user.passwordChangedAt && decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
            return res.status(401).json({ message: "Password was changed. Please login again." })
        }

        req.user = decoded
        next()
    } catch (error) {
        return res.status(401).json({ message: "Invalid token" })
    }
}

module.exports = authUser
