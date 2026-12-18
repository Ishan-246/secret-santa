import { Component } from 'react'
import { BrokenSnowman } from './art.jsx'

// Catches any crash in the app so people never see a blank white page.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error('The app crashed:', error, info)
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <main className="main lost">
        <BrokenSnowman />
        <h1>Something <em>fell over</em></h1>
        <p className="lede">
          The app hit a problem and had to stop. Reloading usually puts it right.
        </p>
        <button className="btn btn-go" onClick={() => window.location.reload()}>
          Reload the page
        </button>
      </main>
    )
  }
}
