// Festive layer: canvas snow, a snowbank, icicles under the header,
// a sleigh that crosses now and then, and the music toggle.
// Everything here is decoration: aria-hidden, no pointer events, and
// switched off by prefers-reduced-motion (except the music toggle).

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

// Three sizes. The big ones are soft (blurred, close to the eye) and the
// tiny far ones are faint, which gives the depth.
const KINDS = [
  { r: 1.6, blur: false, alpha: 0.55, speed: [16, 26], sway: 10, weight: 0.45 },
  { r: 2.8, blur: false, alpha: 0.9, speed: [26, 42], sway: 18, weight: 0.35 },
  { r: 5.5, blur: true, alpha: 0.75, speed: [42, 62], sway: 26, weight: 0.2 },
]

function makeSprite(kind, dpr) {
  const pad = kind.blur ? kind.r * 1.6 : 3
  const size = Math.ceil((kind.r + pad) * 2 * dpr)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const mid = size / 2
  const r = kind.r * dpr
  if (kind.blur) {
    const grad = g.createRadialGradient(mid, mid, 0, mid, mid, r + pad * dpr)
    // soft all the way through (a bright core fading into a pale blue haze), no hard rim
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.3, 'rgba(240,246,252,0.95)')
    grad.addColorStop(0.65, 'rgba(196,216,236,0.5)')
    grad.addColorStop(1, 'rgba(196,216,236,0)')
    g.fillStyle = grad
    g.beginPath()
    g.arc(mid, mid, r + pad * dpr, 0, Math.PI * 2)
    g.fill()
  } else {
    // a soft blue-grey rim so white flakes still show on the cream page
    g.fillStyle = 'rgba(96,126,160,0.35)'
    g.beginPath()
    g.arc(mid, mid + 0.6 * dpr, r + 1.1 * dpr, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.arc(mid, mid, r, 0, Math.PI * 2)
    g.fill()
  }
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
  const kind = rising ? Math.floor(Math.random() * 2) : pickKind()
  const k = KINDS[kind]
  return {
    kind,
    rising,
    x: Math.random() * w,
    y: scatter ? Math.random() * h : rising ? h + 10 : -10,
    vy: rising ? -rand(10, 22) : rand(k.speed[0], k.speed[1]),
    sway: k.sway * rand(0.6, 1.2),
    swaySpeed: rand(0.4, 1.1),
    phase: Math.random() * Math.PI * 2,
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
      sprites = KINDS.map((k) => makeSprite(k, dpr))
      const count = mobile ? 45 : w < 1000 ? 80 : 120
      while (flakes.length < count) flakes.push(newFlake(w, h, true))
      flakes.length = count
    }

    function frame(now) {
      raf = requestAnimationFrame(frame)
      const dt = Math.min((now - (last || now)) / 1000, 0.05) // cap jumps after a stall
      last = now
      t += dt
      g.clearRect(0, 0, canvas.width, canvas.height)
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.y += f.vy * dt
        if (f.y > h + 12 || f.y < -12) {
          flakes[i] = newFlake(w, h, false)
          continue
        }
        const k = KINDS[f.kind]
        const x = f.x + Math.sin(t * f.swaySpeed + f.phase) * f.sway
        // rising flakes fade out as they climb
        const a = f.rising ? k.alpha * Math.min(1, Math.max(0, (f.y / h) * 1.4)) : k.alpha
        const s = sprites[f.kind]
        g.globalAlpha = a
        g.drawImage(s, x * dpr - s.width / 2, f.y * dpr - s.height / 2)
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

export function Snowbank() {
  return (
    <svg className="snowbank" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M0 46 C90 26 170 30 250 42 S420 60 520 40 S720 18 820 36 S1010 58 1100 38 S1180 30 1200 34 V90 H0 Z"
        fill="#e4eef6"
      />
      <path
        d="M0 60 C110 42 200 50 300 58 S480 70 590 54 S790 38 900 52 S1090 70 1200 52 V90 H0 Z"
        fill="#ffffff"
      />
      <path
        d="M0 60 C110 42 200 50 300 58 S480 70 590 54 S790 38 900 52 S1090 70 1200 52"
        fill="none"
        stroke="rgba(120,150,180,0.28)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

// ---------- icicles and melting snow under the header lights ----------

const DRIPS = [
  { left: 96 * 1 + 40, delay: 0, dur: 6.5 },
  { left: 96 * 3 + 70, delay: 2.4, dur: 8 },
  { left: 96 * 6 + 18, delay: 4.1, dur: 7 },
  { left: 96 * 9 + 40, delay: 1.2, dur: 9 },
  { left: 96 * 12 + 70, delay: 5.3, dur: 7.5 },
]

export function Icicles() {
  return (
    <div className="icicles" aria-hidden="true">
      <svg width="100%" height="26">
        <defs>
          <pattern id="icicle-row" width="96" height="26" patternUnits="userSpaceOnUse">
            {/* a lumpy band of snow along the edge */}
            <path d="M0 0 H96 V4 Q84 8 72 5 Q60 2 48 6 Q36 9 24 5 Q12 2 0 5 Z" fill="#ffffff" />
            {/* icicles of different lengths */}
            <path d="M10 4 L13 15 L16 4 Z" fill="#e3f0fa" stroke="rgba(120,160,195,0.5)" strokeWidth="0.8" />
            <path d="M37 5 L40 23 L44 5 Z" fill="#e3f0fa" stroke="rgba(120,160,195,0.5)" strokeWidth="0.8" />
            <path d="M54 5 L56 11 L58 5 Z" fill="#e3f0fa" stroke="rgba(120,160,195,0.5)" strokeWidth="0.8" />
            <path d="M66 4 L70 20 L74 4 Z" fill="#e3f0fa" stroke="rgba(120,160,195,0.5)" strokeWidth="0.8" />
            <path d="M84 5 L86 13 L88 5 Z" fill="#e3f0fa" stroke="rgba(120,160,195,0.5)" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="100%" height="26" fill="url(#icicle-row)" />
      </svg>
      {DRIPS.map((d) => (
        <i
          key={d.left}
          className="drip"
          style={{ left: d.left - 2 + 'px', animationDelay: d.delay + 's', animationDuration: d.dur + 's' }}
        />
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
  return (
    <div className="sleigh-fly" aria-hidden="true">
      <svg viewBox="0 0 220 56" className="sleigh-art">
        <g fill="#2b3a55" stroke="#2b3a55" strokeLinecap="round">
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
      {!reduced && <SnowCanvas />}
      {!reduced && <Sleigh />}
      <Snowbank />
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
