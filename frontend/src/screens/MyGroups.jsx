// SCREEN 2 - My groups (home, route "/")

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getMyGroups } from '../api.js'

export default function MyGroups() {
  const [groups, setGroups] = useState(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    let live = true
    getMyGroups()
      .then((data) => { if (live) setGroups(data) })
      .catch((e) => { if (live) setError(e.message) })
    return () => { live = false }
  }, [])

  function joinWithCode() {
    const code = window.prompt('Paste the invite code your organiser sent you')
    if (code && code.trim()) navigate('/join/' + code.trim())
  }

  return (
    <>
      <p className="eyebrow">Your groups</p>
      <h1>Who are you <em>gifting</em> this year?</h1>

      <div className="btn-row" style={{ marginBottom: 26 }}>
        <Link className="btn btn-go" to="/new">Create a group</Link>
        <button className="btn" onClick={joinWithCode}>Join with a code</button>
      </div>

      {error && <div className="notice notice-bad">{error}</div>}

      {groups === null && !error && <p className="loading">Loading your groups...</p>}

      {groups !== null && groups.length === 0 && (
        <div className="empty">
          <p style={{ marginTop: 0 }}>No groups yet.</p>
          <p style={{ marginBottom: 0 }}>
            Create one and share the invite link, or join a friend's group with a code.
          </p>
        </div>
      )}

      {groups !== null && groups.length > 0 && (
        <div className="sheet">
          <ul className="roster">
            {groups.map((g) => (
              <li key={g.groupId}>
                <Link to={'/groups/' + g.groupId} style={{ fontWeight: 600 }}>
                  {g.name}
                </Link>
                {g.isOrganiser
                  ? <span className="yes">You organise this</span>
                  : <span className="no">Member</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
