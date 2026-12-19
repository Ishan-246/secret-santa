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
