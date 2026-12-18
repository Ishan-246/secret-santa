// SCREEN 4 - Join (route "/join/:code")

import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { joinGroup } from '../api.js'

export default function Join() {
  const { code } = useParams()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState('')
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    setJoining(true)
    try {
      const { groupId } = await joinGroup({ inviteCode: code, displayName })
      navigate('/groups/' + groupId)
    } catch (err) {
      setError(err.message)
    } finally {
      setJoining(false)
    }
  }

  return (
    <>
      <Link className="crumb" to="/">All my groups</Link>
      <p className="eyebrow">You are invited</p>
      <h1>Join the <em>gift exchange</em></h1>
      <p className="lede">
        Pick the name your friends will recognise, then join. You can write your
        wishlist on the next screen.
      </p>

      {error && <div className="notice notice-bad">{error}</div>}

      <form className="sheet" onSubmit={submit}>
        <div className="field">
          <label htmlFor="joinName">Your display name</label>
          <input
            id="joinName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Harshita"
          />
        </div>

        <p className="hint" style={{ marginBottom: 14 }}>
          Invite code: <span className="code" style={{ fontSize: '0.95rem' }}>{code}</span>
        </p>

        <button className="btn btn-go" type="submit" disabled={joining}>
          {joining ? 'Joining...' : 'Join this group'}
        </button>
      </form>
    </>
  )
}
