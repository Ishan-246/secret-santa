# Frontend: Secret Santa, Sorted

React (Vite) app. Built and maintained by Harshita on branch `harshita/screens`.

## Run it

```
npm install
npm run dev
```

Opens on http://localhost:5173

## Environment values

Create a file named `.env.local` in this folder (it is git-ignored, never commit it).
Ishan supplies the values.

```
VITE_API_URL=
VITE_USER_POOL_ID=
VITE_USER_POOL_CLIENT_ID=
VITE_AWS_REGION=ap-southeast-2
```

The stack runs in Sydney (ap-southeast-2), not Mumbai.

Restart `npm run dev` after changing `.env.local`.

## Where things live

- `src/api.js` - the only file that talks to the API; every screen goes through it
- `src/art.jsx` - all the Christmas artwork, drawn in SVG (no image files)
- `src/fakeData.js` - no longer used; kept only as a record of the API shapes
- `src/screens/` - one file per screen
- `src/styles.css` - all styling, plain CSS
