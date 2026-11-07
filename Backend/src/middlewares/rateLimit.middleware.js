/**
 * Chhota in-memory rate limiter (koi npm package nahi).
 *
 * Fixed window: har IP ke liye `windowMs` ke andar max `max` requests.
 * Limit paar hote hi 429 + Retry-After header.
 *
 * Limitation (interview mein seedha bolna): counters server ki memory mein hain, to
 *  - server restart par reset ho jaate hain
 *  - agar 2+ server instances chalein to har instance ka apna counter hoga
 * Production mein isse Redis par shift karte hain (agle stage mein BullMQ ke saath hoga).
 */
function rateLimit({ windowMs, max, message, methods }) {
    const hits = new Map()   // ip -> { count, resetAt }

    // purani entries saaf karte raho, warna Map badhta rahega
    const cleaner = setInterval(() => {
        const now = Date.now()
        for (const [ key, entry ] of hits) {
            if (entry.resetAt <= now) hits.delete(key)
        }
    }, Math.max(windowMs, 1000))
    cleaner.unref()   // ye timer server ko band hone se na roke

    return function limiter(req, res, next) {
        // methods diye hon to sirf unhi par limit (jaise sirf POST), GET bina limit ke
        if (methods && !methods.includes(req.method)) return next()

        const now = Date.now()
        const key = req.ip

        let entry = hits.get(key)
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs }
            hits.set(key, entry)
        }
        entry.count++

        const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
        res.set("RateLimit-Limit", String(max))
        res.set("RateLimit-Remaining", String(Math.max(0, max - entry.count)))
        res.set("RateLimit-Reset", String(retryAfter))

        if (entry.count > max) {
            res.set("Retry-After", String(retryAfter))
            return res.status(429).json({ message: message || "Too many requests. Please try again later." })
        }

        next()
    }
}

module.exports = rateLimit