// SCREEN 6 - My match (route "/groups/:id/match")
// Shows only who YOU are gifting. Never anyone else's pairing.

import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getMyMatch } from '../api.js'
import { rupees, prettyDate } from '../format.js'
import { Loading, Notice } from '../art.jsx'

export default function MyMatch() {
  const { id } = useParams()
  const [match, setMatch] = useState(null)
  const [error, setError] = useState('')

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
        <Loading text="Opening your match..." />
      </>
    )
  }

  const { giftee, budget, exchangeDate } = match
  const hasItems = giftee.wishlist && giftee.wishlist.items && giftee.wishlist.items.length > 0
  const hasNote = giftee.wishlist && giftee.wishlist.note && giftee.wishlist.note.trim() !== ''

  return (
    <>
      <Link className="crumb" to={'/groups/' + id}>Back to the group</Link>

      <div className="tag" style={{ marginBottom: 28 }}>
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

      <div className="sheet">
        <h2>Their wishlist</h2>
        {hasItems ? (
          <ul className="wish-list">
            {giftee.wishlist.items.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        ) : (
          <p className="hint" style={{ marginTop: 0 }}>
            They have not added anything yet.
          </p>
        )}

        {hasNote && (
          <>
            <hr className="perf" />
            <div className="fact-k">Their note</div>
            <p style={{ marginTop: 4, marginBottom: 0 }}>{giftee.wishlist.note}</p>
          </>
        )}
      </div>

      <p className="hint">Keep it to yourself. That is the whole point.</p>
    </>
  )
}
