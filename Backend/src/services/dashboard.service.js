

const DAY_MS = 24 * 60 * 60 * 1000


function dayKey(date, tzOffset = 0) {
    return new Date(new Date(date).getTime() - tzOffset * 60 * 1000).toISOString().slice(0, 10)
}

function addDays(key, n) {
    return new Date(new Date(`${key}T00:00:00Z`).getTime() + n * DAY_MS).toISOString().slice(0, 10)
}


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

const countTasks = (plan = []) => plan.reduce((sum, d) => sum + (d.tasks?.length || 0), 0)

function validKeys(plan = []) {
    const keys = new Set()
    for (const d of plan) {
        for (let i = 0; i < (d.tasks?.length || 0); i++) keys.add(`${d.day}-${i}`)
    }
    return keys
}

module.exports = { dayKey, addDays, computeStreaks, buildActivity, countTasks, validKeys }
