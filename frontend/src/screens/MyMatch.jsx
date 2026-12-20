// SCREEN 6 - My match (route "/groups/:id/match")
// Shows only who YOU are gifting. Never anyone else's pairing.

import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getMyMatch, getMatchVoice } from '../api.js'
import { rupees, prettyDate } from '../format.js'
import { Confetti, GiftBox, Loading, Notice } from '../art.jsx'
import Countdown from '../Countdown.jsx'
import { FEATURES } from '../config.js'
import { playChime } from '../sound.js'
import { useReducedMotion } from '../motion.js'

// Gift-open timeline (ms): wiggle, swirl up, lid pops at the peak, settle.
const POP_AT = 1050
const SETTLED_AT = 1500

export default function MyMatch() {
  const { id } = useParams()
  const [match, setMatch] = useState(null)
  const [error, setError] = useState('')
  const [opened, setOpened] = useState(false)
  const [phase, setPhase] = useState('shut') // shut | opening | done
  const reduced = useReducedMotion()
  const timers = useRef([])
  const [voice, setVoice] = useState('idle') // idle | loading | playing | error
  const [voiceError, setVoiceError] = useState('')
  const audioRef = useRef(null) // kept, so a second tap replays without another request

  async function hearMatch() {
    setVoiceError('')
    try {
      if (!audioRef.current) {
        setVoice('loading')
        const { contentType, audioBase64 } = await getMatchVoice(id)
        const audio = new Audio(`data:${contentType};base64,${audioBase64}`)
        audio.onended = () => setVoice('idle')
        audioRef.current = audio
      }
      audioRef.current.currentTime = 0
      await audioRef.current.play()
      setVoice('playing')
    } catch (err) {
      setVoice('error')
      setVoiceError(err.message || 'Could not play the voice. Please try again.')
    }
  }

  // stop the voice if the person leaves the screen
  useEffect(() => () => audioRef.current?.pause(), [])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  function openPresent() {
    if (phase !== 'shut') return
    if (reduced) {
      // no spinning: a gentle fade-open, chime straight away
      playChime(0)
      setOpened(true)
      setPhase('done')
      return
    }
    // scheduled from the click so the sound is allowed, and lands on the lid pop
    playChime(POP_AT / 1000)
    setPhase('opening')
    timers.current.push(
      setTimeout(() => setOpened(true), POP_AT),
      setTimeout(() => setPhase('done'), SETTLED_AT),
    )
  }

  useEffect(() => {
    let live = true
    getMyMatch(id)
      .then((data) => { if (live) setMatch(data) })
      .catch((err) => { if (live) setError(err.message) })
    return () => { live = false }
  }, [id])

  if (error) {
    return (
      <>
        <Link className="crumb" to={'/groups/' + id}>Back to the group</Link>
        <Notice>{error}</Notice>
      </>
    )
  }

  if (!match) {
    return (
      <>
        <Link className="crumb" to={'/groups/' + id}>Back to the group</Link>
        <Loading text="Checking the list twice..." />
      </>
    )
  }

  const { giftee, budget, exchangeDate } = match
  const wishlist = giftee.wishlist || {}
  const hasItems = Array.isArray(wishlist.items) && wishlist.items.length > 0
  const hasNote = wishlist.note && wishlist.note.trim() !== ''
  const showExtras = FEATURES.giftIdeas || FEATURES.hearMatch

  return (
    <>
      <Link className="crumb" to={'/groups/' + id}>Back to the group</Link>

      <div className="reveal">
        <button
          className={'giftbox ' + phase + (opened ? ' open' : '')}
          type="button"
          onClick={openPresent}
          disabled={phase !== 'shut'}
          aria-label={opened ? 'Present opened' : 'Open your present to see who you are gifting'}
        >
          <GiftBox />
          {phase === 'opening' && (
            <span className="sparkle-ring" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--i': i }} />)}
            </span>
          )}
        </button>
        {/* gold sparkles drifting up around the present */}
        <span className="gift-sparkles" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <i key={i} style={{ '--i': i }} />)}
        </span>
        {opened && <Confetti />}
        {!opened && <p className={'reveal-tap' + (phase === 'opening' ? ' hush' : '')}>Tap the box to see who you are gifting</p>}
      </div>

      {opened && (
        <div className="revealed">
          <div className="tag tag-reveal" style={{ marginBottom: 24 }}>
            <div className="tag-label">You are gifting</div>
            <p className="giftee">{giftee.displayName}</p>
            <div className="facts">
              <div>
                <div className="fact-k">Budget</div>
                <div className="fact-v">{rupees(budget)}</div>
              </div>
              <div>
                <div className="fact-k">Exchange</div>
                <div className="fact-v">{prettyDate(exchangeDate)}</div>
              </div>
            </div>
          </div>

          <Countdown exchangeDate={exchangeDate} />

          <div className="sheet">
            <h2>What they are hoping for</h2>
            {hasItems ? (
              <ul className="wish-list">
                {wishlist.items.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            ) : (
              <p className="hint" style={{ marginTop: 0 }}>
                Nothing on their list yet. You are on your own, good luck.
              </p>
            )}

            {hasNote && (
              <>
                <hr className="perf" />
                <div className="fact-k">Their note</div>
                <p style={{ marginTop: 4, marginBottom: 0 }}>{wishlist.note}</p>
              </>
            )}

            {showExtras && (
              <div className="extras">
                <p className="extras-title">A bit of help</p>
                <div className="btn-row">
                  {FEATURES.giftIdeas && (
                    <button className="btn" type="button">🎁 Gift ideas</button>
                  )}
                  {FEATURES.hearMatch && (
                    <button
                      className="btn"
                      type="button"
                      onClick={hearMatch}
                      disabled={voice === 'loading' || voice === 'playing'}
                      aria-busy={voice === 'loading'}
                    >
                      {voice === 'loading' && "Warming up Santa's voice..."}
                      {voice === 'playing' && '🔊 Playing...'}
                      {(voice === 'idle' || voice === 'error') && '🔊 Hear your match'}
                    </button>
                  )}
                </div>
                {voiceError && (
                  <p className="hint" role="alert" style={{ marginBottom: 0 }}>{voiceError}</p>
                )}
              </div>
            )}
          </div>

          <p className="hint">Keep it to yourself. That is the whole point.</p>
        </div>
      )}
    </>
  )
}
