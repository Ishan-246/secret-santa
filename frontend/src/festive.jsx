// Festive layer: canvas snow, a snowbank, a frosting snow cap under the header,
// a sleigh that crosses now and then, and the music toggle.
// Everything here is decoration: aria-hidden, no pointer events, and the
// moving parts are switched off by prefers-reduced-motion.

import { useEffect, useRef, useState } from 'react'
import { musicWanted, rememberMusic, startMusic, stopMusic } from './sound.js'

export function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(() => window.matchMedia?.(query).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.(query)
    if (!mq) return
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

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

// ---------- snow piled at the bottom of the screen ----------

const GLINTS = [
  { l: 9, b: 46, d: 0 }, { l: 22, b: 30, d: 1.3 }, { l: 37, b: 52, d: 2.1 },
  { l: 51, b: 34, d: 0.6 }, { l: 64, b: 48, d: 2.8 }, { l: 78, b: 28, d: 1.8 }, { l: 90, b: 40, d: 3.4 },
]

function Snowman() {
  return (
    <svg className="bank-snowman" viewBox="0 0 48 64" aria-hidden="true">
      <ellipse cx="24" cy="60" rx="17" ry="3" fill="#c9dbea" />
      <circle cx="24" cy="46" r="14" fill="#fff" stroke="rgba(60,100,140,0.3)" strokeWidth="1.2" />
      <circle cx="24" cy="24" r="10" fill="#fff" stroke="rgba(60,100,140,0.3)" strokeWidth="1.2" />
      <path d="M14 30 q10 5 20 0 l1 4 q-11 5 -22 0 z" fill="#c8262c" />
      <path d="M30 31 l4 9 l-4 0 z" fill="#c8262c" />
      <circle cx="20.5" cy="21" r="1.4" fill="#2a1d18" />
      <circle cx="27.5" cy="21" r="1.4" fill="#2a1d18" />
      <path d="M24 24 l7 1.6 l-7 1.2 z" fill="#e8892c" />
      <circle cx="24" cy="42" r="1.3" fill="#2a1d18" />
      <circle cx="24" cy="48" r="1.3" fill="#2a1d18" />
      <path d="M16 13 h16 v2 h-16 z M18.5 4 h11 v9 h-11 z" fill="#2a1d18" />
      <path d="M11 42 l-9 -8 M37 42 l9 -8" stroke="#6b4a33" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function PineTree() {
  return (
    <svg className="bank-tree" viewBox="0 0 50 80" aria-hidden="true">
      <rect x="22" y="64" width="6" height="12" fill="#6b4a33" />
      <path d="M25 2 L40 26 H32 L46 46 H36 L50 68 H0 L14 46 H4 L18 26 H10 Z" fill="#1e6b4a" />
      {/* snow resting on the branches */}
      <path d="M25 2 L31 12 Q25 15 19 12 Z" fill="#fff" />
      <path d="M12 26 Q18 29 25 26 Q32 29 38 26 L36 23 Q25 27 14 23 Z" fill="#fff" opacity="0.95" />
      <path d="M6 46 Q15 50 25 46 Q35 50 44 46 L41 43 Q25 48 9 43 Z" fill="#fff" opacity="0.95" />
      <path d="M2 68 Q14 72 25 68 Q36 72 48 68 L46 65 Q25 70 4 65 Z" fill="#fff" opacity="0.95" />
    </svg>
  )
}

export function Snowbank({ still }) {
  return (
    <div className="snowbank" aria-hidden="true">
      <svg className="bank-hills" viewBox="0 0 1200 160" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bank-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#f3f8fc" />
          </linearGradient>
        </defs>
        {/* back hills */}
        <path d="M0 64 C80 30 170 28 260 52 S430 82 540 46 S760 14 880 44 S1080 70 1200 40 V160 H0 Z" fill="#dbe8f3" />
        {/* middle hills */}
        <path d="M0 88 C120 58 220 64 330 84 S520 104 640 76 S860 50 980 72 S1140 96 1200 76 V160 H0 Z" fill="#eef5fb" />
        {/* front drift */}
        <path d="M0 112 C110 92 230 100 350 110 S560 124 690 104 S920 86 1040 102 S1170 116 1200 108 V160 H0 Z" fill="url(#bank-front)" />
        {/* soft highlight and a thin shaded edge along each crest */}
        <path d="M0 88 C120 58 220 64 330 84 S520 104 640 76 S860 50 980 72 S1140 96 1200 76" fill="none" stroke="rgba(60,100,140,0.18)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <path d="M0 112 C110 92 230 100 350 110 S560 124 690 104 S920 86 1040 102 S1170 116 1200 108" fill="none" stroke="rgba(60,100,140,0.2)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <path d="M0 115 C110 95 230 103 350 113 S560 127 690 107 S920 89 1040 105 S1170 119 1200 111" fill="none" stroke="#ffffff" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
      {GLINTS.map((s) => (
        <i
          key={s.l}
          className={'glint' + (still ? ' still' : '')}
          style={{ left: s.l + '%', bottom: s.b + '%', animationDelay: s.d + 's' }}
        />
      ))}
      <Snowman />
      <PineTree />
    </div>
  )
}

// ---------- a fluffy frosting snow cap under the header lights ----------

// Growing drips that let go of a round droplet, at fixed spots on the cap.
const MELTS = [
  { left: 120 * 1 + 64, delay: 0, dur: 7 },
  { left: 120 * 3 + 96, delay: 2.6, dur: 8.5 },
  { left: 120 * 6 + 32, delay: 4.4, dur: 7.5 },
  { left: 120 * 9 + 64, delay: 1.4, dur: 9 },
]

export function SnowCap() {
  // One 120px tile of icing: a thick band with a scalloped edge and rounded
  // drips of different lengths. Tiled across the width, never stretched.
  // the lower edge on its own (no sides), so the outline leaves no seam between tiles
  const edge =
    'M120 16 ' +
    'Q116 18 110 16 Q104 14 100 17 ' +
    'C99 26 92 26 92 18 ' + // short drip
    'Q86 14 80 17 Q74 20 70 16 ' +
    'C69 34 58 34 58 18 ' + // long drip
    'Q52 14 46 17 Q40 20 36 16 ' +
    'C35 24 28 24 28 17 ' + // tiny drip
    'Q22 13 16 17 Q12 20 10 16 ' +
    'C9 29 1 29 0 16'
  const icing = 'M0 0 H120 ' + edge.slice(1).replace(/^120 16/, 'V16') + ' Z'
  return (
    <div className="snowcap" aria-hidden="true">
      <svg width="100%" height="44">
        <defs>
          <linearGradient id="cap-shade" x1="0" y1="0" x2="0" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.45" stopColor="#ffffff" />
            <stop offset="1" stopColor="#dfeaf4" />
          </linearGradient>
          <pattern id="cap-row" width="120" height="44" patternUnits="userSpaceOnUse">
            <g transform="translate(0 4)">
              {/* a light blue shadow just under the icing, for depth */}
              <path d={icing} transform="translate(0 2.5)" fill="rgba(120,160,200,0.28)" />
              <path d={icing} fill="url(#cap-shade)" />
              <path d={edge} fill="none" stroke="rgba(60,100,140,0.25)" strokeWidth="1" />
            </g>
            <rect width="120" height="5" fill="#ffffff" />
          </pattern>
        </defs>
        <rect width="100%" height="44" fill="url(#cap-row)" />
      </svg>
      {MELTS.map((m) => (
        <span
          key={m.left}
          className="melt"
          style={{ left: m.left - 3 + 'px', '--d': m.dur + 's', '--delay': m.delay + 's' }}
        >
          <i className="melt-stem" />
          <b className="melt-drop" />
        </span>
      ))}
    </div>
  )
}

// ---------- Santa's sleigh, crossing the sky every ~45 s ----------

function Reindeer({ x }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <ellipse cx="0" cy="30" rx="11" ry="4.6" />
      <path d="M7 28 L13 19 L18 18.5 L20 21.5 L15 22.5 L11 31 Z" />
      <path d="M15 19 l-2.5 -6 M14 16 l-3 -1 M17 18.5 l1.5 -6 M17.8 15 l3 -1.4" fill="none" strokeWidth="1.3" />
      <path d="M-7 33 l-6 5 M-4 34 l-2.5 6.5 M5 33 l5 5.5 M8 32 l8 2.5 M-11 28 l-4 -2" fill="none" strokeWidth="1.8" />
    </g>
  )
}

export function Sleigh() {
  // viewBox: a 100-unit gold trail on the left, then the 220-unit sleigh team
  return (
    <div className="sleigh-fly" aria-hidden="true">
      <svg viewBox="0 0 320 56" className="sleigh-art">
        <defs>
          <linearGradient id="trail" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#f0c45a" stopOpacity="0" />
            <stop offset="1" stopColor="#f0c45a" stopOpacity="0.55" />
          </linearGradient>
          <radialGradient id="spark">
            <stop offset="0" stopColor="#fff6d6" />
            <stop offset="0.4" stopColor="#f0c45a" stopOpacity="0.9" />
            <stop offset="1" stopColor="#e5a72c" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* faint golden glow trail behind the runners */}
        <path d="M0 40 Q60 36 140 42 L140 46 Q60 44 0 41 Z" fill="url(#trail)" />
        <g className="trail-sparks">
          <circle cx="24" cy="38" r="3" fill="url(#spark)" />
          <circle cx="52" cy="44" r="4" fill="url(#spark)" />
          <circle cx="78" cy="37" r="3.5" fill="url(#spark)" />
          <circle cx="104" cy="45" r="4.5" fill="url(#spark)" />
          <circle cx="124" cy="40" r="5" fill="url(#spark)" />
        </g>
        <g transform="translate(100 0)" fill="#1f2a40" stroke="#1f2a40" strokeLinecap="round" className="sleigh-team">
          {/* reins */}
          <path d="M98 26 Q140 18 190 21" fill="none" strokeWidth="0.9" />
          {/* sleigh body, runner and Santa */}
          <path d="M44 24 h44 q6 0 9 -9 l5 -2 l-3 14 q-3 12 -16 12 h-31 q-9 0 -8 -15 z" />
          <path d="M38 46 h56 q9 0 12 -7" fill="none" strokeWidth="2.2" />
          <path d="M52 39 v7 M80 39 v7" fill="none" strokeWidth="2" />
          <path d="M58 25 q0 -11 8 -11 q8 0 8 11 z" />
          <circle cx="66" cy="11" r="4" />
          <path d="M62 9 q4 -8 9 -3 l3 3 z" />
          <path d="M46 24 q2 -9 10 -8 q6 1 5 8 z" />
          <Reindeer x={128} />
          <Reindeer x={158} />
          <Reindeer x={188} />
        </g>
      </svg>
    </div>
  )
}

// Everything that sits behind the page, signed in or not.
export function FestiveBackdrop() {
  const reduced = useReducedMotion()
  return (
    <>
      <div className="sky" aria-hidden="true" />
      {!reduced && <SnowCanvas />}
      {!reduced && <Sleigh />}
      <Snowbank still={reduced} />
    </>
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
