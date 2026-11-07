// nodemailer optional hai: install na ho to server crash nahi hoga, bas email nahi jayegi.
let nodemailer = null
try {
    nodemailer = require("nodemailer")
} catch {
    // npm install nodemailer nahi kiya
}

function isMailConfigured() {
    return Boolean(nodemailer && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
}

async function sendPasswordResetEmail(to, resetUrl) {
    if (!isMailConfigured()) {
        // Development mein SMTP setup ke bina bhi flow test ho sake: link terminal mein print.
        // Production mein link kabhi log nahi karte (logs mein secret leak ho jata).
        if (process.env.NODE_ENV !== "production") {
            console.log(`\n[DEV] Email not configured. Password reset link for ${to}:\n${resetUrl}\n`)
        } else {
            console.error("Password reset requested but SMTP is not configured.")
        }
        return { sent: false }
    }

    const port = Number(process.env.SMTP_PORT) || 587
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    })

    await transporter.sendMail({
        from: process.env.MAIL_FROM || process.env.SMTP_USER,
        to,
        subject: "Reset your password",
        text: `We received a request to reset your password.\n\nOpen this link within 15 minutes:\n${resetUrl}\n\nIf you didn't ask for this, you can ignore this email.`,
        html: `<p>We received a request to reset your password.</p>
               <p><a href="${resetUrl}">Reset your password</a> (valid for 15 minutes)</p>
               <p>If you didn't ask for this, you can ignore this email.</p>`
    })

    return { sent: true }
}

module.exports = { sendPasswordResetEmail, isMailConfigured }