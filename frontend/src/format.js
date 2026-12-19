export function rupees(n) {
  return '\u20B9' + Number(n).toLocaleString('en-IN')
}

export function prettyDate(iso) {
  if (!iso) return ''
  const d = new Date(iso + 'T00:00:00')
  if (isNaN(d)) return iso
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
}

// Accepts a plain invite code or a full invite link and returns just the code.
// "http://host/join/ABC123/?x=1" -> "ABC123"   "  ABC123 " -> "ABC123"
export function inviteCodeFrom(value) {
  let v = String(value || '').trim()
  const marker = '/join/'
  const at = v.lastIndexOf(marker)
  if (at !== -1) v = v.slice(at + marker.length)
  v = v.split('?')[0].split('#')[0]
  v = v.replace(/\/+$/, '')
  return v.trim()
}

// Whole days from today until the exchange date. Negative once it has passed.
export function daysUntil(iso) {
  if (!iso) return null
  const target = new Date(iso + 'T00:00:00')
  if (isNaN(target)) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((target - today) / 86400000)
}

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const AVATAR_COLOURS = [
  '#c8262c', '#1e6b4a', '#2f6fb5', '#b2458f',
  '#bd7310', '#4a7c2f', '#6f4ab5', '#157f7f',
]

export function avatarColour(seed) {
  let n = 0
  const str = String(seed || '')
  for (let i = 0; i < str.length; i++) n = (n * 31 + str.charCodeAt(i)) % 99991
  return AVATAR_COLOURS[n % AVATAR_COLOURS.length]
}
