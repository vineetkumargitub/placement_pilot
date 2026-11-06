// Sirf pure functions: DB ya req/res se koi lena-dena nahi, isliye test karna aasan.

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Date -> user ke local din ki key ("2026-11-06").
 * tzOffset = browser ka new Date().getTimezoneOffset() (minutes, UTC se peeche).
 * India (UTC+5:30) ke liye ye -330 hota hai. Bina iske raat 12 se 5:30 ke beech ki activity
 * pichle din mein ginti jaati, aur streak galat tootti.
 */
function dayKey(date, tzOffset = 0) {
    return new Date(new Date(date).getTime() - tzOffset * 60 * 1000).toISOString().slice(0, 10)
}

function addDays(key, n) {
    return new Date(new Date(`${key}T00:00:00Z`).getTime() + n * DAY_MS).toISOString().slice(0, 10)
}

/**
 * streak rules:
 *  - current streak: lagataar din jinme activity thi, aaj (ya kal) tak.
 *    Aaj abhi kuch nahi kiya par kal kiya tha -> streak zinda hai (user ke paas aaj poora din hai).
 *  - longest streak: ab tak ki sabse lambi lagataar series.
 */
function computeStreaks(activeDays, todayKey) {
    if (activeDays.size === 0) return { current: 0, longest: 0 }

    let current = 0
    let cursor = activeDays.has(todayKey) ? todayKey : addDays(todayKey, -1)
    while (activeDays.has(cursor)) {
        current++
        cursor = addDays(cursor, -1)
    }

    const sorted = [ ...activeDays ].sort()
    let longest = 1
    let run = 1
    for (let i = 1; i < sorted.length; i++) {
        run = sorted[ i ] === addDays(sorted[ i - 1 ], 1) ? run + 1 : 1
        longest = Math.max(longest, run)
    }

    return { current, longest }
}

/**
 * events: Date[] (report banana, mock complete, ATS run, task tick... sab)
 * Return: last `days` din ka count per day + streaks
 */
function buildActivity(events, { tzOffset = 0, now = new Date(), days = 14 } = {}) {
    const counts = new Map()
    for (const e of events) {
        const k = dayKey(e, tzOffset)
        counts.set(k, (counts.get(k) || 0) + 1)
    }

    const today = dayKey(now, tzOffset)
    const last = []
    for (let i = days - 1; i >= 0; i--) {
        const k = addDays(today, -i)
        last.push({ date: k, count: counts.get(k) || 0 })
    }

    const { current, longest } = computeStreaks(new Set(counts.keys()), today)
    return { days: last, currentStreak: current, longestStreak: longest, activeDays: counts.size }
}

// Report ke preparationPlan se total tasks
const countTasks = (plan = []) => plan.reduce((sum, d) => sum + (d.tasks?.length || 0), 0)

// Sirf wahi keys ginte hain jo abhi bhi plan mein valid hain
function validKeys(plan = []) {
    const keys = new Set()
    for (const d of plan) {
        for (let i = 0; i < (d.tasks?.length || 0); i++) keys.add(`${d.day}-${i}`)
    }
    return keys
}

module.exports = { dayKey, addDays, computeStreaks, buildActivity, countTasks, validKeys }
