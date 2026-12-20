// SCREEN 5 - Group page (route "/groups/:id")

import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getGroup, saveWishlist, addExclusion, runDraw, deleteGroup } from '../api.js'
import { rupees, prettyDate, initials, avatarColour } from '../format.js'
import { EmptyGift, Loading, Notice } from '../art.jsx'
import Countdown from '../Countdown.jsx'

const REFRESH_MS = 10000 // background refresh while the tab is visible and the group is open

export default function GroupPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [group, setGroup] = useState(null)
  const [error, setError] = useState('')

  const [items, setItems] = useState('')
  const [note, setNote] = useState('')
  const [wishSaving, setWishSaving] = useState(false)
  const [wishSaved, setWishSaved] = useState(false)
  const [wishError, setWishError] = useState('')
  // Read-only card once a wishlist with items exists; the form while editing.
  const [editingWish, setEditingWish] = useState(false)

  const [pairA, setPairA] = useState('')
  const [pairB, setPairB] = useState('')
  const [pairError, setPairError] = useState('')
  const [pairSaving, setPairSaving] = useState(false)

  const [copied, setCopied] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const [drawError, setDrawError] = useState('')

  const [askDelete, setAskDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // Members who appeared since the page loaded, so they can slide in.
  const [freshIds, setFreshIds] = useState(() => new Set())
  const seenIds = useRef(null) // null until the first load
  // Every fetch gets a number; an older reply never overwrites a newer one.
  const lastAsked = useRef(0)
  const lastApplied = useRef(0)

  // fillForm: true on the first load and after saving the wishlist.
  // Background refreshes pass false, so whatever the person is typing stays.
  const load = useCallback(async ({ fillForm = false, quiet = false } = {}) => {
    const ticket = ++lastAsked.current
    try {
      const data = await getGroup(id)
      if (ticket < lastApplied.current) return
      lastApplied.current = ticket

      const ids = data.members.map((m) => m.userId)
      if (seenIds.current === null) {
        seenIds.current = new Set(ids)
      } else {
        const arrived = ids.filter((u) => !seenIds.current.has(u))
        if (arrived.length > 0) {
          arrived.forEach((u) => seenIds.current.add(u))
          setFreshIds(new Set(arrived))
        }
      }

      setGroup(data)
      const mine = data.myWishlist || data.wishlist
      if (fillForm) {
        const saved = Array.isArray(mine?.items) ? mine.items : []
        setItems(saved.join('\n'))
        setNote(mine?.note || '')
        setEditingWish(saved.length === 0) // nothing saved yet: start on the form
      }
    } catch (err) {
      // A background refresh that hits a blip stays silent; the next one retries.
      // If the group is gone or we were removed (404/403), say so.
      if (!quiet || err.status === 403 || err.status === 404) setError(err.message)
    }
  }, [id])

  useEffect(() => {
    seenIds.current = null
    setFreshIds(new Set())
    load({ fillForm: true })
  }, [load])

  // Keep the member list and wishlist progress live until the names are drawn:
  // every 10 s while the tab is visible, right away when the tab or window
  // comes back, and never after "drawn" or once the page is left.
  const drawn = group?.status === 'drawn'
  const hasGroup = group !== null
  useEffect(() => {
    if (!hasGroup || drawn) return undefined
    let last = 0
    const refresh = () => {
      // coming back fires both focus and visibilitychange: fetch once
      if (document.hidden || Date.now() - last < 1000) return
      last = Date.now()
      load({ quiet: true })
    }
    const timer = setInterval(refresh, REFRESH_MS)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [load, hasGroup, drawn])

  // One idea per line; spaces trimmed, blank lines dropped (the API does the same).
  const draftItems = items.split('\n').map((s) => s.trim()).filter(Boolean)

  async function onSaveWishlist(e) {
    e.preventDefault()
    if (draftItems.length === 0) return
    setWishError('')
    setWishSaved(false)
    setWishSaving(true)
    try {
      await saveWishlist(id, { items: draftItems, note: note.trim() })
      setWishSaved(true)
      await load({ fillForm: true }) // also switches to the read-only card
    } catch (err) {
      setWishError(err.message)
      // 409: the names were drawn meanwhile; refresh so the page shows it locked
      if (err.status === 409) load({ quiet: true })
    } finally {
      setWishSaving(false)
    }
  }

  function startEditWish() {
    setWishSaved(false)
    setWishError('')
    setEditingWish(true)
  }

  function cancelEditWish() {
    const mine = group.myWishlist || {}
    setItems((mine.items || []).join('\n'))
    setNote(mine.note || '')
    setWishError('')
    setEditingWish(false)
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

  async function onDelete() {
    setDeleteError('')
    setDeleting(true)
    try {
      await deleteGroup(id)
      navigate('/', { state: { toast: 'Group deleted' } })
    } catch (err) {
      setDeleteError(err.message)
      setDeleting(false)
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
        <Loading text="Unwrapping the details..." />
      </>
    )
  }

  const nameOf = (userId) => {
    const m = group.members.find((x) => x.userId === userId)
    return m ? m.displayName : userId
  }

  const enoughMembers = group.members.length >= 3
  const isOpen = group.status === 'open'
  const ready = group.members.filter((m) => m.hasWishlist).length
  const total = group.members.length
  const pct = total ? Math.round((ready / total) * 100) : 0

  return (
    <div className="wide">
      <Link className="crumb" to="/">All my groups</Link>

      <h1>{group.name}</h1>
      <p style={{ marginTop: 0, marginBottom: 20 }}>
        <span className={'stamp ' + (isOpen ? 'stamp-open' : 'stamp-drawn')}>
          {isOpen ? 'Open to join' : 'Names drawn'}
        </span>
      </p>

      <Countdown exchangeDate={group.exchangeDate} />

      <div className="layout">
        <div>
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
                <div className="fact-k">Elves</div>
                <div className="fact-v">{total}</div>
              </div>
            </div>
          </div>

          {group.isOrganiser && group.inviteCode && isOpen && (
            <div className="tag" style={{ marginBottom: 22 }}>
              <div className="tag-label">Invite link</div>
              <p className="code">{window.location.origin + '/join/' + group.inviteCode}</p>
              <button className="btn" type="button" onClick={copyInvite}>
                {copied ? 'Copied' : 'Copy link'}
              </button>
            </div>
          )}

          {!isOpen && (
            <Link className="btn btn-draw" to={'/groups/' + id + '/match'} style={{ marginBottom: 24 }}>
              See who you are gifting
            </Link>
          )}

          {(() => {
            const mine = group.myWishlist || {}
            const savedItems = Array.isArray(mine.items) ? mine.items : []
            const savedNote = (mine.note || '').trim()

            // Read-only card: after the draw always, before it when not editing.
            if (!isOpen || (!editingWish && savedItems.length > 0)) {
              return (
                <div className="sheet">
                  <h2>Your wishlist</h2>
                  <p className="hint" style={{ marginTop: 0 }}>Only the person gifting you sees this.</p>
                  <hr className="perf" />
                  {savedItems.length > 0 ? (
                    <ul className="wish-list">
                      {savedItems.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                  ) : (
                    <p className="hint">You didn't write a wishlist before the draw, so your Santa is going on instinct.</p>
                  )}
                  {savedNote && (
                    <>
                      <hr className="perf" />
                      <div className="fact-k">Your note</div>
                      <p style={{ marginTop: 4, marginBottom: 0 }}>{savedNote}</p>
                    </>
                  )}

                  {wishSaved && isOpen && <Notice kind="good" style={{ marginTop: 16 }}>Saved. Your Santa will thank you.</Notice>}

                  {isOpen ? (
                    <div className="wish-actions">
                      <button className="btn btn-small" type="button" onClick={startEditWish}>
                        Edit wishlist
                      </button>
                    </div>
                  ) : (
                    <p className="wish-locked" role="status">🔒 Locked, your Santa is already shopping!</p>
                  )}
                </div>
              )
            }

            // The form: first time, or after pressing Edit.
            const hasSaved = savedItems.length > 0
            return (
              <form className="sheet" onSubmit={onSaveWishlist}>
                <h2>{hasSaved ? 'Edit your wishlist' : 'Your wishlist'}</h2>
                <p className="hint" style={{ marginTop: 0 }}>
                  Santa can't read minds, not yet anyway. Only the person gifting you sees this.
                </p>
                <hr className="perf" />

                <div className="field">
                  <label htmlFor="items">Things you would like, one per line</label>
                  <textarea
                    id="items"
                    value={items}
                    onChange={(e) => setItems(e.target.value)}
                    placeholder={'Warm socks\nA big mug'}
                    aria-describedby="items-hint"
                  />
                  <p className="hint" id="items-hint">
                    {draftItems.length === 0
                      ? 'Add at least one idea 🎁'
                      : `${draftItems.length} ${draftItems.length === 1 ? 'idea' : 'ideas'} (up to 20)`}
                  </p>
                </div>

                <div className="field">
                  <label htmlFor="note">A note for your Santa (optional)</label>
                  <input
                    id="note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Anything green"
                  />
                </div>

                {wishError && <Notice>{wishError}</Notice>}

                <div className="btn-row">
                  <button className="btn btn-go" type="submit" disabled={wishSaving || draftItems.length === 0}>
                    {wishSaving ? 'Saving...' : 'Save wishlist'}
                  </button>
                  {hasSaved && (
                    <button className="btn" type="button" onClick={cancelEditWish} disabled={wishSaving}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )
          })()}

          {group.isOrganiser && isOpen && (
            <div className="sheet">
              <p className="eyebrow">Organiser only</p>
              <h2>Who must not draw each other</h2>
              <p className="hint" style={{ marginTop: 0 }}>
                Couples, siblings, flatmates. Anyone who would rather not.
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

              <hr className="perf" />
              {group.exclusions && group.exclusions.length > 0 ? (
                <ul className="pairs">
                  {group.exclusions.map((e, i) => (
                    <li key={i}>{nameOf(e.a)} and {nameOf(e.b)}</li>
                  ))}
                </ul>
              ) : (
                <EmptyGift title="No awkward pairs yet">
                  <p>Everyone can draw everyone. Add a pair above if that needs fixing.</p>
                </EmptyGift>
              )}

              <hr className="perf" />

              <h2>Draw the names</h2>
              {!enoughMembers && (
                <p className="hint" style={{ marginTop: 0 }}>
                  Three elves minimum. You have {total}, so round up a couple more first.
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

          {group.isOrganiser && (
            <div className="danger-zone">
              <button
                className="btn-text"
                type="button"
                onClick={() => setAskDelete(true)}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete this group'}
              </button>
            </div>
          )}
        </div>

        <aside className="layout-side">
          <div className="panel">
            <h2>Who is in</h2>

            <div className="progress-wrap">
              <div className="progress-label">
                <span>{ready} of {total} wishlists ready</span>
                <span>{pct}%</span>
              </div>
              <div className="progress">
                <span style={{ width: pct + '%' }} />
              </div>
            </div>

            <ul className="who rise">
              {group.members.map((m) => (
                <li key={m.userId} className={freshIds.has(m.userId) ? 'who-new' : undefined}>
                  <span className="avatar" style={{ background: avatarColour(m.userId) }} aria-hidden="true">
                    {initials(m.displayName)}
                  </span>
                  <span className="who-name">{m.displayName}</span>
                  <span className={'who-state ' + (m.hasWishlist ? 'ready' : 'pending')}>
                    {m.hasWishlist ? 'wishlist ✓' : 'pending'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {askDelete && (
        <div className="modal-back" role="dialog" aria-modal="true" aria-label="Delete group">
          <div className="modal">
            <h2>Delete {group.name}?</h2>
            <p>Everyone loses access and this can't be undone.</p>

            {deleteError && <Notice>{deleteError}</Notice>}

            <div className="btn-row">
              <button className="btn btn-danger" type="button" onClick={onDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Yes, delete it'}
              </button>
              <button
                className="btn"
                type="button"
                onClick={() => { setAskDelete(false); setDeleteError('') }}
                disabled={deleting}
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
