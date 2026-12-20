import { Routes, Route, Link, Navigate } from 'react-router-dom'
import { Authenticator } from '@aws-amplify/ui-react'
import { signIn, signOut } from 'aws-amplify/auth'
import '@aws-amplify/ui-react/styles.css'
import { LostSanta } from './art.jsx'
import { HeaderDeco, MusicToggle } from './festive.jsx'
import { FestiveBackdrop } from './scene.jsx'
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
    <div className="lost">
      <LostSanta />
      <h1>Santa took a <em>wrong turn</em></h1>
      <p className="lede">This page does not exist. Nothing lost but the presents.</p>
      <Link className="btn btn-go" to="/">Back to my groups</Link>
    </div>
  )
}

// Shown above Amplify's sign-in card. The night scene behind it is the artwork;
// the card floats over it like a frosted window.
function SignInHeader() {
  return (
    <div className="signin-head">
      <Crest />
      <p className="eyebrow">Step one</p>
      <h1>Sign in to sort your <em>Secret Santa</em></h1>
      <p className="lede">One organiser, one invite link, no one drawing their own partner.</p>
    </div>
  )
}

// If a session is already open (another tab, or a stale one left behind),
// Cognito refuses a fresh sign-in with UserAlreadyAuthenticatedException.
// Clear the old session and sign in again with the same details.
const authServices = {
  async handleSignIn(input) {
    try {
      return await signIn(input)
    } catch (err) {
      if (err?.name === 'UserAlreadyAuthenticatedException') {
        await signOut()
        return await signIn(input)
      }
      throw err
    }
  },
}

export default function App() {
  return (
    <>
    <FestiveBackdrop />
    <Authenticator
      components={{ Header: SignInHeader }}
      loginMechanisms={['email']}
      services={authServices}
    >
      {({ signOut }) => (
        <>
          <div className="app-body">
          <header className="masthead">
            <div className="masthead-in">
              <Crest />
              <span className="brand">
                <Link className="wordmark" to="/">
                  <span className="gold-text">Secret Santa</span>, <em>Sorted</em>
                </Link>
                <span className="tagline">Gift exchanges, without the chaos</span>
              </span>
              <MusicToggle />
              <button className="signout" onClick={signOut}>Sign out</button>
            </div>
            <HeaderDeco />
          </header>

          <main className="main">
            <Routes>
              <Route path="/" element={<MyGroups />} />
              {/* already signed in and they land on a sign-in URL: send them home */}
              <Route path="/signin" element={<Navigate to="/" replace />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="/new" element={<CreateGroup />} />
              <Route path="/join/:code" element={<Join />} />
              <Route path="/groups/:id" element={<GroupPage />} />
              <Route path="/groups/:id/match" element={<MyMatch />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          </div>
        </>
      )}
    </Authenticator>
    </>
  )
}
