// The full-screen winter night every screen sits in: sky, moon, stars,
// three layers of snowy hills, a cozy village with Santa in a chimney,
// our decorated tree and reindeer, and the sleigh crossing the moon.
// Light comes from the moon at the top right; warm light from windows and bulbs.
// Decoration only: aria-hidden, no pointer events. Motion (parallax, twinkle,
// smoke, sparkles, sleigh) is switched off by prefers-reduced-motion.

import { useEffect, useRef } from 'react'
import { useReducedMotion } from './motion.js'
import { SnowCanvas } from './festive.jsx'
import { SceneChimneySanta, SceneDefs, SceneReindeer, SceneTree } from './art.jsx'

// ---------- small helpers ----------

// A tiny seeded random, so the stars and pines land in the same places every time.
function seeded(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// A smooth hill top as an SVG path, sampled from a function.
function hillPath(top, width, height, step = 20) {
  let d = `M0 ${height} L0 ${top(0).toFixed(1)}`
  for (let x = step; x <= width; x += step) d += ` L${x} ${top(x).toFixed(1)}`
  return d + ` L${width} ${height} Z`
}

function hillLine(top, width, step = 20) {
  let d = `M0 ${top(0).toFixed(1)}`
  for (let x = step; x <= width; x += step) d += ` L${x} ${top(x).toFixed(1)}`
  return d
}

// ---------- stars ----------

function starField(seed, count) {
  const r = seeded(seed)
  return Array.from({ length: count }, () => ({
    x: r() * 1000,
    y: r() * 560,
    s: 0.6 + r() * 1.5,
  }))
}

const STAR_LAYERS = [starField(11, 34), starField(23, 28), starField(37, 22)]
const BRIGHT_STARS = [
  { x: 120, y: 90 }, { x: 330, y: 40 }, { x: 560, y: 120 }, { x: 860, y: 70 }, { x: 70, y: 300 }, { x: 930, y: 260 },
]

function Stars() {
  return (
    <div className="stars layer" style={{ '--depth': 3 }}>
      {STAR_LAYERS.map((layer, i) => (
        <svg key={i} className={'star-layer star-layer-' + i} viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice">
          <g fill="#fff8e7">
            {layer.map((s, j) => <circle key={j} cx={s.x} cy={s.y} r={s.s} />)}
          </g>
        </svg>
      ))}
      <svg className="star-layer star-bright" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="starGlow">
            <stop offset="0" stopColor="#fff6d8" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
          </radialGradient>
        </defs>
        {BRIGHT_STARS.map((s, i) => (
          <g key={i} transform={`translate(${s.x} ${s.y})`}>
            <circle r="9" fill="url(#starGlow)" />
            <path d="M0 -8 Q0.9 -0.9 8 0 Q0.9 0.9 0 8 Q-0.9 0.9 -8 0 Q-0.9 -0.9 0 -8 Z" fill="#fffaf0" />
          </g>
        ))}
      </svg>
    </div>
  )
}

// ---------- moon, with gold sparkles drifting up now and then ----------

const MOON_SPARKS = [
  { x: -18, y: 70, d: 0 }, { x: 22, y: 86, d: 2.2 }, { x: 64, y: 78, d: 4.1 },
  { x: 96, y: 60, d: 6.3 }, { x: 8, y: 40, d: 7.6 }, { x: 110, y: 96, d: 9.4 },
]

function Moon() {
  return (
    <div className="moon-wrap layer" style={{ '--depth': 6 }}>
      <div className="moon-glow" />
      <svg className="moon" viewBox="0 0 100 100">
        <defs>
          <radialGradient id="moonFace" cx="0.62" cy="0.36" r="0.75">
            <stop offset="0" stopColor="#fffbe8" />
            <stop offset="0.6" stopColor="#fbeec0" />
            <stop offset="1" stopColor="#e9d391" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#moonFace)" />
        <g fill="#e2c97f" opacity="0.55">
          <circle cx="36" cy="38" r="9" />
          <circle cx="60" cy="64" r="7" />
          <circle cx="28" cy="66" r="5" />
          <circle cx="64" cy="30" r="4" />
          <circle cx="47" cy="80" r="3.5" />
        </g>
        <g fill="#fffbe8" opacity="0.6">
          <circle cx="34" cy="36" r="3" />
          <circle cx="58" cy="62" r="2.4" />
        </g>
      </svg>
      {MOON_SPARKS.map((s, i) => (
        <i key={i} className="moon-spark" style={{ left: s.x + '%', top: s.y + '%', animationDelay: s.d + 's' }} />
      ))}
    </div>
  )
}

// ---------- Santa's sleigh, crossing in front of the moon every ~40 s ----------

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

function Sleigh() {
  // viewBox: a 100-unit gold trail on the left, then the 220-unit sleigh team
  return (
    <div className="sleigh-fly">
      <svg viewBox="0 0 320 56" className="sleigh-art">
        <defs>
          <linearGradient id="trail" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#f7d774" stopOpacity="0" />
            <stop offset="1" stopColor="#f7d774" stopOpacity="0.7" />
          </linearGradient>
          <radialGradient id="spark">
            <stop offset="0" stopColor="#fff6d6" />
            <stop offset="0.4" stopColor="#f7d774" stopOpacity="0.95" />
            <stop offset="1" stopColor="#d4a017" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* golden glow trail behind the runners */}
        <path d="M0 40 Q60 36 140 42 L140 46 Q60 44 0 41 Z" fill="url(#trail)" />
        <g className="trail-sparks">
          <circle cx="24" cy="38" r="3" fill="url(#spark)" />
          <circle cx="52" cy="44" r="4" fill="url(#spark)" />
          <circle cx="78" cy="37" r="3.5" fill="url(#spark)" />
          <circle cx="104" cy="45" r="4.5" fill="url(#spark)" />
          <circle cx="124" cy="40" r="5" fill="url(#spark)" />
        </g>
        <g transform="translate(100 0)" fill="#0b1030" stroke="#0b1030" strokeLinecap="round">
          <path d="M98 26 Q140 18 190 21" fill="none" strokeWidth="0.9" />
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

// ---------- far hills: forest silhouettes and a distant twinkling village ----------

const farTop = (x) => 150 + 28 * Math.sin(x / 260 + 0.6) + 14 * Math.sin(x / 97 + 1.3)
const nearFarTop = (x) => 214 + 16 * Math.sin(x / 210 + 2.1) + 8 * Math.sin(x / 73)

function pineRow(seed, from, to, top, minH, maxH) {
  const r = seeded(seed)
  let d = ''
  for (let x = from; x < to; x += 8 + r() * 9) {
    if (Math.sin(x / 140 + seed) < -0.55) continue // leave clearings
    const h = minH + r() * (maxH - minH)
    const w = h * 0.34
    const y = top(x) + 5
    d += `M${(x - w).toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${(y - h).toFixed(1)} L${(x + w).toFixed(1)} ${y.toFixed(1)} Z `
  }
  return d
}

const FAR_HILL = hillPath(farTop, 1600, 300)
const FAR_LINE = hillLine(farTop, 1600)
const FAR_PINES = pineRow(5, 0, 1600, farTop, 12, 28)
const NEAR_FAR_HILL = hillPath(nearFarTop, 1600, 300)
const NEAR_FAR_LINE = hillLine(nearFarTop, 1600)
const NEAR_FAR_PINES = pineRow(9, 0, 1600, nearFarTop, 16, 34)

function TinyVillage({ x, y, flip }) {
  // three little houses, just silhouettes and lit windows
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <path d="M0 0 V-14 L9 -22 L18 -14 V0 Z M20 0 V-18 L31 -28 L42 -18 V0 Z M44 0 V-12 L52 -19 L60 -12 V0 Z" fill="#1c2258" />
      <g fill="#ffcf6b">
        <rect x="6" y="-10" width="3" height="3" /><rect x="26" y="-13" width="3.5" height="3.5" />
        <rect x="33" y="-13" width="3.5" height="3.5" /><rect x="50" y="-8" width="3" height="3" />
      </g>
      <g fill="url(#tinyHalo)">
        <circle cx="7.5" cy="-8.5" r="7" /><circle cx="31" cy="-11" r="9" /><circle cx="51.5" cy="-6.5" r="6" />
      </g>
    </g>
  )
}

function FarHills() {
  return (
    <div className="hills-far layer" style={{ '--depth': 10 }}>
      <svg viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="farHillFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b4290" />
            <stop offset="1" stopColor="#2b306e" />
          </linearGradient>
          <linearGradient id="nearFarFill" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#363c86" />
            <stop offset="1" stopColor="#4a51a3" />
          </linearGradient>
          <radialGradient id="tinyHalo">
            <stop offset="0" stopColor="#ffc35a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffc35a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={FAR_PINES} fill="#262c69" />
        <path d={FAR_HILL} fill="url(#farHillFill)" />
        <path d={FAR_LINE} fill="none" stroke="rgba(190,196,255,0.35)" strokeWidth="2" />
        <TinyVillage x={1196} y={farTop(1196) + 8} />
        <TinyVillage x={690} y={farTop(690) + 8} flip />
        <path d={NEAR_FAR_PINES} fill="#232963" />
        <path d={NEAR_FAR_HILL} fill="url(#nearFarFill)" />
        <path d={NEAR_FAR_LINE} fill="none" stroke="rgba(205,210,255,0.4)" strokeWidth="2" />
      </svg>
    </div>
  )
}

// ---------- middle hills: our tree and reindeer on the left, the village on the right ----------

const midTop = (x) => 74 + 20 * Math.sin(x / 150 + 0.4) + 9 * Math.sin(x / 61 + 2)
const MID_HILL = hillPath(midTop, 1000, 200, 10)
const MID_LINE = hillLine(midTop, 1000, 10)

// A pine with a string of lights: three snowy tiers, warm and coloured bulbs.
const PINE_BULBS = ['#ff5a4f', '#ffd36b', '#62e0a0', '#ffd36b', '#ff5a4f', '#8fd0ff']

function LitPine({ x, y, h, twinkle }) {
  const w = h * 0.42
  const tiers = [0, 0.3, 0.58].map((t, i) => {
    const top = y - h + h * t
    const bottom = top + h * (0.42 + i * 0.04)
    const half = w * (0.55 + i * 0.25)
    return { top, bottom, half }
  })
  const bulbs = []
  tiers.forEach((t, i) => {
    for (let k = 0; k < 3 + i; k++) {
      const f = (k + 0.5) / (3 + i)
      bulbs.push({ cx: x - t.half * 0.85 + f * t.half * 1.7, cy: t.bottom - 3 - Math.sin(f * Math.PI) * 3 })
    }
  })
  return (
    <g>
      <rect x={x - h * 0.04} y={y - h * 0.08} width={h * 0.08} height={h * 0.12} fill="#4a3226" />
      {tiers.map((t, i) => (
        <g key={i}>
          <path d={`M${x} ${t.top} L${x + t.half} ${t.bottom} L${x - t.half} ${t.bottom} Z`} fill={['#1f6048', '#1b5640', '#174b38'][i]} />
          {/* moonlit right edge and a cap of snow */}
          <path d={`M${x} ${t.top} L${x + t.half} ${t.bottom} L${x + t.half * 0.55} ${t.bottom} Z`} fill="#2a7558" opacity="0.6" />
          <path d={`M${x - t.half * 0.9} ${t.bottom} Q${x} ${t.bottom - 6} ${x + t.half * 0.9} ${t.bottom} Q${x} ${t.bottom + 2.5} ${x - t.half * 0.9} ${t.bottom} Z`} fill="#eef1ff" />
        </g>
      ))}
      <path d={`M${x} ${y - h - 5} l1.6 3.3 3.6 0.5 -2.6 2.5 0.6 3.6 -3.2 -1.7 -3.2 1.7 0.6 -3.6 -2.6 -2.5 3.6 -0.5 Z`} fill="#f7d774" />
      {bulbs.map((b, i) => (
        <g key={i} className={twinkle && i % 3 === 0 ? 'pine-twinkle' : undefined} style={twinkle ? { animationDelay: (i * 0.37) % 2 + 's' } : undefined}>
          <circle cx={b.cx} cy={b.cy} r="4.2" fill={PINE_BULBS[i % PINE_BULBS.length]} opacity="0.28" />
          <circle cx={b.cx} cy={b.cy} r="1.7" fill={PINE_BULBS[i % PINE_BULBS.length]} />
        </g>
      ))}
    </g>
  )
}

// a snowy roof: dark tiles, a thick white snow layer, shaded on the slope away from the moon
function Roof({ left, peakX, peakY, right, eave }) {
  const drips = []
  const n = Math.round((right - left) / 10)
  for (let i = 0; i <= n; i++) {
    const x = right - ((right - left) * i) / n
    drips.push(`Q${(x + (right - left) / n / 2).toFixed(1)} ${eave + (i % 2 ? 7 : 4)} ${x.toFixed(1)} ${eave + 2}`)
  }
  return (
    <g>
      <path d={`M${left} ${eave} L${peakX} ${peakY} L${right} ${eave} Z`} fill="#3a2d46" />
      <path d={`M${left - 3} ${eave + 2} L${peakX} ${peakY - 3} L${right + 3} ${eave + 2} ${drips.join(' ')} Z`} fill="#f4f5ff" />
      <path d={`M${left - 3} ${eave + 2} L${peakX} ${peakY - 3} L${peakX} ${eave + 4} Z`} fill="#cfd4f5" opacity="0.7" />
    </g>
  )
}

function WarmWindow({ x, y, w = 18, h = 20 }) {
  return (
    <g>
      <circle cx={x + w / 2} cy={y + h / 2} r={w * 1.3} fill="url(#warmHalo)" />
      <rect x={x} y={y} width={w} height={h} rx="2" fill="url(#winGlow)" stroke="#3d2417" strokeWidth="1.4" />
      <path d={`M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}`} stroke="#5a3b20" strokeWidth="1.5" />
    </g>
  )
}

function Chimney({ x, y, smoke }) {
  return (
    <g>
      <rect x={x} y={y} width="12" height="30" fill="#6b3530" />
      <rect x={x - 2} y={y - 4} width="16" height="6" rx="1.5" fill="#7e3f38" />
      <path d={`M${x - 3} ${y - 3} q9 -6 18 0 v2 h-18 z`} fill="#f4f5ff" />
      {smoke && (
        <g className="smoke" fill="#d9dcf5">
          <circle cx={x + 6} cy={y - 10} r="4" />
          <circle cx={x + 6} cy={y - 10} r="4" />
          <circle cx={x + 6} cy={y - 10} r="4" />
        </g>
      )}
    </g>
  )
}

function Village() {
  return (
    <svg className="prop-village" viewBox="0 0 420 260">
      <defs>
        <SceneDefs />
        <linearGradient id="winGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffeab0" />
          <stop offset="1" stopColor="#ffb347" />
        </linearGradient>
        <radialGradient id="warmHalo">
          <stop offset="0" stopColor="#ffc15c" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffc15c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="villageSnow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9ecff" />
          <stop offset="1" stopColor="#aab2e4" />
        </linearGradient>
      </defs>

      <LitPine x={398} y={222} h={120} twinkle />
      <LitPine x={10} y={226} h={70} />

      {/* right cottage */}
      <Chimney x={328} y={128} smoke />
      <rect x="278" y="170" width="72" height="56" fill="#35594f" />
      <rect x="338" y="170" width="12" height="56" fill="#41695e" />
      <Roof left={270} peakX={314} peakY={132} right={358} eave={172} />
      <WarmWindow x={290} y={184} />
      <WarmWindow x={318} y={184} />

      {/* left cottage */}
      <Chimney x={70} y={112} smoke />
      <rect x="22" y="160" width="76" height="66" fill="#47538a" />
      <rect x="86" y="160" width="12" height="66" fill="#56639f" />
      <Roof left={14} peakX={60} peakY={122} right={106} eave={162} />
      <WarmWindow x={30} y={176} />
      <WarmWindow x={66} y={176} />
      <rect x="51" y="202" width="14" height="24" rx="2" fill="#5b3324" />

      {/* the big house, with Santa waving from its chimney */}
      <g transform="translate(52 39.4) scale(0.42)">
        <SceneChimneySanta />
      </g>
      <rect x="124" y="148" width="124" height="78" fill="#7d3b37" />
      <rect x="232" y="148" width="16" height="78" fill="#934843" />
      <Roof left={112} peakX={185} peakY={96} right={258} eave={150} />
      <circle cx="185" cy="131" r="12" fill="url(#warmHalo)" />
      <circle cx="185" cy="131" r="6.5" fill="url(#winGlow)" stroke="#3d2417" strokeWidth="1.3" />
      <WarmWindow x={136} y={164} w={22} h={24} />
      <WarmWindow x={212} y={164} w={22} h={24} />
      <path d="M174 226 V196 q12 -12 24 0 V226 Z" fill="#552a1f" />
      <circle cx="186" cy="204" r="6.5" fill="none" stroke="#1f7a52" strokeWidth="3.4" />
      <path d="M183 210 l3 -2.5 3 2.5 -3 3 z" fill="#d2302a" />
      {/* a string of lights along the eave */}
      {[120, 132, 144, 156, 168, 180, 192, 204, 216, 228, 240, 252].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={156 + (i % 2) * 2} r="4" fill={PINE_BULBS[i % PINE_BULBS.length]} opacity="0.3" />
          <circle cx={x} cy={156 + (i % 2) * 2} r="1.8" fill={PINE_BULBS[i % PINE_BULBS.length]} />
        </g>
      ))}

      {/* lamp post */}
      <circle cx="263" cy="178" r="22" fill="url(#warmHalo)" />
      <rect x="261.5" y="180" width="3" height="46" fill="#232045" />
      <path d="M257 172 h12 l-2 9 h-8 z" fill="#ffe7a3" stroke="#232045" strokeWidth="1.4" />
      <path d="M255 172 h16 l-8 -6 z" fill="#232045" />

      {/* snow in front, with warm light spilling onto it */}
      <path d="M0 232 Q70 212 150 222 Q240 232 300 218 Q370 206 420 214 V260 H0 Z" fill="url(#villageSnow)" />
      <path d="M0 232 Q70 212 150 222 Q240 232 300 218 Q370 206 420 214" fill="none" stroke="#ffffff" strokeWidth="2.5" opacity="0.8" />
      <ellipse cx="186" cy="232" rx="30" ry="5" fill="#ffc15c" opacity="0.18" />
      <ellipse cx="62" cy="234" rx="26" ry="4" fill="#ffc15c" opacity="0.15" />
      <ellipse cx="318" cy="226" rx="24" ry="4" fill="#ffc15c" opacity="0.15" />
    </svg>
  )
}

// our decorated tree with its presents, and the reindeer, standing in the snow
function TreeAndReindeer() {
  return (
    <svg className="prop-tree" viewBox="0 28 300 226">
      <defs>
        <SceneDefs />
        <radialGradient id="treeHalo">
          <stop offset="0" stopColor="#ffd36b" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffd36b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="70" cy="150" rx="90" ry="110" fill="url(#treeHalo)" />
      <path d="M0 236 Q80 224 160 232 Q230 238 300 228 V254 H0 Z" fill="#dfe3fb" />
      <ellipse cx="68" cy="240" rx="62" ry="6" fill="#9aa2d8" opacity="0.6" />
      <ellipse cx="230" cy="248" rx="58" ry="5" fill="#9aa2d8" opacity="0.6" />
      <SceneTree />
      <SceneReindeer />
    </svg>
  )
}

function MidHills() {
  return (
    <div className="hills-mid layer" style={{ '--depth': 18 }}>
      <svg className="mid-ground" viewBox="0 0 1000 200" preserveAspectRatio="none">
        <defs>
          <linearGradient id="midFill" x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0" stopColor="#40479a" />
            <stop offset="1" stopColor="#5a61b6" />
          </linearGradient>
        </defs>
        <path d={MID_HILL} fill="url(#midFill)" />
        <path d={MID_LINE} fill="none" stroke="rgba(225,228,255,0.55)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <TreeAndReindeer />
      <Village />
    </div>
  )
}

// ---------- the snowbank right at the front ----------

const GLINTS = [
  { l: 9, b: 46, d: 0 }, { l: 22, b: 30, d: 1.3 }, { l: 37, b: 52, d: 2.1 },
  { l: 51, b: 34, d: 0.6 }, { l: 64, b: 48, d: 2.8 }, { l: 78, b: 28, d: 1.8 }, { l: 90, b: 40, d: 3.4 },
]

function Snowman() {
  return (
    <svg className="bank-snowman" viewBox="0 0 48 64">
      <ellipse cx="24" cy="60" rx="17" ry="3" fill="#8d95d0" />
      <circle cx="24" cy="46" r="14" fill="#f4f5ff" stroke="rgba(30,35,90,0.35)" strokeWidth="1.2" />
      <path d="M12 40 a14 14 0 0 0 10 19" fill="none" stroke="#c4c9ee" strokeWidth="4" opacity="0.8" />
      <circle cx="24" cy="24" r="10" fill="#f4f5ff" stroke="rgba(30,35,90,0.35)" strokeWidth="1.2" />
      <path d="M14 30 q10 5 20 0 l1 4 q-11 5 -22 0 z" fill="#c8262c" />
      <path d="M30 31 l4 9 l-4 0 z" fill="#c8262c" />
      <circle cx="20.5" cy="21" r="1.4" fill="#2a1d18" />
      <circle cx="27.5" cy="21" r="1.4" fill="#2a1d18" />
      <path d="M24 24 l7 1.6 l-7 1.2 z" fill="#e8892c" />
      <circle cx="24" cy="42" r="1.3" fill="#2a1d18" />
      <circle cx="24" cy="48" r="1.3" fill="#2a1d18" />
      <path d="M16 13 h16 v2 h-16 z M18.5 4 h11 v9 h-11 z" fill="#2a1d18" />
      <rect x="18.5" y="10" width="11" height="2" fill="#d4a017" />
      <path d="M11 42 l-9 -8 M37 42 l9 -8" stroke="#6b4a33" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function Snowbank({ still }) {
  return (
    <div className="snowbank layer" style={{ '--depth': 28 }}>
      <svg className="bank-hills" viewBox="0 0 1200 160" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bank-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f3f5ff" />
            <stop offset="1" stopColor="#cdd3f3" />
          </linearGradient>
        </defs>
        <path d="M0 64 C80 30 170 28 260 52 S430 82 540 46 S760 14 880 44 S1080 70 1200 40 V160 H0 Z" fill="#8790d0" />
        <path d="M0 88 C120 58 220 64 330 84 S520 104 640 76 S860 50 980 72 S1140 96 1200 76 V160 H0 Z" fill="#b0b8e8" />
        <path d="M0 112 C110 92 230 100 350 110 S560 124 690 104 S920 86 1040 102 S1170 116 1200 108 V160 H0 Z" fill="url(#bank-front)" />
        <path d="M0 64 C80 30 170 28 260 52 S430 82 540 46 S760 14 880 44 S1080 70 1200 40" fill="none" stroke="rgba(230,233,255,0.6)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <path d="M0 88 C120 58 220 64 330 84 S520 104 640 76 S860 50 980 72 S1140 96 1200 76" fill="none" stroke="rgba(245,246,255,0.75)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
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
    </div>
  )
}

// ---------- parallax: layers drift a few pixels with the mouse or a tilt ----------

function useParallax(ref, enabled) {
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let tx = 0
    let ty = 0
    let x = 0
    let y = 0
    let raf = 0

    function tick() {
      x += (tx - x) * 0.08
      y += (ty - y) * 0.08
      el.style.setProperty('--px', x.toFixed(3))
      el.style.setProperty('--py', y.toFixed(3))
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0
    }
    function aim(nx, ny) {
      tx = Math.max(-1, Math.min(1, nx))
      ty = Math.max(-1, Math.min(1, ny))
      if (!raf) raf = requestAnimationFrame(tick)
    }
    function onPointer(e) {
      if (e.pointerType !== 'mouse') return
      aim((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
    }
    // phones that report tilt without asking (Android); iOS needs a permission prompt, so it stays still
    let base = null
    function onTilt(e) {
      if (e.gamma == null || e.beta == null) return
      if (!base) base = { g: e.gamma, b: e.beta }
      aim((e.gamma - base.g) / 25, (e.beta - base.b) / 25)
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('deviceorientation', onTilt, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('deviceorientation', onTilt)
    }
  }, [ref, enabled])
}

export function WinterScene() {
  const reduced = useReducedMotion()
  const ref = useRef(null)
  useParallax(ref, !reduced)
  return (
    <div className={'scene' + (reduced ? ' scene-still' : '')} ref={ref} aria-hidden="true">
      <Stars />
      <Moon />
      {!reduced && <Sleigh />}
      <FarHills />
      <MidHills />
      <Snowbank still={reduced} />
    </div>
  )
}

// Everything that sits behind the page, signed in or not: the scene, then the falling snow.
export function FestiveBackdrop() {
  const reduced = useReducedMotion()
  return (
    <>
      <WinterScene />
      {!reduced && <SnowCanvas />}
    </>
  )
}
