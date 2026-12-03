// All day keys are India dates (Asia/Kolkata) written as YYYY-MM-DD.
// Arithmetic is done on UTC midnights so the device's own time zone never matters.
const TZ = 'Asia/Kolkata'
const DAY_MS = 86_400_000

const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })

export function todayKey(now: Date = new Date()): string {
  const p = Object.fromEntries(parts.formatToParts(now).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}`
}

const toUTC = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
const fromUTC = (t: number) => new Date(t).toISOString().slice(0, 10)

export const addDays = (k: string, n: number) => fromUTC(toUTC(k) + n * DAY_MS)
export const daysBetween = (a: string, b: string) => Math.round((toUTC(b) - toUTC(a)) / DAY_MS)
/** 0 = Monday … 6 = Sunday */
export const weekday = (k: string) => (new Date(toUTC(k)).getUTCDay() + 6) % 7
export const weekStart = (k: string) => addDays(k, -weekday(k))
export const daysInMonth = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

export function label(k: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(new Date(toUTC(k)))
}
export const shortDate = (k: string) => label(k, { day: 'numeric', month: 'short' })
export const longDate = (k: string) => label(k, { weekday: 'short', day: 'numeric', month: 'short' })
export const monthName = (ym: string) => label(`${ym}-01`, { month: 'long', year: 'numeric' })
