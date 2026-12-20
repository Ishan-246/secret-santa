// Festive layer: canvas snow, the snow ledge with string lights under the
// header, and the music toggle. The night scene itself is in scene.jsx.
// Decoration is aria-hidden with no pointer events; moving parts respect
// prefers-reduced-motion.

import { useEffect, useRef, useState } from 'react'
import { musicWanted, rememberMusic, startMusic, stopMusic } from './sound.js'

export { useReducedMotion } from './motion.js'

// ---------- snow: one canvas, pre-drawn flake sprites ----------

// Pure white flakes with a thin soft outline and a faint shadow, so they
// read against the blue sky. ~25% big six-armed crystals that turn slowly.
const OUTLINE = 'rgba(60,100,140,0.25)'
const SHADOW = 'rgba(40,80,120,0.22)'

const KINDS = [
  // big crystals, 18-28px, closest, slowly rotating
  { sprite: 'big', px: [18, 28], speed: [34, 50], sway: 26, spin: true, weight: 0.25, alpha: 1 },
  // mid crystals, 10-14px
  { sprite: 'mid', px: [10, 14], speed: [24, 38], sway: 18, spin: false, weight: 0.35, alpha: 0.95 },
  // small soft dots, 4-6px, far away
  { sprite: 'dot', px: [4, 6], speed: [14, 24], sway: 10, spin: false, weight: 0.4, alpha: 0.9 },
]

// One six-armed crystal: arms with side branches, drawn twice
// (a slightly wider soft outline + shadow, then pure white on top).
function crystalPath(g, r, detailed) {
  g.beginPath()
  for (let a = 0; a < 6; a++) {
    const ang = (a * Math.PI) / 3
    const cos = Math.cos(ang)
    const sin = Math.sin(ang)
    const pt = (d, side) => {
      // a point `d` along the arm, nudged sideways by `side`
      return [cos * d - sin * side, sin * d + cos * side]
    }
    g.moveTo(0, 0)
    g.lineTo(...pt(r, 0))
    const branches = detailed ? [0.42, 0.68] : [0.55]
    for (const b of branches) {
      const len = r * (detailed ? (b < 0.5 ? 0.3 : 0.22) : 0.26)
      g.moveTo(...pt(r * b, 0))
      g.lineTo(...pt(r * b + len * 0.7, len * 0.7))
      g.moveTo(...pt(r * b, 0))
      g.lineTo(...pt(r * b + len * 0.7, -len * 0.7))
    }
  }
}

function makeSprite(name, dpr) {
  const size = { big: 28, mid: 14, dot: 6 }[name]
  const pad = 4
  const px = Math.ceil((size + pad * 2) * dpr)
  const c = document.createElement('canvas')
  c.width = c.height = px
  const g = c.getContext('2d')
  g.translate(px / 2, px / 2)
  g.scale(dpr, dpr)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  const r = size / 2

  if (name === 'dot') {
    // soft round dot: white core, faint blue-grey edge
    g.shadowColor = SHADOW
    g.shadowBlur = 1.5
    g.shadowOffsetY = 0.6
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, r)
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(0.7, 'rgba(255,255,255,0.95)')
    grad.addColorStop(1, 'rgba(225,236,246,0.6)')
    g.fillStyle = grad
    g.beginPath()
    g.arc(0, 0, r, 0, Math.PI * 2)
    g.fill()
    g.shadowColor = 'transparent'
    g.strokeStyle = OUTLINE
    g.lineWidth = 0.8
    g.stroke()
    return c
  }

  const detailed = name === 'big'
  const arm = detailed ? 1.9 : 1.5
  // outline + shadow pass
  g.shadowColor = SHADOW
  g.shadowBlur = 2
  g.shadowOffsetY = 1
  g.strokeStyle = OUTLINE
  g.lineWidth = arm + 1.4
  crystalPath(g, r - 0.5, detailed)
  g.stroke()
  g.shadowColor = 'transparent'
  // white pass
  g.strokeStyle = '#ffffff'
  g.lineWidth = arm
  crystalPath(g, r - 0.5, detailed)
  g.stroke()
  // a small hexagon at the heart
  g.beginPath()
  for (let a = 0; a < 6; a++) {
    const ang = (a * Math.PI) / 3 + Math.PI / 6
    const hr = detailed ? 3 : 2
    a === 0 ? g.moveTo(Math.cos(ang) * hr, Math.sin(ang) * hr) : g.lineTo(Math.cos(ang) * hr, Math.sin(ang) * hr)
  }
  g.closePath()
  g.fillStyle = '#ffffff'
  g.fill()
  g.strokeStyle = OUTLINE
  g.lineWidth = 0.7
  g.stroke()
  return c
}

function pickKind() {
  const x = Math.random()
  if (x < KINDS[0].weight) return 0
  if (x < KINDS[0].weight + KINDS[1].weight) return 1
  return 2
}

function rand(a, b) { return a + Math.random() * (b - a) }

function newFlake(w, h, scatter) {
  const rising = Math.random() < 0.08
  const kind = rising ? 1 + Math.floor(Math.random() * 2) : pickKind() // only mid/dots rise
  const k = KINDS[kind]
  return {
    kind,
    rising,
    size: rand(k.px[0], k.px[1]),
    x: Math.random() * w,
    y: scatter ? Math.random() * h : rising ? h + 20 : -20,
    vy: rising ? -rand(10, 22) : rand(k.speed[0], k.speed[1]),
    sway: k.sway * rand(0.6, 1.2),
    swaySpeed: rand(0.4, 1.1),
    phase: Math.random() * Math.PI * 2,
    angle: Math.random() * Math.PI,
    spin: k.spin ? rand(0.15, 0.5) * (Math.random() < 0.5 ? -1 : 1) : 0,
  }
}

export function SnowCanvas() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const g = canvas.getContext('2d')
    let w = 0
    let h = 0
    let dpr = 1
    let sprites = []
    let flakes = []
    let raf = 0
    let last = 0
    let t = 0

    function setup() {
      w = window.innerWidth
      h = window.innerHeight
      const mobile = w < 640
      dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      sprites = KINDS.map((k) => makeSprite(k.sprite, dpr))
      const count = mobile ? 45 : w < 1000 ? 80 : 120
      while (flakes.length < count) flakes.push(newFlake(w, h, true))
      flakes.length = count
    }

    function frame(now) {
      raf = requestAnimationFrame(frame)
      const dt = Math.min((now - (last || now)) / 1000, 0.05) // cap jumps after a stall
      last = now
      t += dt
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, canvas.width, canvas.height)
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.y += f.vy * dt
        if (f.y > h + 24 || f.y < -24) {
          flakes[i] = newFlake(w, h, false)
          continue
        }
        const k = KINDS[f.kind]
        const x = f.x + Math.sin(t * f.swaySpeed + f.phase) * f.sway
        // rising flakes fade out as they climb
        g.globalAlpha = f.rising ? k.alpha * Math.min(1, Math.max(0, (f.y / h) * 1.4)) : k.alpha
        const s = sprites[f.kind]
        // sprite is drawn for the kind's largest size; scale down to this flake
        const scale = f.size / k.px[1]
        const dw = s.width * scale
        if (f.spin) {
          f.angle += f.spin * dt
          const c = Math.cos(f.angle)
          const sn = Math.sin(f.angle)
          g.setTransform(c, sn, -sn, c, x * dpr, f.y * dpr)
          g.drawImage(s, -dw / 2, -dw / 2, dw, dw)
          g.setTransform(1, 0, 0, 1, 0, 0)
        } else {
          g.drawImage(s, x * dpr - dw / 2, f.y * dpr - dw / 2, dw, dw)
        }
      }
      g.globalAlpha = 1
    }

    let resizeTimer = 0
    function onResize() {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(setup, 150)
    }

    // the browser already pauses rAF in hidden tabs; reset the clock on return
    function onVisible() { if (!document.hidden) last = 0 }

    setup()
    raf = requestAnimationFrame(frame)
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return <canvas ref={ref} className="snow" aria-hidden="true" />
}

// ---------- header: a thick snow ledge with a string of lights draped over it ----------

// One 150px tile of the ledge, in overlay coordinates (the overlay starts
// 14px above the header's bottom edge, so the lumps sit on the header).
const LEDGE_TILE = 150
const LEDGE_BASE = 46
// chunky rounded drips: centre x, width, length (8-40px)
const LEDGE_DRIPS = [
  [138, 12, 14], [118, 16, 34], [96, 10, 8], [80, 14, 24],
  [60, 18, 40], [40, 10, 12], [22, 14, 28], [6, 10, 10],
]
const LEDGE_TOP = 'M0 12 Q12 0 25 8 Q37 -2 52 7 Q66 1 78 9 Q92 -1 106 6 Q120 2 132 9 Q142 3 150 12'
const LEDGE_BOTTOM = (() => {
  let d = `M150 ${LEDGE_BASE}`
  for (const [cx, w, len] of LEDGE_DRIPS) {
    const r = cx + w / 2
    const l = cx - w / 2
    const tip = LEDGE_BASE + len
    d += ` L${r} ${LEDGE_BASE}`
    d += ` C${r} ${LEDGE_BASE + len * 0.6} ${cx + w * 0.28} ${tip} ${cx} ${tip}`
    d += ` C${cx - w * 0.28} ${tip} ${l} ${LEDGE_BASE + len * 0.6} ${l} ${LEDGE_BASE}`
  }
  return d + ` L0 ${LEDGE_BASE}`
})()
const LEDGE_SHAPE = `${LEDGE_TOP} L150 ${LEDGE_BASE} ${LEDGE_BOTTOM.slice(LEDGE_BOTTOM.indexOf('L'))} Z`

// drips that grow and let go of a droplet: [tile, drip index]
const LEDGE_MELTS = [[1, 4], [3, 1], [5, 6], [8, 3]].map(([tile, i], n) => {
  const [cx, , len] = LEDGE_DRIPS[i]
  return { left: tile * LEDGE_TILE + cx - 3, top: LEDGE_BASE + len - 10, dur: [7, 8.5, 7.5, 9][n], delay: [0, 2.6, 4.4, 1.4][n] }
})

function SnowLedge() {
  return (
    <>
      <svg className="ledge" width="100%" height="96">
        <defs>
          <linearGradient id="ledge-shade" x1="0" y1="0" x2="0" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.4" stopColor="#f7f8ff" />
            <stop offset="0.62" stopColor="#e2e5fb" />
            <stop offset="1" stopColor="#b6bdea" />
          </linearGradient>
          <pattern id="ledge-row" width={LEDGE_TILE} height="96" patternUnits="userSpaceOnUse">
            {/* soft blue shadow under the snow */}
            <path d={LEDGE_SHAPE} transform="translate(0 3)" fill="rgba(8,12,40,0.45)" />
            <path d={LEDGE_SHAPE} fill="url(#ledge-shade)" />
            {/* thin edges only (no sides), so tiles join without a seam */}
            <path d={LEDGE_TOP} fill="none" stroke="rgba(20,24,70,0.25)" strokeWidth="1" />
            <path d={LEDGE_BOTTOM} fill="none" stroke="rgba(20,24,70,0.35)" strokeWidth="1" />
            {/* a bright highlight just under the lumps */}
            <path d="M4 15 Q40 9 75 14 T146 14" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          </pattern>
        </defs>
        <rect width="100%" height="96" fill="url(#ledge-row)" />
      </svg>
      {LEDGE_MELTS.map((m) => (
        <span key={m.left} className="melt" style={{ left: m.left + 'px', top: m.top + 'px', '--d': m.dur + 's', '--delay': m.delay + 's' }}>
          <i className="melt-stem" />
          <b className="melt-drop" />
        </span>
      ))}
    </>
  )
}

const BULB_COLOURS = [
  { glass: '#d8262c', edge: '#9e1d22', glow: '232,48,44' },
  { glass: '#f2b632', edge: '#b8841a', glow: '245,190,60' },
  { glass: '#1f8a5a', edge: '#145c3c', glow: '60,190,120' },
]

function Bulb({ c }) {
  return (
    <svg className="bulb-art" viewBox="0 0 18 26">
      <path d="M5 6 C1.5 9 0 13.5 0 17 C0 22.5 4 26 9 26 C14 26 18 22.5 18 17 C18 13.5 16.5 9 13 6 Z" fill={c.glass} stroke={c.edge} strokeWidth="0.9" />
      <ellipse cx="5.8" cy="15.5" rx="1.9" ry="4.2" fill="#fff" opacity="0.55" />
      <rect x="4.5" y="0.5" width="9" height="6.5" rx="1.6" fill="#7a6a58" stroke="#4a3d30" strokeWidth="0.8" />
      <path d="M5 3 h8 M5 5 h8" stroke="#4a3d30" strokeWidth="0.6" />
    </svg>
  )
}

// The wire sags in gentle swoops; two bulbs hang from each swoop, tilted with the wire.
function StringLights({ width }) {
  const span = width < 640 ? 84 : 108
  const pinY = 16
  const sag = 16
  const swoops = Math.ceil(width / span) + 1
  let wire = ''
  const bulbs = []
  for (let s = 0; s < swoops; s++) {
    const x0 = s * span - span / 3
    const x1 = x0 + span
    const cx = x0 + span / 2
    const cy = pinY + sag * 2 // control point for a mid-swoop dip of `sag`
    wire += `${s === 0 ? `M${x0} ${pinY}` : ''} Q${cx} ${cy} ${x1} ${pinY}`
    for (const t of [0.32, 0.68]) {
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1
      const y = (1 - t) ** 2 * pinY + 2 * (1 - t) * t * cy + t * t * pinY
      const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx)
      const dy = 2 * (1 - t) * (cy - pinY) + 2 * t * (pinY - cy)
      const i = bulbs.length
      bulbs.push({ x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI, c: BULB_COLOURS[i % 3], delay: -((i * 0.73) % 2.9), dur: 2.2 + ((i * 0.41) % 1.4) })
    }
  }
  return (
    <div className="string-lights">
      <svg className="wire" width={width} height="60">
        <path d={wire} fill="none" stroke="#3d2b22" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {bulbs.map((b, i) =>
        b.x < -20 || b.x > width + 20 ? null : (
          <span
            key={i}
            className="hang"
            style={{ left: b.x - 9 + 'px', top: b.y - 2 + 'px', transform: `rotate(${b.angle.toFixed(1)}deg)` }}
          >
            <i className="glow" style={{ '--glow': b.c.glow, animationDelay: b.delay.toFixed(2) + 's', animationDuration: b.dur.toFixed(2) + 's' }} />
            <Bulb c={b.c} />
          </span>
        ),
      )}
    </div>
  )
}

// Hangs off the bottom of the header: the ledge first, the lights in front of it.
export function HeaderDeco() {
  const ref = useRef(null)
  const [width, setWidth] = useState(() => window.innerWidth)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div className="header-deco" ref={ref} aria-hidden="true">
      <SnowLedge />
      <StringLights width={width} />
    </div>
  )
}

// ---------- 🔊 / 🔇 music toggle ----------

export function MusicToggle() {
  const [on, setOn] = useState(musicWanted)

  useEffect(() => {
    if (!on) {
      stopMusic()
      return
    }
    let cancelled = false
    // If they chose music last time, try to resume. Browsers block that
    // until the first tap or key press, so wait for one if needed.
    function retry() {
      if (!cancelled) startMusic()
      removeListeners()
    }
    function removeListeners() {
      document.removeEventListener('pointerdown', retry)
      document.removeEventListener('keydown', retry)
    }
    startMusic().then((ok) => {
      if (!ok && !cancelled) {
        document.addEventListener('pointerdown', retry, { once: true })
        document.addEventListener('keydown', retry, { once: true })
      }
    })
    return () => {
      cancelled = true
      removeListeners()
    }
  }, [on])

  // stop when signed out (this unmounts)
  useEffect(() => () => stopMusic(), [])

  function toggle() {
    const next = !on
    rememberMusic(next)
    // start inside the click itself, which Safari insists on
    if (next) startMusic()
    else stopMusic()
    setOn(next)
  }

  return (
    <button
      type="button"
      className="music-toggle"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'Turn music off' : 'Turn music on'}
      title={on ? 'Music on' : 'Music off'}
    >
      <span aria-hidden="true">{on ? '🔊' : '🔇'}</span>
    </button>
  )
}
