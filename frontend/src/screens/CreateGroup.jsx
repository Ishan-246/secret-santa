// SCREEN 3 - Create group (route "/new")

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { createGroup } from '../api.js'

export default function CreateGroup() {
  const [displayName, setDisplayName] = useState('')
  const [name, setName] = useState('')
  const [budget, setBudget] = useState('500')
  const [exchangeDate, setExchangeDate] = useState('2026-12-25')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [made, setMade] = useState(null)
  const [copied, setCopied] = useState(false)

  const inviteUrl = made ? window.location.origin + '/join/' + made.inviteCode : ''

  async function submit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const result = await createGroup({ name, budget, exchangeDate, displayName })
      setMade(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy. Select the link and copy it by hand.')
    }
  }

  if (made) {
    return (
      <>
        <Link className="crumb" to="/">All my groups</Link>
        <p className="eyebrow">Group created</p>
        <h1>Now share the <em>invite</em></h1>
        <p className="lede">Anyone with this link can join and write a wishlist.</p>

        <div className="tag" style={{ marginBottom: 26 }}>
          <div className="tag-label">Invite link</div>
          <p className="code">{inviteUrl}</p>
          <button className="btn" onClick={copy}>
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>

        {error && <div className="notice notice-bad">{error}</div>}

        <Link className="btn btn-go" to={'/groups/' + made.groupId}>
          Go to the group
        </Link>
      </>
    )
  }

  return (
    <>
      <Link className="crumb" to="/">All my groups</Link>
      <p className="eyebrow">New group</p>
      <h1>Set up the <em>exchange</em></h1>
      <p className="lede">You will be the organiser, and a member too.</p>

      {error && <div className="notice notice-bad">{error}</div>}

      <form className="sheet" onSubmit={submit}>
        <div className="field">
          <label htmlFor="displayName">Your display name</label>
          <input
            id="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Harshita"
          />
          <p className="hint">This is the name your friends will see.</p>
        </div>

        <div className="field">
          <label htmlFor="name">Group name</label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Delhi-Pune college gang"
          />
        </div>

        <div className="field">
          <label htmlFor="budget">Budget in rupees</label>
          <input
            id="budget"
            type="number"
            min="1"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="exchangeDate">Exchange date</label>
          <input
            id="exchangeDate"
            type="date"
            value={exchangeDate}
            onChange={(e) => setExchangeDate(e.target.value)}
          />
        </div>

        <hr className="perf" />

        <button className="btn btn-go" type="submit" disabled={saving}>
          {saving ? 'Creating...' : 'Create group'}
        </button>
      </form>
    </>
  )
}
