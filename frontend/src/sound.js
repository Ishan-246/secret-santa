// Background music and the gift-open chime.
// Music: one looping <audio> at 30%, off by default (browsers block autoplay),
// the choice kept in localStorage. Chime: made with the Web Audio API, so
// there is no sound file or licence to worry about.

const MUSIC_SRC = '/music.mp3'
const MUSIC_VOLUME = 0.3
const DUCK_VOLUME = 0.06
const STORE_KEY = 'ss-music'

let audio = null
let fadeTimer = null
let duckUntil = 0

function musicEl() {
  if (!audio) {
    audio = new Audio(MUSIC_SRC)
    audio.loop = true
    audio.preload = 'none'
    audio.volume = MUSIC_VOLUME
  }
  return audio
}

export function musicWanted() {
  try { return localStorage.getItem(STORE_KEY) === 'on' } catch { return false }
}

export function rememberMusic(on) {
  try { localStorage.setItem(STORE_KEY, on ? 'on' : 'off') } catch { /* private mode */ }
}

// Resolves true if it is playing, false if the browser refused (no gesture yet).
export async function startMusic() {
  const el = musicEl()
  el.volume = Date.now() < duckUntil ? DUCK_VOLUME : MUSIC_VOLUME
  try {
    await el.play()
    return true
  } catch {
    return false
  }
}

export function stopMusic() {
  if (audio) audio.pause()
}

// Slide the volume to `target` over `ms`. Some phones (iOS) ignore volume; that is fine.
function fadeTo(target, ms) {
  if (!audio) return
  clearInterval(fadeTimer)
  const from = audio.volume
  const steps = Math.max(1, Math.round(ms / 30))
  let i = 0
  fadeTimer = setInterval(() => {
    i += 1
    audio.volume = Math.min(1, Math.max(0, from + ((target - from) * i) / steps))
    if (i >= steps) clearInterval(fadeTimer)
  }, 30)
}

// Quieten the music for a moment (while the chime plays), then bring it back.
function duckMusic(startInMs, holdMs) {
  duckUntil = Date.now() + startInMs + holdMs
  if (!audio || audio.paused) return
  setTimeout(() => fadeTo(DUCK_VOLUME, 120), startInMs)
  setTimeout(() => { if (!audio.paused) fadeTo(MUSIC_VOLUME, 600) }, startInMs + holdMs)
}

let ctx = null

// A short sparkly bell run, going up. `delay` is in seconds, so it can be
// scheduled from the click (which unlocks audio) to land on the lid pop.
export function playChime(delay = 0) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    if (!ctx) ctx = new AC()
    if (ctx.state === 'suspended') ctx.resume()

    const start = ctx.currentTime + delay
    const master = ctx.createGain()
    master.gain.value = 0.5
    master.connect(ctx.destination)

    // C6 E6 G6 C7 E7, then a high shimmer
    const notes = [1046.5, 1318.5, 1568, 2093, 2637]
    notes.forEach((freq, i) => bell(freq, start + i * 0.075, 0.9 - i * 0.08, master, 0.22))
    ;[3136, 3951, 4186].forEach((freq, i) => bell(freq, start + 0.42 + i * 0.05, 0.5, master, 0.06))

    duckMusic(delay * 1000, 1500)
  } catch {
    // sound is a nice-to-have; never break the reveal over it
  }
}

// One bell strike: a sine with two inharmonic overtones and a fast decay.
function bell(freq, at, length, out, level) {
  const partials = [
    { ratio: 1, gain: 1, decay: length },
    { ratio: 2.76, gain: 0.35, decay: length * 0.55 },
    { ratio: 5.4, gain: 0.12, decay: length * 0.3 },
  ]
  for (const p of partials) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq * p.ratio
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(level * p.gain, at + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, at + p.decay)
    osc.connect(g)
    g.connect(out)
    osc.start(at)
    osc.stop(at + p.decay + 0.05)
  }
}
