import { useState } from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import { FairyLights } from './art.jsx'
import SignIn from './screens/SignIn.jsx'
import MyGroups from './screens/MyGroups.jsx'
import CreateGroup from './screens/CreateGroup.jsx'
import Join from './screens/Join.jsx'
import GroupPage from './screens/GroupPage.jsx'
import MyMatch from './screens/MyMatch.jsx'

function Crest() {
  return (
    <span className="crest" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="#fffdf9" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="10" width="18" height="11" rx="1.6" />
        <path d="M2 7.5h20v3H2z" />
        <path d="M12 7.5V21" />
        <path d="M12 7.5S10.6 4 8.6 4a2.3 2.3 0 0 0 0 3.5z" />
        <path d="M12 7.5S13.4 4 15.4 4a2.3 2.3 0 0 1 0 3.5z" />
      </svg>
    </span>
  )
}

function NotFound() {
  return (
    <>
      <h1>Nothing <em>here</em></h1>
      <p className="lede">That page does not exist.</p>
      <Link className="btn btn-go" to="/">Back to my groups</Link>
    </>
  )
}

export default function App() {
  // FRIDAY: delete this state and wrap the whole app in Amplify's
  // <Authenticator> instead. SignIn.jsx goes away at the same time.
  const [signedIn, setSignedIn] = useState(false)

  return (
    <>
      <header className="masthead">
        <div className="masthead-in">
          <Crest />
          <span className="brand">
            <Link className="wordmark" to="/">
              Secret Santa, <em>Sorted</em>
            </Link>
            <span className="tagline">Gift exchanges, without the chaos</span>
          </span>
          {signedIn ? (
            <button className="signout" onClick={() => setSignedIn(false)}>Sign out</button>
          ) : (
            <span className="masthead-note">Winter Hacks 2026</span>
          )}
        </div>
        <FairyLights />
      </header>

      <main className="main">
        {!signedIn ? (
          <SignIn onSignIn={() => setSignedIn(true)} />
        ) : (
          <Routes>
            <Route path="/" element={<MyGroups />} />
            <Route path="/new" element={<CreateGroup />} />
            <Route path="/join/:code" element={<Join />} />
            <Route path="/groups/:id" element={<GroupPage />} />
            <Route path="/groups/:id/match" element={<MyMatch />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
      </main>
    </>
  )
}
