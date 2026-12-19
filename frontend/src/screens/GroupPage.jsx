// SCREEN 5 - Group page (route "/groups/:id")
// Everyone sees: the facts, the members, their own wishlist editor.
// The organiser also sees: off-limits pairs and the Draw button.

import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getGroup, saveWishlist, addExclusion, runDraw } from '../api.js'
import { rupees, prettyDate } from '../format.js'
import { Loading, Notice } from '../art.jsx'

export default function GroupPage() {
  const { id } = useParams()

  const [group, setGroup] = useState(null)
  const [error, setError] = useState('')

  const [items, setItems] = useState('')
  const [note, setNote] = useState('')
  const [wishSaving, setWishSaving] = useState(false)
  const [wishSaved, setWishSaved] = useState(false)
  const [wishError, setWishError] = useState('')

  const [pairA, setPairA] = useState('')
  const [pairB, setPairB] = useState('')
  const [pairError, setPairError] = useState('')
  const [pairSaving, setPairSaving] = useState(false)

  const [copied, setCopied] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const [drawError, setDrawError] = useState('')

  const load = useCallback(async () => {
    try {
      const data = await getGroup(id)
      setGroup(data)
      const mine = data.myWishlist || data.wishlist
      if (mine) {
        setItems(Array.isArray(mine.items) ? mine.items.join('\n') : '')
        setNote(mine.note || '')
      }
    } catch (err) {
      setError(err.message)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  async function onSaveWishlist(e) {
    e.preventDefault()
    setWishError('')
    setWishSaved(false)
    setWishSaving(true)
    try {
      const list = items.split('\n').map((s) => s.trim()).filter(Boolean)
      await saveWishlist(id, { items: list, note })
      setWishSaved(true)
      await load()
    } catch (err) {
      setWishError(err.message)
    } finally {
      setWishSaving(false)
    }
  }

  async function onAddPair() {
    setPairError('')
    setPairSaving(true)
    try {
      await addExclusion(id, { a: pairA, b: pairB })
      setPairA('')
      setPairB('')
      await load()
    } catch (err) {
      setPairError(err.message)
    } finally {
      setPairSaving(false)
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(window.location.origin + '/join/' + group.inviteCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  async function onDraw() {
    setDrawError('')
    setDrawing(true)
    try {
      await runDraw(id)
      setConfirming(false)
      await load()
    } catch (err) {
      setDrawError(err.message)
    } finally {
      setDrawing(false)
    }
  }

  if (error) {
    return (
      <>
        <Link className="crumb" to="/">All my groups</Link>
        <Notice>{error}</Notice>
      </>
    )
  }

  if (!group) {
    return (
      <>
        <Link className="crumb" to="/">All my groups</Link>
        <Loading text="Loading the group..." />
      </>
    )
  }

  const nameOf = (userId) => {
    const m = group.members.find((x) => x.userId === userId)
    return m ? m.displayName : userId
  }

  const enoughMembers = group.members.length >= 3
  const isOpen = group.status === 'open'

  return (
    <>
      <Link className="crumb" to="/">All my groups</Link>

      <h1>{group.name}</h1>
      <p style={{ marginTop: 0, marginBottom: 20 }}>
        <span className={'stamp ' + (isOpen ? 'stamp-open' : 'stamp-drawn')}>
          {isOpen ? 'Open to join' : 'Names drawn'}
        </span>
      </p>

      <div className="sheet sheet-tight">
        <div className="facts">
          <div>
            <div className="fact-k">Budget</div>
            <div className="fact-v">{rupees(group.budget)}</div>
          </div>
          <div>
            <div className="fact-k">Exchange</div>
            <div className="fact-v">{prettyDate(group.exchangeDate)}</div>
          </div>
          <div>
            <div className="fact-k">Members</div>
            <div className="fact-v">{group.members.length}</div>
          </div>
        </div>
      </div>

      {group.isOrganiser && group.inviteCode && isOpen && (
        <div className="tag" style={{ marginBottom: 24 }}>
          <div className="tag-label">Invite link</div>
          <p className="code">{window.location.origin + '/join/' + group.inviteCode}</p>
          <button className="btn" type="button" onClick={copyInvite}>
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      )}

      {!isOpen && (
        <Link className="btn btn-draw" to={'/groups/' + id + '/match'} style={{ marginBottom: 26 }}>
          See who you are gifting
        </Link>
      )}

      <div className="sheet">
        <h2>Who is in</h2>
        <ul className="roster">
          {group.members.map((m) => (
            <li key={m.userId}>
              <span>{m.displayName}</span>
              {m.hasWishlist
                ? <span className="yes">Wishlist ready</span>
                : <span className="no">No wishlist yet</span>}
            </li>
          ))}
        </ul>
      </div>

      <form className="sheet" onSubmit={onSaveWishlist}>
        <h2>Your wishlist</h2>
        <p className="hint" style={{ marginTop: 0 }}>
          Only the person gifting you ever sees this.
        </p>
        <hr className="perf" />

        <div className="field">
          <label htmlFor="items">Things you would like, one per line</label>
          <textarea
            id="items"
            value={items}
            onChange={(e) => setItems(e.target.value)}
            placeholder={'Warm socks\nA big mug'}
          />
        </div>

        <div className="field">
          <label htmlFor="note">A note for your Santa</label>
          <input
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Anything green"
          />
        </div>

        {wishError && <Notice>{wishError}</Notice>}
        {wishSaved && <Notice kind="good">Wishlist saved.</Notice>}

        <button className="btn btn-go" type="submit" disabled={wishSaving}>
          {wishSaving ? 'Saving...' : 'Save wishlist'}
        </button>
      </form>

      {group.isOrganiser && isOpen && (
        <div className="sheet">
          <p className="eyebrow">Organiser only</p>
          <h2>Who must not draw each other</h2>
          <p className="hint" style={{ marginTop: 0 }}>
            Couples, siblings, flatmates. The draw will keep them apart.
          </p>
          <hr className="perf" />

          <div className="pair-pick">
            <div className="field">
              <label htmlFor="pairA">First person</label>
              <select id="pairA" value={pairA} onChange={(e) => setPairA(e.target.value)}>
                <option value="">Choose</option>
                {group.members.map((m) => (
                  <option key={m.userId} value={m.userId}>{m.displayName}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="pairB">Second person</label>
              <select id="pairB" value={pairB} onChange={(e) => setPairB(e.target.value)}>
                <option value="">Choose</option>
                {group.members.map((m) => (
                  <option key={m.userId} value={m.userId}>{m.displayName}</option>
                ))}
              </select>
            </div>
            <button
              className="btn"
              type="button"
              onClick={onAddPair}
              disabled={pairSaving || !pairA || !pairB}
            >
              {pairSaving ? 'Adding...' : 'Add pair'}
            </button>
          </div>

          {pairError && <Notice>{pairError}</Notice>}

          {group.exclusions && group.exclusions.length > 0 && (
            <>
              <hr className="perf" />
              <ul className="pairs">
                {group.exclusions.map((e, i) => (
                  <li key={i}>{nameOf(e.a)} and {nameOf(e.b)}</li>
                ))}
              </ul>
            </>
          )}

          <hr className="perf" />

          <h2>Draw the names</h2>
          {!enoughMembers && (
            <p className="hint" style={{ marginTop: 0 }}>
              You need at least 3 members before you can draw. You have {group.members.length}.
            </p>
          )}

          {drawError && <Notice>{drawError}</Notice>}

          {!confirming ? (
            <button
              className="btn btn-draw"
              type="button"
              disabled={!enoughMembers}
              onClick={() => setConfirming(true)}
            >
              Draw names
            </button>
          ) : (
            <div className="confirm">
              <p><strong>Are you sure? This cannot be undone.</strong></p>
              <p>No one can join after the draw, and the pairs are final.</p>
              <div className="btn-row">
                <button className="btn btn-draw" type="button" onClick={onDraw} disabled={drawing}>
                  {drawing ? 'Drawing...' : 'Yes, draw now'}
                </button>
                <button className="btn" type="button" onClick={() => setConfirming(false)} disabled={drawing}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}
