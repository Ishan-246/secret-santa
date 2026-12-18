// The ONLY file that talks to data.
//
// LIVE ON AWS (real calls):  POST /groups  (create group)
//                            POST /join    (join with an invite code)
// STILL FAKE (from fakeData.js): my groups, group page, wishlist,
//   off-limits pairs, draw, my match.
//
// As Ishan turns each route on, move that function from the FAKE section
// to the REAL section below. No screen needs to change either way.

import { fetchAuthSession } from 'aws-amplify/auth'
import { store, FAKE_USER_ID } from './fakeData.js'

const API_URL = import.meta.env.VITE_API_URL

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

// ---------------------------------------------------------------- real API

async function idToken() {
  const session = await fetchAuthSession()
  const token = session?.tokens?.idToken?.toString()
  if (!token) throw new ApiError(401, 'You are signed out. Please sign in again.')
  return token
}

async function request(method, path, body) {
  const token = await idToken()

  let response
  try {
    response = await fetch(API_URL + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection.')
  }

  const text = await response.text()
  let data = {}
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = {}
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, data.error || `Request failed (${response.status}).`)
  }
  return data
}

// POST /groups  -- LIVE
export async function createGroup({ name, budget, exchangeDate, displayName }) {
  if (!name || !displayName) throw new ApiError(400, 'Please fill in every field.')
  if (!(Number(budget) > 0)) throw new ApiError(400, 'Budget must be more than zero.')
  if (!exchangeDate) throw new ApiError(400, 'Please pick an exchange date.')

  const result = await request('POST', '/groups', {
    name,
    budget: Number(budget),
    exchangeDate,
    displayName,
  })

  // Mirror it into the fake store so the screens that are still on fake data
  // can show the group you just made. Remove this once GET /groups is live.
  store.groups[result.groupId] = {
    groupId: result.groupId,
    name,
    budget: Number(budget),
    exchangeDate,
    status: 'open',
    organiserId: me(),
    inviteCode: result.inviteCode,
    members: [{ userId: me(), displayName, wishlist: { items: [], note: '' } }],
    exclusions: [],
    matches: {},
  }

  return result
}

// POST /join  -- LIVE
export async function joinGroup({ inviteCode, displayName }) {
  const name = (displayName || '').trim()
  if (!name) throw new ApiError(400, 'Please enter your name')

  try {
    return await request('POST', '/join', {
      inviteCode: String(inviteCode || '').trim(),
      displayName: name,
    })
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 404) throw new ApiError(404, "That invite code doesn't exist")
      if (err.status === 409) {
        throw new ApiError(409, "You're already in this group, or names have already been drawn")
      }
      if (err.status === 400) throw new ApiError(400, 'Please enter your name')
    }
    throw err
  }
}

// ---------------------------------------------------------------- fake, for now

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
