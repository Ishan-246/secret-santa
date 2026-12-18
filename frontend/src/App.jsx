import { useState } from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import SignIn from './screens/SignIn.jsx'
import MyGroups from './screens/MyGroups.jsx'
import CreateGroup from './screens/CreateGroup.jsx'
import Join from './screens/Join.jsx'
import GroupPage from './screens/GroupPage.jsx'
import MyMatch from './screens/MyMatch.jsx'

function NotFound() {
  return (
    <>
      <h1>Nothing here</h1>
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
          <Link className="wordmark" to="/">
            Secret Santa, <span>sorted</span>
          </Link>
          {signedIn ? (
            <button className="masthead-note" style={{ background: 'none', border: 0, cursor: 'pointer' }} onClick={() => setSignedIn(false)}>
              Sign out
            </button>
          ) : (
            <span className="masthead-note">Winter Hacks 2026</span>
          )}
        </div>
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
