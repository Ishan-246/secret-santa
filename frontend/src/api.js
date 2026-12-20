// The ONLY file that talks to data. Every call below is the real AWS API.
// Base URL comes from VITE_API_URL in frontend/.env.local.
// Every request carries the Cognito ID token as "Authorization: Bearer <token>".
// The API returns errors as {"error": "message"} with a status code.

import { fetchAuthSession } from 'aws-amplify/auth'

const API_URL = import.meta.env.VITE_API_URL

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function idToken() {
  const session = await fetchAuthSession()
  const token = session?.tokens?.idToken?.toString()
  if (!token) throw new ApiError(401, 'You have been signed out. Please sign in again.')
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
    throw new ApiError(0, "Can't reach the North Pole right now. Check your connection and try again.")
  }

  if (response.status === 204) return {}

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

// Swap the server's wording for something friendlier, per status code.
// Any status not listed keeps whatever the server said.
function dress(err, overrides = {}) {
  if (!(err instanceof ApiError)) return err
  const shared = {
    0: "Can't reach the North Pole right now. Check your connection and try again.",
    401: 'You have been signed out. Please sign in again.',
    500: 'Something went wrong at the workshop. Please try again in a moment.',
  }
  const message = overrides[err.status] || shared[err.status]
  return message ? new ApiError(err.status, message) : err
}

// GET /groups
export async function getMyGroups() {
  try {
    return await request('GET', '/groups')
  } catch (err) {
    throw dress(err)
  }
}

// POST /groups
export async function createGroup({ name, budget, exchangeDate, displayName }) {
  if (!name || !displayName) throw new ApiError(400, 'Please fill in every field.')
  if (!(Number(budget) > 0)) throw new ApiError(400, 'Budget must be more than zero.')
  if (!exchangeDate) throw new ApiError(400, 'Please pick an exchange date.')

  try {
    return await request('POST', '/groups', {
      name: name.trim(),
      budget: Number(budget),
      exchangeDate,
      displayName: displayName.trim(),
    })
  } catch (err) {
    throw dress(err)
  }
}

// POST /join
export async function joinGroup({ inviteCode, displayName }) {
  const name = (displayName || '').trim()
  if (!name) throw new ApiError(400, 'Please enter your name')

  try {
    return await request('POST', '/join', {
      inviteCode: String(inviteCode || '').trim(),
      displayName: name,
    })
  } catch (err) {
    throw dress(err, {
      400: 'Please enter your name',
      404: "That invite code doesn't exist",
      409: "You're already in this group, or names have already been drawn",
    })
  }
}

// GET /groups/{id}
export async function getGroup(groupId) {
  try {
    return await request('GET', `/groups/${groupId}`)
  } catch (err) {
    throw dress(err, {
      403: "This group isn't yours to peek at. Ask the organiser for an invite link.",
      404: 'That group has vanished up the chimney.',
    })
  }
}

// PUT /groups/{id}/wishlist
export async function saveWishlist(groupId, { items, note }) {
  try {
    return await request('PUT', `/groups/${groupId}/wishlist`, { items, note })
  } catch (err) {
    throw dress(err, {
      400: err.message === 'Add at least one gift idea' ? 'Add at least one gift idea 🎁' : err.message,
      403: 'You need to join this group before you can write a wishlist.',
      404: 'That group has vanished up the chimney.',
      409: '🔒 Locked, your Santa is already shopping! The names were drawn, so wishlists can no longer change.',
    })
  }
}

// POST /groups/{id}/exclusions
export async function addExclusion(groupId, { a, b }) {
  if (!a || !b || a === b) throw new ApiError(400, 'Pick two different people.')
  try {
    return await request('POST', `/groups/${groupId}/exclusions`, { a, b })
  } catch (err) {
    throw dress(err, {
      403: 'Only the organiser can set who must not draw each other.',
      404: 'That group has vanished up the chimney.',
      409: 'Names have already been drawn, so the pairs are final.',
    })
  }
}

// POST /groups/{id}/draw
export async function runDraw(groupId) {
  try {
    return await request('POST', `/groups/${groupId}/draw`)
  } catch (err) {
    // 422 keeps the server's wording: it explains exactly why no draw is possible.
    throw dress(err, {
      403: 'Only the organiser can draw the names.',
      404: 'That group has vanished up the chimney.',
      409: 'Names have already been drawn for this group.',
    })
  }
}

// GET /groups/{id}/my-match
export async function getMyMatch(groupId) {
  try {
    return await request('GET', `/groups/${groupId}/my-match`)
  } catch (err) {
    throw dress(err, {
      403: "You're not in this group, so there's no match waiting for you.",
      404: "Names haven't been drawn yet \u{1F385}",
    })
  }
}

// GET /groups/{id}/my-match/voice  -- Amazon Polly reads your match aloud
// Returns {contentType: "audio/mpeg", audioBase64}
export async function getMatchVoice(groupId) {
  try {
    return await request('GET', `/groups/${groupId}/my-match/voice`)
  } catch (err) {
    throw dress(err, {
      403: "You're not in this group, so there's no match to read out.",
      404: "Names haven't been drawn yet \u{1F385}",
      503: "Santa's voice is a little hoarse right now. Please try again in a minute.",
    })
  }
}

// DELETE /groups/{id}  -- organiser only
export async function deleteGroup(groupId) {
  try {
    return await request('DELETE', `/groups/${groupId}`)
  } catch (err) {
    throw dress(err, {
      403: 'Only the organiser can delete this group.',
      404: 'That group has already vanished up the chimney.',
    })
  }
}
