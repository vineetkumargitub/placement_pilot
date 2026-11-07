const mongoose = require("mongoose")

const passwordResetSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },

    // Token ka SHA-256 hash. Asli token sirf user ke email mein jata hai.
    // Isse DB leak ho jaye tab bhi koi reset link bana nahi sakta.
    tokenHash: { type: String, required: true, unique: true },

    expiresAt: { type: Date, required: true }
})

// TTL index: expiresAt ka time aate hi MongoDB document khud delete kar deta hai
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })
passwordResetSchema.index({ user: 1 })

module.exports = mongoose.model("PasswordReset", passwordResetSchema)