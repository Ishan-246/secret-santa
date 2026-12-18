# Frontend: Secret Santa, Sorted

React (Vite) app. Built and maintained by Harshita on branch `harshita/screens`.

## Run it

```
npm install
npm run dev
```

Opens on http://localhost:5173

## Environment values

Create a file named `.env` in this folder (it is git-ignored, never commit it).
Ishan supplies the first three values.

```
VITE_API_URL=
VITE_USER_POOL_ID=
VITE_USER_POOL_CLIENT_ID=
VITE_REGION=ap-south-1
```

Restart `npm run dev` after changing `.env`.

## Where things live

- `src/fakeData.js` - made-up data in the exact shapes the real API returns
- `src/api.js` - the only file that talks to data; swap fake for real here
- `src/screens/` - one file per screen
- `src/styles.css` - all styling, plain CSS
