// The ONLY file that talks to data.
//
// RIGHT NOW: it serves made-up data from fakeData.js so every screen can be
// built and clicked through without the backend.
//
// WHEN ISHAN'S API IS LIVE: replace the body of each function with a real
// fetch call. The shapes returned here are already exactly what the API
// returns (see the contract in CLAUDE.md), so no screen needs to change.

import { store, FAKE_USER_ID, findGroupByInviteCode } from './fakeData.js'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms))

function me() {
  return FAKE_USER_ID
}

function mustGetGroup(groupId) {
  const group = store.groups[groupId]
  if (!group) throw new ApiError(404, 'Group not found.')
  if (!group.members.some((m) => m.userId === me())) {
    throw new ApiError(403, 'You are not a member of this group.')
  }
  return group
}

function publicMember(m) {
  return {
    userId: m.userId,
    displayName: m.displayName,
    hasWishlist: m.wishlist.items.length > 0 || m.wishlist.note.trim() !== '',
  }
}

// GET /groups
export async function getMyGroups() {
  await wait()
  return Object.values(store.groups)
    .filter((g) => g.members.some((m) => m.userId === me()))
    .map((g) => ({
      groupId: g.groupId,
      name: g.name,
      isOrganiser: g.organiserId === me(),
    }))
}

// POST /groups
export async function createGroup({ name, budget, exchangeDate, displayName }) {
  await wait()
  if (!name || !displayName) throw new ApiError(400, 'Please fill in every field.')
  if (!(Number(budget) > 0)) throw new ApiError(400, 'Budget must be more than zero.')
  if (!exchangeDate) throw new ApiError(400, 'Please pick an exchange date.')

  const groupId = 'g' + (Object.keys(store.groups).length + 1) + Date.now().toString().slice(-3)
  const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase()
  store.groups[groupId] = {
    groupId,
    name,
    budget: Number(budget),
    exchangeDate,
    status: 'open',
    organiserId: me(),
    inviteCode,
    members: [{ userId: me(), displayName, wishlist: { items: [], note: '' } }],
    exclusions: [],
    matches: {},
  }
  return { groupId, inviteCode }
}

// POST /join
export async function joinGroup({ inviteCode, displayName }) {
  await wait()
  if (!displayName) throw new ApiError(400, 'Please enter a display name.')
  const group = findGroupByInviteCode(inviteCode)
  if (!group) throw new ApiError(404, 'That invite link is not valid.')
  if (group.status === 'drawn' || group.members.some((m) => m.userId === me())) {
    throw new ApiError(409, 'You are already in this group, or names have already been drawn.')
  }
  group.members.push({ userId: me(), displayName, wishlist: { items: [], note: '' } })
  return { groupId: group.groupId }
}

// GET /groups/{id}
export async function getGroup(groupId) {
  await wait()
  const group = mustGetGroup(groupId)
  const isOrganiser = group.organiserId === me()
  const mine = group.members.find((m) => m.userId === me())
  return {
    name: group.name,
    budget: group.budget,
    exchangeDate: group.exchangeDate,
    status: group.status,
    isOrganiser,
    members: group.members.map(publicMember),
    exclusions: isOrganiser ? group.exclusions : undefined,
    // NOTE: not in Ishan's contract yet. Ask him to return the caller's own
    // wishlist here, otherwise the editor cannot show what you saved before.
    myWishlist: mine ? mine.wishlist : undefined,
  }
}

// PUT /groups/{id}/wishlist
export async function saveWishlist(groupId, { items, note }) {
  await wait()
  const group = mustGetGroup(groupId)
  const mine = group.members.find((m) => m.userId === me())
  mine.wishlist = { items, note }
  return { ok: true }
}

// POST /groups/{id}/exclusions
export async function addExclusion(groupId, { a, b }) {
  await wait()
  const group = mustGetGroup(groupId)
  if (group.organiserId !== me()) throw new ApiError(403, 'Only the organiser can do that.')
  if (!a || !b || a === b) throw new ApiError(400, 'Pick two different people.')
  const already = group.exclusions.some(
    (e) => (e.a === a && e.b === b) || (e.a === b && e.b === a)
  )
  if (!already) group.exclusions.push({ a, b })
  return { ok: true }
}

// POST /groups/{id}/draw
export async function runDraw(groupId) {
  await wait(600)
  const group = mustGetGroup(groupId)
  if (group.organiserId !== me()) throw new ApiError(403, 'Only the organiser can draw.')
  if (group.status === 'drawn') throw new ApiError(409, 'Names have already been drawn.')

  const ids = group.members.map((m) => m.userId)
  if (ids.length < 3) throw new ApiError(422, 'You need at least 3 members to draw.')

  const blocked = (x, y) =>
    group.exclusions.some((e) => (e.a === x && e.b === y) || (e.a === y && e.b === x))

  for (let attempt = 0; attempt < 1000; attempt++) {
    const order = [...ids]
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    const pairs = {}
    let ok = true
    for (let i = 0; i < order.length; i++) {
      const santa = order[i]
      const giftee = order[(i + 1) % order.length]
      if (blocked(santa, giftee)) {
        ok = false
        break
      }
      pairs[santa] = giftee
    }
    if (ok) {
      group.matches = pairs
      group.status = 'drawn'
      return { status: 'drawn' }
    }
  }
  throw new ApiError(422, 'No fair draw is possible with these off-limits pairs; remove one.')
}

// GET /groups/{id}/my-match
export async function getMyMatch(groupId) {
  await wait()
  const group = mustGetGroup(groupId)
  const gifteeId = group.matches[me()]
  if (!gifteeId) throw new ApiError(404, 'The draw has not happened yet.')
  const giftee = group.members.find((m) => m.userId === gifteeId)
  return {
    giftee: { displayName: giftee.displayName, wishlist: giftee.wishlist },
    budget: group.budget,
    exchangeDate: group.exchangeDate,
  }
}
