// SCREEN 1 - Sign in
// Placeholder for now. On Friday this whole file is deleted and the app is
// wrapped in Amplify's ready-made <Authenticator> instead, which handles
// email sign-up, the emailed code and sign-in by itself.

import { SantaScene } from '../art.jsx'

export default function SignIn({ onSignIn }) {
  return (
    <>
      <p className="eyebrow">Step one</p>
      <h1>Sign in to sort your <em>Secret Santa</em></h1>
      <p className="lede">
        One organiser, one invite link, no one drawing their own partner.
      </p>

      <SantaScene />

      <div className="sheet">
        <h2>Sign in</h2>
        <p className="hint" style={{ marginTop: 0 }}>
          Email sign-in is handled by Amazon Cognito. This button stands in for it
          while the screens are being built.
        </p>
        <hr className="perf" />
        <button className="btn btn-go" onClick={onSignIn}>
          Continue as Harshita
        </button>
      </div>
    </>
  )
}
