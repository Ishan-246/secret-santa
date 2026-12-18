// SCREEN 4 - Join (route "/join/:code")
// LIVE: calls POST /join on the real API.

import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { joinGroup } from '../api.js'
import { Notice } from '../art.jsx'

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

      {error && <Notice>{error}</Notice>}

      <form className="sheet" onSubmit={submit}>
        <div className="field">
          <label htmlFor="joinName">Your display name</label>
          <input
            id="joinName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Harshita"
            autoComplete="off"
          />
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label>Invite code</label>
          <p className="code" style={{ marginBottom: 0 }}>{code}</p>
        </div>

        <hr className="perf" />

        <button className="btn btn-go" type="submit" disabled={joining || !displayName.trim()}>
          {joining ? 'Joining...' : 'Join this group'}
        </button>
      </form>
    </>
  )
}
