// SCREEN 2 - My groups (home, route "/")

import { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { getMyGroups, getGroup } from '../api.js'
import { inviteCodeFrom, rupees, prettyDate } from '../format.js'
import { EmptyGift, Loading, Notice } from '../art.jsx'

export default function MyGroups() {
  const [groups, setGroups] = useState(null)
  const [error, setError] = useState('')
  const [showJoin, setShowJoin] = useState(false)
  const [joinValue, setJoinValue] = useState('')
  const [toast, setToast] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  // a message handed over from another screen, e.g. after deleting a group
  useEffect(() => {
    if (location.state?.toast) {
      setToast(location.state.toast)
      window.history.replaceState({}, '')
      const t = setTimeout(() => setToast(''), 3200)
      return () => clearTimeout(t)
    }
  }, [location.state])

  useEffect(() => {
    let live = true

    getMyGroups()
      .then(async (list) => {
        if (!live) return
        setGroups(list)
        // GET /groups only sends the name, so fetch each group's details to
        // fill in budget, date, members and status. Runs in parallel.
        const filled = await Promise.all(
          list.map(async (g) => {
            if (g.status && g.budget !== undefined) return g
            try {
              const d = await getGroup(g.groupId)
              return {
                ...g,
                budget: d.budget,
                exchangeDate: d.exchangeDate,
                status: d.status,
                memberCount: Array.isArray(d.members) ? d.members.length : undefined,
              }
            } catch {
              return g
            }
          })
        )
        if (live) setGroups(filled)
      })
      .catch((e) => { if (live) setError(e.message) })

    return () => { live = false }
  }, [])

  function submitJoin(e) {
    e.preventDefault()
    const code = inviteCodeFrom(joinValue)
    if (code) navigate('/join/' + code)
  }

  return (
    <>
      {toast && <div className="toast">{toast}</div>}

      <p className="eyebrow">Your groups</p>
      <h1>Who are you <em>gifting</em> this year?</h1>

      <div className="btn-row" style={{ marginBottom: 24 }}>
        <Link className="btn btn-go" to="/new">Create a group</Link>
        <button className="btn" type="button" onClick={() => setShowJoin((v) => !v)}>
          Join with a code
        </button>
      </div>

      {showJoin && (
        <form className="sheet" onSubmit={submitJoin}>
          <div className="field" style={{ marginBottom: 14 }}>
            <label htmlFor="joinCode">Invite link or code</label>
            <input
              id="joinCode"
              value={joinValue}
              onChange={(e) => setJoinValue(e.target.value)}
              placeholder="Paste invite link or code"
              autoComplete="off"
              autoFocus
            />
            <p className="hint">Either the whole link your organiser sent, or just the code.</p>
          </div>
          <button className="btn btn-go" type="submit" disabled={!inviteCodeFrom(joinValue)}>
            Go to this group
          </button>
        </form>
      )}

      {error && <Notice>{error}</Notice>}

      {groups === null && !error && <Loading text="Checking the nice list..." />}

      {groups !== null && groups.length === 0 && (
        <EmptyGift title="Your sack is empty">
          <p>Start a group and send one link, or paste a friend's invite above.</p>
        </EmptyGift>
      )}

      {groups !== null && groups.length > 0 && (
        <div className="rise">
          {groups.map((g) => (
            <Link className="gcard" key={g.groupId} to={'/groups/' + g.groupId}>
              <div className="gcard-top">
                <span className="gcard-name">{g.name}</span>
                <span className={'badge ' + (g.status === 'drawn' ? 'badge-drawn' : 'badge-waiting')}>
                  {g.status === 'drawn' ? 'Drawn' : 'Waiting'}
                </span>
              </div>

              <div className="gcard-meta">
                {g.budget !== undefined && (
                  <span>
                    <span className="fact-k">Budget</span>
                    <span className="fact-v" style={{ display: 'block' }}>{rupees(g.budget)}</span>
                  </span>
                )}
                {g.memberCount !== undefined && (
                  <span>
                    <span className="fact-k">Elves</span>
                    <span className="fact-v" style={{ display: 'block' }}>{g.memberCount}</span>
                  </span>
                )}
                {g.exchangeDate && (
                  <span>
                    <span className="fact-k">Exchange</span>
                    <span className="fact-v" style={{ display: 'block' }}>{prettyDate(g.exchangeDate)}</span>
                  </span>
                )}
                {g.isOrganiser && (
                  <span style={{ alignSelf: 'center' }}>
                    <span className="badge badge-host">You organise</span>
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
