// Made-up data for building the screens before the real API exists.
// Shapes match the API contract in CLAUDE.md exactly, so swapping to the
// real API later only changes src/api.js, never a screen.

export const FAKE_USER_ID = 'u1'

export const store = {
  groups: {
    g1: {
      groupId: 'g1',
      name: 'Delhi-Pune college gang',
      budget: 500,
      exchangeDate: '2026-12-25',
      status: 'open',
      organiserId: 'u1',
      inviteCode: 'DPG123',
      members: [
        { userId: 'u1', displayName: 'Harshita', wishlist: { items: ['Warm socks', 'A big mug'], note: 'Anything green' } },
        { userId: 'u2', displayName: 'Ishan', wishlist: { items: ['Mechanical keyboard'], note: '' } },
        { userId: 'u3', displayName: 'Anirvan', wishlist: { items: [], note: '' } },
        { userId: 'u4', displayName: 'Riya', wishlist: { items: ['Sketchbook', 'Fineliner pens'], note: 'Any colour but pink' } },
        { userId: 'u5', displayName: 'Kabir', wishlist: { items: ['Coffee beans'], note: 'Dark roast please' } },
      ],
      exclusions: [{ a: 'u4', b: 'u5' }],
      matches: {},
    },
    g2: {
      groupId: 'g2',
      name: 'Hostel floor 3',
      budget: 300,
      exchangeDate: '2026-12-31',
      status: 'drawn',
      organiserId: 'u9',
      inviteCode: 'HF3XYZ',
      members: [
        { userId: 'u1', displayName: 'Harshita', wishlist: { items: ['Fairy lights'], note: '' } },
        { userId: 'u9', displayName: 'Meera', wishlist: { items: ['Earphones'], note: 'Wired is fine' } },
        { userId: 'u8', displayName: 'Dev', wishlist: { items: ['Chess clock'], note: '' } },
      ],
      exclusions: [],
      matches: { u1: 'u8', u8: 'u9', u9: 'u1' },
    },
  },
}

export function findGroupByInviteCode(code) {
  return Object.values(store.groups).find(
    (g) => g.inviteCode.toLowerCase() === String(code).toLowerCase()
  )
}
