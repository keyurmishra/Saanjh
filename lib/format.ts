export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`

const INDIA = 'Asia/Kolkata'
export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { timeZone: INDIA, hour: 'numeric', minute: '2-digit' })
export const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { timeZone: INDIA, day: 'numeric', month: 'short' })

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
