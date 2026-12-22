export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`

const INDIA = 'Asia/Kolkata'
export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { timeZone: INDIA, hour: 'numeric', minute: '2-digit' })
export const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { timeZone: INDIA, day: 'numeric', month: 'short' })

const isToday = (iso: string) => day(iso) === day(new Date().toISOString())
// "6 pm to 9 pm", or "24 Dec, 6 pm to 9 pm" when pickup starts on a later day.
export const pickupWindow = (from: string, till: string) =>
  `${new Date(from) > new Date() && !isToday(from) ? `${day(from)}, ` : ''}${clock(from)} to ${clock(till)}`

export const percentOff = (menuValue: number, price: number) => Math.round((1 - price / menuValue) * 100)

// Indian mobile numbers, stored as 919876543210. Returns null for anything else.
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, '').replace(/^0+/, '')
  const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
  return /^[6-9]\d{9}$/.test(local) ? `91${local}` : null
}
export const showPhone = (phone: string) => `+${phone.slice(0, 2)} ${phone.slice(2, 7)} ${phone.slice(7)}`

// "21:30" typed in India becomes the next moment the clock shows that, at or after `after`.
export function nextIndiaTime(time: string, after: Date): Date | null {
  if (!/^\d{2}:\d{2}$/.test(time)) return null
  const today = after.toLocaleDateString('en-CA', { timeZone: INDIA })
  const at = new Date(`${today}T${time}:00+05:30`)
  if (Number.isNaN(at.getTime())) return null
  if (at <= after) at.setUTCDate(at.getUTCDate() + 1)
  return at
}

// Turns the two times a shop types into the window they mean. The end is the next time the clock
// shows it, and the start is the one just before that end, so 6 pm typed at 6:10 pm is today.
// Returns null if either time is missing or the window is longer than 8 hours.
export function pickupTimes(from: string, till: string, now: Date): { from: Date; till: Date } | null {
  const end = nextIndiaTime(till, now)
  if (!end) return null
  if (!from) return { from: now, till: end }
  const start = nextIndiaTime(from, new Date(end.getTime() - 24 * 3_600_000))
  if (!start || end.getTime() - start.getTime() > 8 * 3_600_000) return null
  return { from: start, till: end }
}

export const STATUS_LABEL: Record<string, string> = {
  reserved: 'Waiting for pickup',
  picked_up: 'Picked up',
  no_show: 'Not collected',
  cancelled: 'Cancelled',
  pending: 'Waiting for approval',
  approved: 'Open',
  suspended: 'Suspended',
}
export const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super admin',
  operations: 'Operations',
  support: 'Support',
  owner: 'Owner',
  staff: 'Staff',
}
